(() => {
  'use strict';
  const app = document.getElementById('woa-ui');
  if (!app || app.dataset.initialized) return;
  app.dataset.initialized = '1';
  const $ = selector => app.querySelector(selector);
  const $$ = selector => Array.from(app.querySelectorAll(selector));
  const iconMarkup = (name, classes = 'svg-icon fluent-icon') => '<svg class="' + classes + ' fluent-system-icon" data-fluent-icon="' + name + '" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true" focusable="false"><use href="#fluent-' + name + '-regular"></use></svg>';
  const STORAGE_KEY = 'woaHelperWorkspaceV1';
  const defaults = {
    theme: 'light', language: 'system', startOn: 'Windows', quickboot: true,
    autoMount: false, rotationLock: true, confirmFlash: true, confirmQuickboot: false, bootConfirmation: 'slide',
    haptic: true, confirmQS: false, confirmWidgetQuickboot: false, unlockRequired: true, mountToMnt: false,
    autoUnmount: true, selinuxOnMount: false, disableUpdates: false
  };
  const pages = ['home', 'storage', 'boot', 'tools', 'preferences'];
  const localeRegistry = window.WOALocales;
  const languageLocales = localeRegistry?.locales || { system:'en', en: 'en', fil: 'fil-PH', es: 'es', id: 'id-ID', 'zh-Hans': 'zh-Hans-CN' };
  const dateLocale = () => localeRegistry?.localeFor(state.language) || languageLocales[state.language] || 'en';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const colorScheme = matchMedia('(prefers-color-scheme: dark)');
  let state = { ...defaults, lastExport: null };
  let hasLanguagePreference = false;
  let activity = [];
  let savedActivity, savedPreferences, renderedActivity, activityLocale, activityFormatter;
  let toastTimer, dialogFocus, savedOverflow = '', bootSlideCleanup = null;
  let currentPage = 'home', deviceBusy = false;
  let pendingDeviceDialog = false;
  let storageWarningShown = false;
  let hasNavigated = false, dialogGeneration = 0, lastTheme = null, lastPalette = null, lastMaterial = false, navigationMotion;
  const localToggles = ['haptic','confirmQuickboot'];
  let permissionBusy = false;
  const pageScroll = new Map();
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const startupScreen = $('#startup-screen');
  let startupActive = false, startupHandled = false, startupTimers = [];
  const startupDismissEvents = ['pointerdown', 'keydown', 'click', 'touchstart', 'wheel'];
  const bootLauncher = $('#boot-launcher');
  const languageSelect = $('#app-language');
  const languageTrigger = $('#language-trigger');
  const languageTriggerValue = $('#language-trigger-value');
  let openDropdown;
  const bootConfirmationStyles = ['slide', 'button'];
  const languagePreference = value => localeRegistry?.preferenceFor(value) ||
    (typeof value === 'string' && Object.hasOwn(languageLocales,value) ? value : null);
  if (languageSelect && localeRegistry) {
    languageSelect.replaceChildren(...localeRegistry.choices.map(choice => {
      const option = new Option(choice.name, choice.code);
      option.lang = choice.locale;
      option.dir = localeRegistry.directionFor(choice.locale);
      return option;
    }));
  }
  const bootDoubleTapMs = 330;
  let lastBootTap = -Infinity;
  const shade = $('#modal-shade');
  const dialog = shade.querySelector('.dialog');
  const dialogIcon = $('.dialog-icon');
  const description = $('#modal-description');
  const buttons = $('.dialog-buttons');
  const extras = document.createElement('div');
  extras.className = 'dialog-extras';
  description.after(extras);
  shade.setAttribute('aria-describedby', 'modal-description');
  dialog.tabIndex = -1;
  shade.inert = true;
  const modalBackground = $$('.topbar,main.content,.bottom-pill-wrap');

  function cleanSettings(value, requireAll = false) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Settings must be a JSON object.');
    const result = {};
    for (const [key, fallback] of Object.entries(defaults)) {
      if (!(key in value)) { if (requireAll) throw new Error('The configuration is missing “' + key + '”.'); continue; }
      const item = value[key];
      if (typeof item !== typeof fallback) throw new Error('Invalid value for “' + key + '”.');
      if (key === 'theme' && !['light', 'dark', 'system', 'material'].includes(item)) throw new Error('Unknown theme.');
      if (key === 'bootConfirmation' && !bootConfirmationStyles.includes(item)) throw new Error('Invalid boot confirmation style.');
      if (key === 'startOn' && !['Windows', 'Android'].includes(item)) throw new Error('Unknown default operating system.');
      if (key === 'language') {
        const language = languagePreference(item);
        if (!language) throw new Error('Unknown language.');
        result.language = language;
      } else {
        result[key] = item;
      }
    }
    return result;
  }
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (stored && stored.version === 1) {
      const saved = {...stored.settings};
      if (saved.materialColors === true) saved.theme = 'material';
      if (!languagePreference(saved.language)) delete saved.language;
      if (!bootConfirmationStyles.includes(saved.bootConfirmation)) delete saved.bootConfirmation;
      const restored = cleanSettings(saved);
      hasLanguagePreference = restored.language !== undefined;
      state = { ...state, ...restored };
      if (typeof stored.lastExport === 'string' && Number.isFinite(Date.parse(stored.lastExport))) state.lastExport = stored.lastExport;
      if (Array.isArray(stored.activity)) activity = stored.activity.filter(item => item && typeof item.title === 'string' && typeof item.detail === 'string' && !/demo|simulat|sample/i.test(item.title + ' ' + item.detail) && typeof item.time === 'string' && Number.isFinite(Date.parse(item.time))).slice(0, 60).map(item => ({ title: item.title.slice(0, 100), detail: item.detail.slice(0, 300), time: item.time }));
    }
  } catch (error) {
    if (['SecurityError', 'QuotaExceededError'].includes(error?.name)) warnPersistence();
    // Invalid saved data falls back to a fresh workspace.
  }
  function settings() {
    const {theme, language, haptic, confirmQuickboot} = state;
    return {theme, haptic, confirmQuickboot, ...(hasLanguagePreference ? {language} : {})};
  }
  // Keep the legacy export timestamp when saving existing workspaces.
  function persist() {
    const preferences = {...settings(), bootConfirmation: state.bootConfirmation};
    const encoded = JSON.stringify(preferences);
    if (savedActivity === activity && savedPreferences === encoded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({version:1, settings:preferences, lastExport:state.lastExport, activity}));
      savedActivity = activity;
      savedPreferences = encoded;
    } catch { warnPersistence(); }
  }
  function warnPersistence() {
    if (storageWarningShown) return;
    storageWarningShown = true;
    setTimeout(() => toast('Browser storage is unavailable. Changes will last for this session only.'), 0);
  }
  function haptic() {
    if (state.haptic && window.WoaDevice?.hosted) { window.WoaDevice.request('haptic').catch(() => {}); return; }
    if (state.haptic && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(12); } catch { /* Unsupported hardware keeps the action usable. */ }
    }
  }
  function emptyState(titleText, bodyText, symbol = '↗') {
    const empty = document.createElement('div'); empty.className = 'empty-state';
    const icon = document.createElement('span'); icon.className = 'empty-symbol'; icon.innerHTML = iconMarkup(symbol === '⌕' ? 'search' : 'empty'); icon.setAttribute('aria-hidden', 'true');
    const title = document.createElement('strong'); title.textContent = titleText;
    const body = document.createElement('p'); body.textContent = bodyText;
    empty.append(icon, title, body); return empty;
  }
  function toast(message, successful = false) {
    const node = $('#toast');
    const label = document.createElement('span');
    label.textContent = message;
    node.replaceChildren(label);
    node.classList.toggle('success', successful);
    if (successful) node.insertAdjacentHTML('afterbegin', iconMarkup('check', 'toast-check'));
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('show'), successful ? 3000 : 4000);
  }
  const success = message => toast(message, true);
  function record(title, detail) {
    activity = [{title, detail, time:new Date().toISOString()}, ...activity.slice(0, 59)];
    persist();
    renderActivity();
  }
  function activityRow(item) {
    const row = document.createElement('div'); row.className = 'activity-item';
    const copy = document.createElement('div'); copy.className = 'activity-copy';
    const icon = document.createElement('span'); icon.className = 'activity-icon'; icon.innerHTML = iconMarkup('history'); icon.setAttribute('aria-hidden', 'true');
    const title = document.createElement('strong'); title.textContent = item.title;
    const detail = document.createElement('small'); detail.textContent = item.detail;
    const time = document.createElement('time'); time.dateTime = item.time;
    time.textContent = activityFormatter.format(new Date(item.time));
    copy.append(title, detail); row.append(icon, copy, time);
    return row;
  }
  function renderActivity() {
    const locale = dateLocale();
    const sameLocale = locale === activityLocale;
    if (renderedActivity === activity && sameLocale) return;
    const list = $('#activity-list');
    if (!list) return;
    if (!sameLocale) {
      activityLocale = locale;
      activityFormatter = null;
    }
    if (activity.length && !activityFormatter) {
      activityFormatter = new Intl.DateTimeFormat(locale, {month:'short', day:'numeric', hour:'numeric', minute:'2-digit'});
    }
    if (!activity.length) {
      list.replaceChildren(emptyState('Your workspace is ready', 'Actions and configuration changes appear here.'));
    } else if (sameLocale && renderedActivity?.length && activity[1] === renderedActivity[0]) {
      list.prepend(activityRow(activity[0]));
      if (list.children.length > 12) list.lastElementChild.remove();
    } else {
      list.replaceChildren(...activity.slice(0, 12).map(activityRow));
    }
    renderedActivity = activity;
    $$('[data-clear-activity],[data-export-activity]').forEach(button => { button.disabled = !activity.length; });
  }
  const destination = () => state.mountToMnt ? '/mnt/Windows' : '/storage/emulated/0/Windows';
  function effectiveTheme() {
    if (state.theme === 'material') {
      return window.WoaDevice?.materialAppearance || (colorScheme.matches ? 'dark' : 'light');
    }
    return state.theme === 'system' ? (colorScheme.matches ? 'dark' : 'light') : state.theme;
  }
  function setThemePalette(theme, palette, material) {
    app.dataset.theme = theme;
    for (const role of Object.keys(lastPalette || {})) app.style.removeProperty('--' + role);
    app.style.removeProperty('--acrylic-rgb');
    app.toggleAttribute('data-material-colors', material);
    if (palette) {
      for (const [role,color] of Object.entries(palette)) app.style.setProperty('--' + role,color);
      if (palette.surface) {
        const tint = palette.surface.slice(1).match(/../g).map(channel => parseInt(channel,16));
        app.style.setProperty('--acrylic-rgb',tint.join(' '));
      }
    }
    const background = getComputedStyle(app).getPropertyValue('--bg').trim();
    document.documentElement.style.backgroundColor = background;
    document.documentElement.style.colorScheme = theme;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.content = background;
  }
  function applyTheme() {
    const theme = effectiveTheme();
    const material = state.theme === 'material';
    const palette = material ? window.WoaDevice?.materialPalette?.[theme] || null : null;
    if (theme !== lastTheme || palette !== lastPalette || material !== lastMaterial) {
      setThemePalette(theme,palette,material);
      lastMaterial = material;
      lastTheme = theme;
      lastPalette = palette;
    }
    $$('[data-theme-control]').forEach(control => { control.dataset.active = state.theme; });
    $$('[data-theme-choice]').forEach(button => {
      const selected = button.dataset.themeChoice === state.theme;
      button.classList.toggle('selected', selected); button.setAttribute('aria-pressed', String(selected));
    });
    const hasPalette = Boolean(window.WoaDevice?.materialPalette);
    setLabel($('#interface-theme-description'), !hasPalette ? 'Material uses default colors when Android colors are unavailable' :
      window.WOAPreview ? 'Material uses sample wallpaper colors' : 'Material follows Android’s appearance and wallpaper colors');
  }
  function render() {
    if (!hasLanguagePreference) {
      const nativeLanguage = languagePreference(window.WoaDevice?.snapshot?.settings?.language);
      if (nativeLanguage) {
        state.language = nativeLanguage;
        hasLanguagePreference = true;
      }
    }
    applyTheme();
    const bootPreference = $('.boot-confirmation-seg');
    if (bootPreference) bootPreference.dataset.active = state.bootConfirmation;
    $$('[data-boot-confirmation]').forEach(button => {
      const selected = button.dataset.bootConfirmation === state.bootConfirmation;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    $$('[data-toggle]').forEach(button => {
      const key = button.dataset.toggle;
      const local = localToggles.includes(key);
      const native = window.WoaDevice?.snapshot;
      const available = local || ((key === "confirmWidgetQuickboot" || window.WoaDevice?.rootGranted) && native?.supportedSettings?.includes(key));
      const on = local ? Boolean(state[key]) : native?.settings?.[key] === true;
      button.setAttribute('aria-disabled', String(!available));
      button.classList.toggle('on', on); button.setAttribute('aria-checked', String(on));
    });
    $$('[data-starton]').forEach(button => {
      const on = window.WoaDevice?.snapshot?.settings?.startOn === button.dataset.starton;
      button.setAttribute('aria-disabled','true');
      button.classList.toggle('selected', on); button.setAttribute('aria-pressed', String(on));
    });
    const startOnControl = $('[data-starton-control]');
    if (startOnControl) startOnControl.dataset.active = window.WoaDevice?.snapshot?.settings?.startOn || 'none';
    $$('[data-default-system]').forEach(node => { setLabel(node, window.WoaDevice?.snapshot?.settings?.startOn || 'Not available'); });
    paintDevice(); paintStoragePermission();
    persist(); renderActivity();
    window.WOAI18n?.setLanguage(state.language);
    if (languageSelect) {
      if (languageSelect.value !== state.language) languageSelect.value = state.language;
      const selected = languageSelect.selectedOptions[0];
      if (languageTriggerValue && selected && languageTriggerValue.textContent !== selected.textContent) {
        languageTriggerValue.textContent = selected.textContent;
        languageTriggerValue.lang = selected.lang || 'en';
        languageTriggerValue.dir = selected.dir || 'ltr';
      }
    }
  }
  function setLabel(node, value) {
    if (node.textContent === value || window.WOAI18n?.sourceText(node) === value) return;
    node.textContent = value;
  }
  function paintDevice() {
    const host = window.WoaDevice, data = host?.snapshot;
    const supported = data?.ok === true && data.deviceSupported === true;
    const access = host?.rootGranted === true;
    const badge = $('.root-badge');
    if (badge) {
      const checking = host?.checking === true;
      badge.dataset.rootAccess = checking ? 'checking' : String(access);
      badge.setAttribute('aria-busy', String(checking));
      setLabel(badge.querySelector('[data-root-label]'), checking ? 'Checking root…' : access ? 'Root access granted' : 'No root access');
      badge.title = checking ? 'Checking root…' : access ? (data?.toolsMessage || data?.mountMessage || 'Root access granted') : data?.rootMessage || 'Grant root access in your root manager, then refresh.';
      badge.setAttribute('role','button'); badge.tabIndex = 0;
      badge.setAttribute('aria-label', 'Root access details');
    }
    const mounted = access && typeof data.mounted === 'boolean' ? data.mounted : null;
    const mountIssue = access && mounted === false && ['elsewhere','blocked','unknown'].includes(data.windowsMountState);
    const mountLabel = mounted === null ? 'Not available' : mounted ? (data.windowsMountReadOnly ? 'Read-only' : 'Mounted') : mountIssue
      ? {elsewhere:'Mounted elsewhere',blocked:'Mount folder in use',unknown:'Mount status unknown'}[data.windowsMountState] : 'Not mounted';
    $$('[data-device-mount-status],[data-mount-status],[data-storage-state],[data-windows-storage-status]').forEach(node => { setLabel(node, mountLabel); node.classList.toggle('available', mounted === true); node.classList.toggle('mounted', mounted === true); });
    $$('[data-mount]').forEach(button => { if (mounted === null) button.removeAttribute('aria-pressed'); else button.setAttribute('aria-pressed', String(mounted)); const label = button.querySelector('strong'); if (label) setLabel(label, mounted ? 'Unmount Windows' : mountIssue ? 'Check Windows mount' : 'Mount Windows'); });
    $$('[data-mount-destination]').forEach(node => { setLabel(node, access ? (data.mountPath || 'Not available') : 'Not available'); });
    const mountPath = mounted === true ? data.windowsMountLocation || data.mountPath : mountIssue ? data.windowsMountLocation : '';
    $$('[data-storage-path]').forEach(node => setLabel(node, mountPath || '—'));
    const partitionHint = $('[data-partition-hint]');
    if (partitionHint) {
      const hint = mounted === true ? (data.windowsMountReadOnly ? 'Browse Windows files in read-only mode' : 'Windows files are available in File Explorer')
        : mountIssue ? data.windowsMountNotice || 'Refresh the device to check the mount again.'
        : mounted === false ? 'Mount to browse Windows files from Android'
        : host?.checking ? 'Checking device…' : 'Root access is required to mount Windows.';
      setLabel(partitionHint, hint);
    }
    const specs = $$('.device-stats dd');
    const values = [supported && Number.isFinite(data.ramGB) && data.ramGB > 0 ? data.ramGB.toFixed(1) + ' GB' : '—', supported && Number.isFinite(data.screenHz) && data.screenHz > 0 ? '11.0” · ' + Math.round(data.screenHz) + 'Hz' : '—', access && ['A','B'].includes(data.slot) ? data.slot : '—', supported && typeof data.architecture === 'string' ? data.architecture : '—'];
    specs.forEach((node,index) => { setLabel(node, values[index]); });
    const stamp = access && typeof data.lastBootBackup === 'string' && Number.isFinite(Date.parse(data.lastBootBackup)) ? data.lastBootBackup : null;
    $$('[data-boot-backup-date]').forEach(node => { setLabel(node, stamp ? new Intl.DateTimeFormat(dateLocale(), {year:'numeric',month:'short',day:'numeric'}).format(new Date(stamp)) : '—'); });
    for (const system of ['android','windows']) {
      const usage = system === 'android' && window.WOAVitals?.androidStorage
        ? window.WOAVitals.androidStorage
        : supported && (system === 'android' || mounted === true) ? data[system] : null;
      const known = usage && [usage.totalGB,usage.usedGB,usage.freeGB].every(Number.isFinite) && usage.totalGB > 0 && usage.usedGB >= 0 && usage.freeGB >= 0 && usage.usedGB <= usage.totalGB && usage.freeGB <= usage.totalGB && usage.usedGB + usage.freeGB <= usage.totalGB + .01;
      $$('.storage-' + system).forEach(card => {
        setLabel(card.querySelector('.storage-amount strong'), known ? usage.usedGB.toFixed(1) + ' GB' : '— GB');
        setLabel(card.querySelector('.storage-amount small'), known ? '/ ' + usage.totalGB.toFixed(1) + ' GB' : 'Not available');
        setLabel(card.querySelector('.storage-card-footer strong'), known ? usage.freeGB.toFixed(1) + ' GB' : '— GB');
        const meter = card.querySelector('.storage-meter'); meter.hidden = !known;
        if (known) { meter.setAttribute('aria-valuemin','0'); meter.setAttribute('aria-valuemax',String(usage.totalGB)); meter.setAttribute('aria-valuenow',String(usage.usedGB)); meter.setAttribute('aria-valuetext',usage.usedGB.toFixed(1) + ' GB / ' + usage.totalGB.toFixed(1) + ' GB'); meter.firstElementChild.style.width = (100 * usage.usedGB / usage.totalGB) + '%'; }
        else { ['aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext'].forEach(key => meter.removeAttribute(key)); meter.firstElementChild.removeAttribute('style'); }
        if (system === 'android') card.querySelectorAll('[data-android-storage-status]').forEach(node => { setLabel(node, known ? 'Android' : 'Not available'); node.classList.toggle('available', !!known); });
      });
    }
    $$('[data-tool-state]').forEach(node => { setLabel(node, access ? 'Windows utility' : 'Not available'); node.classList.remove('mounted'); });
    $$('[data-toggle-tool]').forEach(button => { button.removeAttribute('aria-pressed'); button.classList.remove('is-enabled'); });
  }
  function paintStoragePermission() {
    const badge = $('[data-storage-permission-status]');
    const button = $('[data-storage-permission]');
    if (!badge || !button) return;
    const hosted = window.WoaDevice?.hosted;
    const granted = window.WoaDevice?.snapshot?.storagePermission;
    badge.dataset.state = !hosted || typeof granted !== 'boolean' ? 'unavailable' : granted ? 'granted' : 'denied';
    setLabel(badge, !hosted ? 'Android app required' : granted === true ? 'Granted' : granted === false ? 'Not granted' : 'Not available');
    button.disabled = permissionBusy;
    button.setAttribute('aria-busy', String(permissionBusy));
  }
  async function manageStoragePermission() {
    if (permissionBusy) return;
    if (!window.WoaDevice?.hosted) {
      showDialog('Storage permission', 'Open the Android app to manage storage permission.', [
        {label:'Close'}, {label:'Android app',primary:true,action:() => { location.href = '/app.html'; }}
      ]);
      return;
    }
    permissionBusy = true; paintStoragePermission();
    try {
      const result = await window.WoaDevice.request('file_access');
      if (result.ok !== true) throw new Error(result.message || 'Not available');
      // Opening settings is not a grant. Only a fresh Android status can change this badge.
      await window.WoaDevice.refresh();
    } catch (error) { showDialog('Storage permission', error.message || 'Not available'); }
    finally { permissionBusy = false; paintStoragePermission(); }
  }
  function requireDevice(action, toolName) {
    const bootloader = window.WoaDevice?.snapshot?.bootloader;
    if (action === 'boot_windows' && (bootloader?.state === 'locked' || bootloader?.state === 'conflict')) {
      showDialog('Bootloader', bootloader.summary, [{label:'Close'}], true);
      return false;
    }
    if (window.WoaDevice?.rootGranted && (action === 'configure' || window.WoaDevice.snapshot.actions?.includes(action))) return true;
    const title = toolName || 'Root access required';
    const choices = [{label:'Close'}];
    if (window.WoaDevice?.hosted) choices.push({label:'Refresh',primary:true,action:() => window.WoaDevice.refresh()});
    else choices.push({label:'Android app',primary:true,action:() => { location.href = '/app.html'; }});
    const data = window.WoaDevice?.snapshot;
    const message = window.WoaDevice?.rootGranted ? (data?.toolsMessage || data?.mountMessage || 'This action is currently unavailable. Refresh device status.') : (data?.rootMessage || 'Grant this app root access in your root manager, then refresh. This build supports Xiaomi Pad 5 (nabu).');
    showDialog(title, message, choices, false, toolName ? 'toolbox' : '');
    return false;
  }
  let bootProgress;
  const bootSteps = ['Backing up boot image','Writing UEFI image','Verifying flash','Requesting reboot'];

  function showBootProgress(title = 'Boot to Windows') {
    showDialog(title,'Working on it. Keep the device connected to power.',[]);
    setDialogIcon('windows');
    dialog.dataset.bootProgress = 'true';
    pendingDeviceDialog = true;
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'boot-slide-close';
    close.setAttribute('aria-label','Hide progress');
    close.title = 'Hide progress';
    close.innerHTML = iconMarkup('close');
    close.addEventListener('click',() => closeModal({force:true}));
    const meter = document.createElement('progress');
    meter.className = 'boot-progress-meter';
    meter.max = bootSteps.length;
    meter.setAttribute('aria-label','Windows boot progress');
    const list = document.createElement('ol');
    list.className = 'boot-progress-steps';
    const rows = bootSteps.map(label => {
      const row = document.createElement('li');
      row.dataset.state = 'pending';
      const icon = document.createElement('span');
      icon.className = 'boot-progress-status';
      icon.setAttribute('aria-hidden','true');
      icon.innerHTML = iconMarkup('check');
      const name = document.createElement('span');
      name.textContent = label;
      row.append(icon,name);
      list.append(row);
      return row;
    });
    extras.append(close,meter,list);
    const progress = {title,generation:dialogGeneration,close,meter,rows,phase:-1,finished:false};
    bootProgress = progress;
    return progress;
  }

  function progressVisible(progress) {
    return progress.generation === dialogGeneration && shade.classList.contains('show');
  }

  function paintBootProgress(progress,phase,failed = false) {
    if (phase < progress.phase) return;
    progress.phase = phase;
    progress.meter.value = phase;
    progress.rows.forEach((row,index) => {
      row.dataset.state = index < phase ? 'done' : index === phase ? (failed ? 'failed' : 'active') : 'pending';
      if (index === phase && !failed) row.setAttribute('aria-current','step');
      else row.removeAttribute('aria-current');
    });
  }

  window.addEventListener('woa:boot-progress',event => {
    const {kind,phase,message} = event.detail;
    if (kind === 'started') {
      if (!bootProgress || bootProgress.finished) showBootProgress();
      deviceBusy = true;
      return;
    }
    const progress = bootProgress;
    if (!progress || progress.finished) return;
    if (kind === 'phase' && Number.isInteger(phase) && phase >= 0 && phase < bootSteps.length) {
      paintBootProgress(progress,phase);
      return;
    }
    if (kind !== 'failed' && kind !== 'finished') return;
    progress.finished = true;
    deviceBusy = false;
    if (progressVisible(progress)) {
      pendingDeviceDialog = false;
      progress.close.setAttribute('aria-label','Close');
      progress.close.title = 'Close';
      description.textContent = kind === 'failed' ? (message || 'Windows boot stopped.') : 'Reboot requested.';
    }
    if (kind === 'failed') {
      if (progress.phase >= 0) paintBootProgress(progress,progress.phase,true);
      if (!progressVisible(progress)) toast(message || 'Windows boot stopped.');
      window.WoaDevice.refresh();
    } else {
      paintBootProgress(progress,bootSteps.length);
      record(progress.title,'Reboot requested.');
      if (window.WOAPreview && progressVisible(progress)) closeModal({force:true});
      if (window.WOAPreview) success('Sample boot request confirmed.');
    }
  });

  async function runDevice(action, args, title) {
    if (deviceBusy) { toast('Connecting to device…'); return; }
    const toolbox = Object.hasOwn(toolActions, title);
    if (!requireDevice(action, toolbox ? title : undefined)) return;
    deviceBusy = true;
    const nativeToolbox = toolbox && window.WoaDevice.hosted && !window.WOAPreview;
    const showResult = (message, choices) => {
      showDialog(title, message, choices, false, toolbox ? 'toolbox' : '');
      if (action === 'boot_windows') setDialogIcon('windows');
    };
    const progress = action === 'boot_windows' ? showBootProgress(title) : null;
    if (nativeToolbox) {
      closeModal({animate:false});
    } else if (!progress) {
      showResult('Please wait…', []);
      pendingDeviceDialog = true;
      shade.setAttribute('aria-busy','true');
    }
    const generation = dialogGeneration;
    const current = () => generation === dialogGeneration && shade.classList.contains('show');
    let refreshAfter = true;
    let handedOff = false;
    try {
      const result = await window.WoaDevice.request(action,args);
      if (result.ok !== true) {
        if (result.code === 'QUICKBOOT_UNAVAILABLE') {
          refreshAfter = false;
          if (current()) closeModal({force:true});
          toast(result.message || 'Refresh Boot status to prepare the UEFI image and active slot.');
          return;
        }
        if (result.code === 'UEFI_REQUIRED' && window.WOAHostUI?.pickImage) {
          if (current()) showDialog('Choose boot image', result.message, [{label:'Cancel'},{label:'Choose image',primary:true,action:() => window.WOAHostUI.pickImage(args?.mode)}]);
          return;
        }
        throw new Error(result.message || 'Not available');
      }
      if (progress && result.bootProgress) {
        handedOff = true;
        refreshAfter = false;
        return;
      }
      // The native dialog refreshes status when it closes.
      refreshAfter = !result.openedNativeDialog;
      record(title, result.openedNativeScreen && action !== 'boot_windows' ? 'Tool opened.' : result.message || 'Request sent to Android.');
      if (current()) closeModal({force:true, animate:!result.openedNativeDialog});
      if (!result.openedNativeScreen && !result.openedNativeDialog) {
        if (action === 'mount' || action === 'unmount') {
          if (result.mounted === (action === 'mount')) success(result.mounted ? 'Windows mounted' : 'Windows unmounted');
          else toast(result.message || 'Windows mount status could not be confirmed.');
        } else success(result.message || 'Request sent to Android.');
      }
    } catch (error) {
      if (current() || (nativeToolbox && generation === dialogGeneration)) showResult(error.message || 'Not available');
      else toast(error.message || 'Not available');
    } finally {
      if (!handedOff) {
        if (progress) progress.finished = true;
        pendingDeviceDialog = false;
        if (current()) shade.removeAttribute('aria-busy');
        deviceBusy = false;
      }
      if (refreshAfter) await window.WoaDevice.refresh();
    }
  }
  async function saveDevicePreference(key,value) {
    if (deviceBusy) { toast('Connecting to device…'); return; }
    deviceBusy = true;
    const generation = dialogGeneration;
    try {
      const result = await window.WoaDevice.request('configure',{[key]:value});
      if (result.ok !== true) throw new Error(result.message || 'Not available');
      window.WoaDevice.updateSettings(result.settings || {[key]:value});
      success('Preference updated');
      if (key === 'mountToMnt' || key === 'autoMount' || key === 'selinuxOnMount') await window.WoaDevice.refresh();
    } catch (error) { if (generation === dialogGeneration) showDialog('Preferences',error.message || 'Not available'); else toast(error.message || 'Not available'); }
    finally { deviceBusy = false; }
  }

  function finishStartup() {
    startupActive = false;
    startupTimers.forEach(clearTimeout); startupTimers = [];
    startupDismissEvents.forEach(type => document.removeEventListener(type, finishStartup, true));
    if (startupScreen) {
      startupScreen.hidden = true; startupScreen.classList.remove('is-visible', 'is-leaving');
      startupScreen.removeEventListener('animationend', startupAnimationEnd);
      startupScreen.removeEventListener('transitionend', startupAnimationEnd);
      startupScreen.remove();
    }
  }
  function startupAnimationEnd(event) {
    if (event.target === startupScreen && startupScreen.classList.contains('is-leaving')) finishStartup();
  }
  function startStartup() {
    if (startupHandled || !startupScreen?.isConnected) return;
    startupHandled = true;
    const navigation = performance.getEntriesByType?.('navigation')?.[0];
    if (window.WoaDevice?.hosted || reducedMotion.matches || document.visibilityState === 'hidden' || navigation?.type === 'back_forward') { finishStartup(); return; }
    startupScreen.setAttribute('aria-hidden', 'true');
    startupScreen.style.pointerEvents = 'none';
    startupScreen.hidden = false; startupScreen.classList.add('is-visible'); startupActive = true;
    startupDismissEvents.forEach(type => document.addEventListener(type, finishStartup, { capture: true, passive: true }));
    startupScreen.addEventListener('animationend', startupAnimationEnd);
    startupScreen.addEventListener('transitionend', startupAnimationEnd);
    startupTimers.push(setTimeout(() => { if (startupActive) startupScreen.classList.add('is-leaving'); }, 1400));
    startupTimers.push(setTimeout(finishStartup, 1850));
    // Cleanup remains independent of CSS support or interrupted animation events.
    startupTimers.push(setTimeout(finishStartup, 2400));
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') finishStartup(); });
  window.addEventListener('pagehide', () => { finishStartup(); lastBootTap = -Infinity; });
  window.addEventListener('pageshow', event => { if (event.persisted) finishStartup(); });
  function navigate(page, updateHash = true) {
    lastBootTap = -Infinity;
    closeDropdown();
    if (!pages.includes(page)) page = 'home';
    if ($('#menu-popup')) $('#menu-popup').hidden = true;
    $('#nav-menu-btn')?.setAttribute('aria-expanded', 'false');
    if (updateHash && location.hash !== '#' + page) {
      if (window.WoaDevice?.hosted) history.replaceState(null, '', '#' + page);
      else history.pushState(null, '', '#' + page);
    }
    const previous = currentPage;
    const transition = hasNavigated && previous !== page;
    if (hasNavigated && page === previous) return;
    if (shade.classList.contains('show')) closeModal();
    const outgoing = $('#page-' + previous), incoming = $('#page-' + page);
    const moveFocus = previous !== page && outgoing?.contains(document.activeElement);
    if (hasNavigated) {
      pageScroll.set(previous, window.scrollY);
      const backwards = pages.indexOf(page) < pages.indexOf(previous);
      incoming.dataset.direction = backwards !== (document.documentElement.dir === 'rtl') ? 'backward' : 'forward';
    }
    currentPage = page; hasNavigated = true;
    if (page === 'boot') bootLauncher.setAttribute('aria-current', 'page');
    else bootLauncher.removeAttribute('aria-current');
    $$('.page').forEach(node => {
      const visible = node === incoming;
      node.classList.toggle('current', visible); node.setAttribute('aria-hidden', String(!visible)); node.inert = !visible;
    });
    $$('.pill-tab,.menu-item').forEach(button => {
      const selected = button.dataset.nav === page; button.classList.toggle('active', selected);
      if (selected) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
    });
    if (transition) {
      navigationMotion?.cancel();
      navigationMotion = undefined;
      const tab = page === 'boot' ? bootLauncher : $('.pill-tab.active');
      const glyph = tab?.querySelector('svg');
      if (!reducedMotion.matches && glyph?.animate) {
        navigationMotion = glyph.animate([
          {transform:'scale(.92)',easing:'cubic-bezier(.2,.75,.25,1)'},
          {transform:'translateY(-3px) scale(1.13)',offset:.45,easing:'cubic-bezier(.2,.75,.3,1)'},
          {transform:'none'}
        ],{duration:240});
      }
    }
    window.dispatchEvent(new Event('woa:pagechange'));
    document.title = ({home:'Device',storage:'Storage',boot:'Boot Manager',tools:'Toolbox',preferences:'Preferences'})[page] + ' · Naboot';
    const top = pageScroll.get(page) || 0;
    if (window.scrollY !== top) window.scrollTo(0, top);
    if (moveFocus) {
      const target = incoming.querySelector('h1,h2') || incoming;
      target.tabIndex = -1; target.focus({preventScroll:true});
    }
  }
  document.querySelector('.skip-link')?.addEventListener('click', event => {
    const main = document.getElementById('main-content');
    if (main) { event.preventDefault(); main.tabIndex = -1; main.focus(); }
  });
  function restorePage() { navigate(location.hash.slice(1), false); }
  function handleBack() {
    finishStartup();
    if (openDropdown) { closeDropdown(true); return true; }
    if (shade.classList.contains('show')) { closeModal(); return true; }
    if (currentPage !== 'home') {
      pageScroll.set('home', 0);
      navigate('home', false);
      history.replaceState(null, '', '#home');
      return true;
    }
    return false;
  }
  window.addEventListener('popstate', restorePage);
  window.addEventListener('hashchange', restorePage);
  colorScheme.addEventListener?.('change', () => { if (state.theme === 'system' || state.theme === 'material') applyTheme(); });
  window.addEventListener('woa:materialpalette',render);

  function clearBootSlide() {
    const cleanup = bootSlideCleanup; bootSlideCleanup = null; cleanup?.();
    delete bootLauncher.dataset.confirming;
  }
  function closeModal({force = false, animate = true} = {}) {
    if (!shade.classList.contains('show') || (pendingDeviceDialog && !force)) return;
    clearBootSlide();
    dialogGeneration++;
    shade.classList.toggle('instant-close', !animate);
    shade.classList.remove('show');
    shade.removeAttribute('aria-busy');
    modalBackground.forEach(node => { node.inert = false; });
    document.body.style.overflow = savedOverflow;
    if (dialogFocus?.isConnected) dialogFocus.focus({ preventScroll: true });
    shade.inert = true;
    shade.setAttribute('aria-hidden', 'true');
  }
  function setDialogIcon(name) {
    dialogIcon.hidden = !name;
    dialogIcon.innerHTML = name ? iconMarkup(name) : '';
  }
  function showDialog(title, message, choices = [{ label: 'Close' }], caution = false, layout = '') {
    closeDropdown();
    clearBootSlide();
    delete dialog.dataset.confirmation;
    delete dialog.dataset.bootProgress;
    if (layout) dialog.dataset.layout = layout;
    else delete dialog.dataset.layout;
    pendingDeviceDialog = false;
    shade.removeAttribute('aria-busy');
    setDialogIcon(caution ? 'info' : null);
    lastBootTap = -Infinity;
    const generation = ++dialogGeneration;
    if (!shade.classList.contains('show')) { dialogFocus = document.activeElement; savedOverflow = document.body.style.overflow; }
    $('#modal-title').textContent = title; description.textContent = message;
    extras.replaceChildren(); buttons.replaceChildren();
    choices.forEach(choice => {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = choice.label;
      if (choice.primary) button.className = 'primary';
      button.addEventListener('click', () => { if (choice.primary && choice.action && choice.haptic !== false) haptic(); if (choice.keepOpen) choice.action?.(); else { closeModal(); choice.action?.(); } });
      buttons.append(button);
    });
    modalBackground.forEach(node => { node.inert = true; });
    document.body.style.overflow = 'hidden';
    shade.inert = false;
    shade.setAttribute('aria-hidden', 'false');
    shade.classList.remove('instant-close');
    shade.classList.add('show');
    dialog.scrollTop = 0;
    requestAnimationFrame(() => { if (generation === dialogGeneration && shade.classList.contains('show')) (buttons.querySelector('button') || dialog).focus({ preventScroll: true }); });
  }
  shade.addEventListener('click', event => { if (event.target === shade) closeModal(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && openDropdown) { event.preventDefault(); closeDropdown(true); return; }
    if (event.key === 'Escape') { closeModal(); if ($('#menu-popup')) $('#menu-popup').hidden = true; $('#nav-menu-btn')?.setAttribute('aria-expanded', 'false'); return; }
    if (event.key !== 'Tab' || !shade.classList.contains('show')) return;
    const nodes = Array.from(dialog.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),[tabindex="0"]')).filter(node => node.tabIndex >= 0 && !node.hidden && node.getClientRects().length);
    const first = nodes[0], last = nodes[nodes.length - 1];
    if (!first) { event.preventDefault(); dialog.focus(); }
    else if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
  });
  function closeDropdown(restoreFocus = false) {
    if (!openDropdown) return;
    const {trigger,menu} = openDropdown;
    openDropdown = null;
    menu.hidden = true;
    trigger.setAttribute('aria-expanded','false');
    if (restoreFocus && trigger.isConnected) trigger.focus({preventScroll:true});
  }

  function positionDropdown() {
    if (!openDropdown) return;
    const {trigger,menu,minWidth} = openDropdown;
    const anchor = trigger.getBoundingClientRect();
    const topInset = Math.max(8,$('.topbar').getBoundingClientRect().bottom + 4);
    const bottomInset = Math.min(innerHeight - 8,$('.bottom-pill-wrap').getBoundingClientRect().top - 4);
    if (anchor.bottom < topInset || anchor.top > bottomInset || !trigger.getClientRects().length) {
      closeDropdown();
      return;
    }
    const below = Math.max(0,bottomInset - anchor.bottom - 6);
    const above = Math.max(0,anchor.top - topInset - 6);
    const width = Math.min(Math.max(anchor.width,minWidth),innerWidth - 16);
    menu.style.width = width + 'px';
    const left = minWidth ? (document.dir === 'rtl' ? anchor.left : anchor.right - width) : anchor.left;
    menu.style.left = Math.min(Math.max(8,left),innerWidth - width - 8) + 'px';
    const openAbove = below < menu.scrollHeight && above > below;
    menu.style.maxHeight = (openAbove ? above : below) + 'px';
    menu.style.top = (openAbove ? anchor.top - 6 - menu.offsetHeight : anchor.bottom + 6) + 'px';
  }

  function focusDropdownOption(menu,option) {
    if (!option || menu.hidden) return;
    option.focus({preventScroll:true});
    const list = menu.getBoundingClientRect();
    const row = option.getBoundingClientRect();
    if (row.top < list.top) menu.scrollTop -= list.top - row.top;
    else if (row.bottom > list.bottom) menu.scrollTop += row.bottom - list.bottom;
  }

  function createDropdown({id,label,labelledBy,selected,choose,translate = true, commands = false}) {
    const menu = document.createElement('div');
    menu.id = id;
    menu.className = 'language-options';
    const role = commands ? 'menu' : 'listbox';
    menu.setAttribute('role',role);
    if (labelledBy) menu.setAttribute('aria-labelledby',labelledBy);
    else menu.setAttribute('aria-label',label);
    menu.translate = translate;
    menu.hidden = true;
    app.append(menu);
    let typed = '', lastKey = 0;

    function show(trigger, options, fromEnd = false) {
      if (openDropdown?.trigger === trigger) { closeDropdown(true); return; }
      closeDropdown();
      typed = '';
      lastKey = 0;
      const current = selected?.();
      const rows = options().map(option => {
        const checked = !commands && option.value === current;
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'language-option';
        row.setAttribute('role',commands ? 'menuitem' : 'option');
        if (!commands) row.setAttribute('aria-selected',String(checked));
        row.tabIndex = -1;
        const caption = document.createElement('span');
        caption.textContent = option.label;
        if (option.lang) caption.lang = option.lang;
        if (option.dir) caption.dir = option.dir;
        row.append(caption);
        if (checked) row.insertAdjacentHTML('beforeend',iconMarkup('check'));
        row.addEventListener('click',() => {
          closeDropdown(true);
          if (commands) option.action();
          else if (!checked) choose(option.value);
        });
        return row;
      });
      menu.replaceChildren(...rows);
      menu.hidden = false;
      trigger.setAttribute('aria-expanded','true');
      openDropdown = {menu,trigger,minWidth:commands ? 188 : 0};
      positionDropdown();
      focusDropdownOption(menu,rows.find(row => row.getAttribute('aria-selected') === 'true')
        || rows[fromEnd ? rows.length - 1 : 0]);
    }

    menu.addEventListener('keydown',event => {
      if (event.key === 'Tab') { closeDropdown(true); return; }
      const rows = Array.from(menu.children);
      const index = rows.indexOf(document.activeElement);
      const next = {ArrowDown:Math.min(index + 1,rows.length - 1),ArrowUp:Math.max(index - 1,0),
        Home:0,End:rows.length - 1}[event.key];
      if (typeof next === 'number') {
        event.preventDefault();
        focusDropdownOption(menu,rows[next]);
        return;
      }
      if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.key === ' '
        || Array.from(event.key).length !== 1) return;
      const key = event.key.normalize().toLowerCase();
      const now = performance.now();
      const extending = now - lastKey < 700 && typed && typed !== key;
      typed = extending ? typed + key : key;
      lastKey = now;
      const start = index + (extending ? 0 : 1);
      for (let offset = 0; offset < rows.length; offset++) {
        const row = rows[(start + offset + rows.length) % rows.length];
        if (row.textContent.trim().normalize().toLowerCase().startsWith(typed)) {
          event.preventDefault();
          focusDropdownOption(menu,row);
          break;
        }
      }
    });
    return (trigger,options) => {
      trigger.setAttribute('aria-haspopup',role);
      trigger.setAttribute('aria-controls',id);
      trigger.setAttribute('aria-expanded','false');
      trigger.addEventListener('click',() => show(trigger,options));
      trigger.addEventListener('keydown',event => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        event.preventDefault();
        if (openDropdown?.trigger !== trigger) show(trigger,options,event.key === 'ArrowUp');
      });
      trigger.hidden = false;
    };
  }

  function attachDropdown(trigger,config) {
    createDropdown(config)(trigger,config.options);
  }

  if (languageSelect && languageTrigger) {
    const featured = ['system','en','fil','es','id','zh-Hans','ja','de','fr','hi','ar'];
    const rank = option => featured.includes(option.value) ? featured.indexOf(option.value) : featured.length;
    attachDropdown(languageTrigger,{
      id:'language-options',labelledBy:'language-setting-label',translate:false,
      options:() => Array.from(languageSelect.options).sort((a,b) => rank(a) - rank(b))
        .map(option => ({value:option.value,label:option.textContent,lang:option.lang || 'en',dir:option.dir || 'ltr'})),
      selected:() => state.language,
      choose:value => {
        languageSelect.value = value;
        languageSelect.dispatchEvent(new Event('change',{bubbles:true}));
      }
    });
    languageSelect.hidden = true;
  }
  document.addEventListener('pointerdown',event => {
    if (openDropdown && !openDropdown.menu.contains(event.target) && !openDropdown.trigger.contains(event.target)) closeDropdown();
  });
  window.addEventListener('scroll',positionDropdown,{capture:true,passive:true});
  window.addEventListener('resize',positionDropdown,{passive:true});

  function showBootSlide(title, message, run) {
    showDialog(title, message, []);
    dialog.dataset.confirmation = 'slide';
    setDialogIcon('windows');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'boot-slide-close';
    close.setAttribute('aria-label', 'Close');
    close.innerHTML = iconMarkup('close');
    close.addEventListener('click', () => closeModal());
    dialog.prepend(close);
    const generation = dialogGeneration;
    const prompt = 'Slide to boot';
    const releasePrompt = 'Release to boot';
    const control = document.createElement('div'); control.className = 'boot-slide-control';
    const track = document.createElement('div'); track.className = 'boot-slide-track';
    const fill = document.createElement('span'); fill.className = 'boot-slide-fill'; fill.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span'); label.className = 'boot-slide-label'; label.id = 'boot-slide-label'; label.textContent = prompt;
    const thumb = document.createElement('button'); thumb.type = 'button'; thumb.className = 'boot-slide-thumb';
    thumb.setAttribute('aria-labelledby', 'boot-slide-label modal-title'); thumb.setAttribute('aria-describedby', 'boot-slide-help');
    thumb.innerHTML = '<svg class="boot-slide-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 5 7 7-7 7m7-14 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' + iconMarkup('check', 'svg-icon fluent-icon boot-slide-check');
    const help = document.createElement('p'); help.hidden = true; help.id = 'boot-slide-help'; help.textContent = 'Slide the handle to confirm, or press Enter.';
    track.append(fill, label, thumb);
    control.append(track,help);
    extras.append(control);
    let live = true, done = false, pointer = null, startX = 0, ready = false;
    let bounds, travel = 0, frame = null, nextX = 0, nextY = 0;
    const listeners = [];
    const listen = (node, type, handler) => { node.addEventListener(type, handler); listeners.push(() => node.removeEventListener(type, handler)); };
    const isCurrent = () => live && generation === dialogGeneration && shade.classList.contains('show') && control.isConnected && extras.contains(control);
    const measure = () => {
      const inset = parseFloat(getComputedStyle(track).getPropertyValue('--boot-slide-inset')) || 7;
      bounds = track.getBoundingClientRect();
      travel = Math.max(0, track.clientWidth - thumb.offsetWidth - inset * 2);
    };
    const paint = (distance, canConfirm = false) => {
      const position = Math.max(0, Math.min(travel, distance));
      const progress = travel > 0 ? position / travel : 0;
      track.style.setProperty('--boot-slide-x', position + 'px');
      track.style.setProperty('--boot-slide-label-opacity', String(Math.max(0, 1 - progress * 2)));
      track.classList.toggle('is-ready', canConfirm);
      if (ready !== canConfirm) { ready = canConfirm; label.textContent = ready ? releasePrompt : prompt; }
    };
    const release = () => {
      if (frame !== null) { cancelAnimationFrame(frame); frame = null; }
      const captured = pointer; pointer = null;
      if (captured !== null) { try { if (thumb.hasPointerCapture?.(captured)) thumb.releasePointerCapture(captured); } catch { /* Capture may already be released by the browser. */ } }
      track.classList.remove('is-dragging');
    };
    const reset = () => { release(); if (!done) paint(0); };
    const confirm = () => {
      if (done || !isCurrent()) return;
      done = true; run();
    };
    const update = (x, y) => {
      const nearTrack = y >= bounds.top - 24 && y <= bounds.bottom + 24;
      const distance = Math.max(0, x - startX);
      paint(distance, travel > 0 && distance / travel >= .95 && nearTrack);
    };
    listen(thumb, 'pointerdown', event => {
      if (!isCurrent() || track.hidden || pointer !== null || event.button !== 0 || event.isPrimary === false) return;
      measure();
      if (!travel) return;
      event.preventDefault(); thumb.focus({ preventScroll: true });
      pointer = event.pointerId; startX = event.clientX; paint(0); track.classList.add('is-dragging');
      try { thumb.setPointerCapture(event.pointerId); } catch { /* Keyboard and button alternatives remain available. */ }
    });
    listen(thumb, 'pointermove', event => {
      if (!isCurrent() || event.pointerId !== pointer) return;
      event.preventDefault();
      nextX = event.clientX; nextY = event.clientY;
      if (frame === null) frame = requestAnimationFrame(() => { frame = null; update(nextX, nextY); });
    });
    listen(thumb, 'pointerup', event => {
      if (!isCurrent() || event.pointerId !== pointer) return;
      // Recheck the live track at release even if the last move is waiting for a frame.
      event.preventDefault(); measure(); update(event.clientX, event.clientY); const complete = ready; release();
      if (complete) confirm(); else paint(0);
    });
    listen(thumb, 'pointercancel', event => { if (event.pointerId === pointer) reset(); });
    listen(thumb, 'lostpointercapture', event => { if (event.pointerId === pointer) reset(); });
    listen(thumb, 'keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault(); if (!event.repeat && !track.hidden) confirm();
    });
    listen(thumb, 'click', event => { event.preventDefault(); if (event.detail === 0 && !track.hidden) confirm(); });
    listen(window, 'resize', reset); listen(window, 'orientationchange', reset); listen(window, 'blur', reset);
    bootSlideCleanup = () => { live = false; reset(); close.remove(); listeners.forEach(remove => remove()); };
    requestAnimationFrame(() => { if (isCurrent()) thumb.focus({preventScroll:true}); });
  }
  function boot(target, method = 'Primary', quickConfirmation = state.confirmQuickboot) {
    const action = ({'Windows 11':'boot_windows',Android:'boot_android',Fastboot:'reboot_fastboot',Recovery:'reboot_recovery','Power Off':'power_off'})[target];
    if (!requireDevice(action)) return;
    const status = window.WoaDevice?.snapshot;
    if (method === 'Quick' && status?.quickBootReady === false) {
      if (shade.classList.contains('show')) closeModal();
      toast(status.quickBootNotice || 'Refresh Boot status to prepare the UEFI image and active slot.');
      return;
    }
    const titles = {Android:'Boot to Android',Fastboot:'Reboot to Fastboot',Recovery:'Reboot to Recovery','Power Off':'Power Off'};
    const title = titles[target] || (method === 'Backup' ? 'Backup Boot to Windows' : 'Boot to Windows');
    const image = target === 'Windows 11' && ['Quick','Primary'].includes(method) ? window.WoaDevice?.snapshot?.primaryImage : null;
    const run = () => runDevice(action, { confirmed:true, mode:method, ...(image?.ready && image.path ? {expectedImagePath:image.path} : {}) }, title);
    if (target === 'Windows 11') {
      if (method === 'Quick' && !quickConfirmation) { run(); return; }
      if (method === 'Quick') window.WoaDevice?.prepareQuickboot();
      const confirmationTitle = method === 'Quick' ? 'Quickboot to Windows?' : title;
      const message = method === 'Backup' ? 'Apply this action to this device?' :
        (image?.ready && image.path ? 'Flash ' + image.path + ' to the active boot partition, then restart.' :
          image?.message || 'Uses the staged UEFI image. Check compatibility before booting.');
      if (state.bootConfirmation === 'slide') {
        showBootSlide(confirmationTitle, message, run);
      } else {
        showDialog(confirmationTitle, message, [
          {label:'Cancel'}, {label:'Boot to Windows',primary:true,keepOpen:true,haptic:false,action:run}
        ]);
        dialog.dataset.confirmation = 'button';
        setDialogIcon('windows');
      }
      bootLauncher.dataset.confirming = 'true';
    } else showDialog(title, 'Apply this action to this device?', [{label:'Cancel'},{label:title,primary:true,action:run}], true);
  }

  function downloadJSON(name, payload) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2) + '\n'], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = name; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function resourceDialog(name) {
    const links = name === 'ARM Software' ? [
      ['Windows on Arm overview', 'https://learn.microsoft.com/en-us/windows/arm/overview'],
      ['Visual Studio for Arm64', 'https://learn.microsoft.com/en-us/visualstudio/install/visual-studio-on-arm-devices'],
      ['Build apps for Arm', 'https://learn.microsoft.com/en-us/windows/arm/apps-on-arm-x86-emulation']
    ] : [
      ['Visual C++ Redistributable', 'https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist'],
      ['.NET downloads', 'https://dotnet.microsoft.com/en-us/download'],
      ['Windows App SDK', 'https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/downloads']
    ];
    showDialog(name, 'Official Microsoft resources. Choose the ARM64 download where available and check the supported operating system.', undefined, false, 'toolbox');
    const list = document.createElement('div'); list.className = 'resource-list';
    links.forEach(([label, href]) => { const link = document.createElement('a'); link.textContent = label; link.insertAdjacentHTML('beforeend', iconMarkup('external'));  link.href = href; link.target = '_blank'; link.rel = 'noopener noreferrer'; list.append(link); });
    extras.append(list);
  }
  const toolPrompts={
    "Essentials": "Copy the bundled framework installers and Windows tools to C:\\Toolbox?",
    "STA Creator": "Create Switch to Android in C:\\sta?",
    "Dualboot Kernel Patcher": "Patch and flash the kernel? For Xiaomi Pad 5 only. Incompatible kernels may prevent booting.",
    "ARM Software": "Copy ARM software shortcuts to C:\\Toolbox?",
    "Copy Atlas/ReviOS Files": "Copy an AtlasOS or ReviOS playbook to C:\\Toolbox?",
    "USB Host Mode": "Copy USB Host Mode Control to C:\\Toolbox?",
    "Rotation Toggle": "Copy QuickRotate to C:\\Toolbox?",
    "Tablet Mode Toggle": "Copy OptimizedTaskbarControl to C:\\Toolbox?",
    "Framework Installers": "Download framework installers to C:\\Toolbox? Includes C++, DirectX, OpenGL, OpenAL, PhysX and XNA.",
  };
  const toolActions = {'Essentials':'tool_essentials','STA Creator':'tool_sta','Dualboot Kernel Patcher':'tool_kernel','ARM Software':'tool_software','Copy Atlas/ReviOS Files':'tool_atlas','USB Host Mode':'tool_usb','Rotation Toggle':'tool_rotation','Tablet Mode Toggle':'tool_tablet','Framework Installers':'tool_frameworks'};
  function toolDialog(name) {
    if (!Object.hasOwn(toolPrompts, name)) return;
    if (['ARM Software','Framework Installers'].includes(name) && !window.WoaDevice?.rootGranted) { resourceDialog(name); return; }
    const action = toolActions[name];
    if (!requireDevice(action, name)) return;
    if (window.WoaDevice?.hosted && !window.WOAPreview) { runDevice(action, {}, name); return; }
    const run = () => runDevice(action, {}, name);
    const choices = [{label:'Cancel'},{label:'Continue',primary:true,action:run}];
    showDialog(name, toolPrompts[name], choices, false, 'toolbox');
  }
  languageSelect?.addEventListener('change', () => {
    const language = languagePreference(languageSelect.value);
    if (!language) return;
    hasLanguagePreference = true;
    state.language = language;
    render();
    success('Language preference saved.');
  });
  window.addEventListener('languagechange', () => { if (state.language === 'system') render(); });
  function rootDetails() {
    const host = window.WoaDevice, data = host?.snapshot;
    const lines = [host?.checking ? 'Checking root…' : data?.rootMessage || 'Root access has not been verified.'];
    if (data?.toolsMessage) lines.push('Device tools: ' + data.toolsMessage);
    if (data?.toolsReady && data?.mountMessage) lines.push('Mount session: ' + data.mountMessage);
    const choices = [{label:'Close'}];
    if (host?.hosted) choices.push({label:'Refresh',primary:true,action:async () => { await host.refresh(); rootDetails(); }});
    showDialog('Root access', lines.join('\n\n'), choices);
  }
  $('.root-badge')?.addEventListener('click', rootDetails);
  $('.root-badge')?.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); rootDetails(); } });
  app.addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button || !app.contains(button) || button.disabled) return;
    if (button.hasAttribute('data-storage-permission')) { manageStoragePermission(); return; }
    if (button.dataset.nav) { navigate(button.dataset.nav); return; }
    if (button.id === 'nav-menu-btn') { const menu = $('#menu-popup'); menu.hidden = !menu.hidden; button.setAttribute('aria-expanded', String(!menu.hidden)); return; }
    if (button.dataset.themeChoice) {
      if (state.theme !== button.dataset.themeChoice) { state.theme = button.dataset.themeChoice; render(); success('Preference updated'); }
      return;
    }
    if (bootConfirmationStyles.includes(button.dataset.bootConfirmation)) {
      if (state.bootConfirmation !== button.dataset.bootConfirmation) {
        state.bootConfirmation = button.dataset.bootConfirmation;
        render();
        success('Preference updated');
      }
      return;
    }
    if (button.dataset.starton) { if (requireDevice('configure')) showDialog('Not available','This setting is not supported on this device.'); return; }
    if (button.dataset.toggle && button.dataset.toggle in defaults) {
      const key = button.dataset.toggle;
      if (!localToggles.includes(key)) {
        if (key !== 'confirmWidgetQuickboot' && !requireDevice('configure')) return;
        const snapshot = window.WoaDevice?.snapshot;
        if (!snapshot) return;
        if (!snapshot.supportedSettings?.includes(key)) { showDialog('Not available','This setting is not supported on this device.'); return; }
        saveDevicePreference(key, !snapshot.settings?.[key]); return;
      }
      state[key] = !state[key];
      if (key === 'haptic' && state.haptic) haptic();
      render(); const labelNode = button.closest('.setting-row')?.querySelector('strong');
      const label = (labelNode && (window.WOAI18n?.sourceText(labelNode) || labelNode.textContent)) || key;
      record('Preference updated', label + ': ' + (state[key] ? 'enabled' : 'disabled') + '.'); success('Preference updated'); return;
    }
    if (button.hasAttribute('data-mount')) { mountWindows(); return; }
    if (button.dataset.boot) { boot(button.dataset.boot, button.dataset.method || 'Primary'); return; }
    if (button.dataset.tool) { toolDialog(button.dataset.tool); return; }
    if (button.dataset.toggleTool) { const key = button.dataset.toggleTool; toolDialog(key === 'usb' ? 'USB Host Mode' : 'Rotation Toggle'); return; }
    if (button.dataset.link === 'telegram') {
      showDialog('Open Telegram?', 'Opens the Xiaomi Pad 5 Windows on ARM community on Telegram.', [
        { label: 'Cancel' },
        { label: 'Open site', primary: true, action: () => window.open('https://t.me/nabuwoa', '_blank', 'noopener,noreferrer') },
      ], false, 'toolbox');
      return;
    }
    if (button.hasAttribute('data-export-activity')) { downloadJSON('woa-helper-activity.json', { app: 'Naboot', version: 1, exportedAt: new Date().toISOString(), activity }); success('Activity downloaded.'); return; }
    if (button.hasAttribute('data-clear-activity')) { showDialog('Clear activity?', 'Remove the activity history stored in this browser.', [{ label: 'Cancel' }, { label: 'Clear activity', primary: true, action: () => { activity = []; persist(); renderActivity(); success('Activity cleared.'); } }]); }
  });
  document.addEventListener('click', event => { if (!event.target.closest('.menu-wrap') && $('#menu-popup')) { $('#menu-popup').hidden = true; $('#nav-menu-btn')?.setAttribute('aria-expanded', 'false'); } });

  reducedMotion.addEventListener?.('change', event => { if (event.matches) { finishStartup(); navigationMotion?.cancel(); } });
  window.addEventListener('woa:devicechange', render);
  window.addEventListener('woa:vitals', paintDevice);
  const activityDisclosure = $('.activity-disclosure');
  activityDisclosure.addEventListener('click', () => {
    const list = $('#activity-list');
    list.hidden = !list.hidden;
    activityDisclosure.setAttribute('aria-expanded', String(!list.hidden));
  });
  function mountWindows() {
    const status = window.WoaDevice?.snapshot;
    const mounting = status?.mounted !== true;
    if (window.WoaDevice?.rootGranted && mounting && ['elsewhere','blocked','unknown'].includes(status?.windowsMountState)) {
      showDialog('Check Windows mount', status.windowsMountNotice || 'Refresh the device to check the mount again.', [
        {label:'Close'}, {label:'Refresh',primary:true,action:() => window.WoaDevice.refresh()}
      ]);
      return;
    }
    const action = mounting ? 'mount' : 'unmount';
    runDevice(action,{},mounting ? 'Mount Windows' : 'Unmount Windows');
  }
  async function openQuickBoot(confirm = true, fromTile = false) {
    if (deviceBusy) { toast('Connecting to device…'); return; }
    if (fromTile) navigate('boot');
    const host = window.WoaDevice;
    if (host?.hosted && (!host.snapshot || (fromTile && host.snapshot.quickBootReady === false))) {
      showDialog('Quickboot to Windows?', 'Connecting to device…', [{label:'Cancel'}]);
      setDialogIcon('windows');
      shade.setAttribute('aria-busy', 'true');
      const generation = dialogGeneration;
      if (host.snapshot) await host.refresh();
      else await host.ready();
      if (generation !== dialogGeneration) return;
    }
    boot('Windows 11', 'Quick', confirm);
  }
  async function openMount() {
    if (deviceBusy) { toast('Connecting to device…'); return; }
    navigate('storage');
    const host = window.WoaDevice;
    const generation = dialogGeneration;
    if (host?.snapshot) await host.refresh();
    else await host?.ready();
    if (currentPage === 'storage' && generation === dialogGeneration) mountWindows();
  }
  window.addEventListener('woa:request-windows', () => openQuickBoot());
  window.addEventListener('woa:tile-windows', () => openQuickBoot(true,true));
  window.addEventListener('woa:request-mount', () => openMount());
  bootLauncher.addEventListener('click', event => {
    const now = performance.now();
    if (event.detail > 0 && now - lastBootTap <= bootDoubleTapMs) {
      lastBootTap = -Infinity;
      openQuickBoot(state.confirmQuickboot);
      return;
    }
    navigate('boot');
    if (event.detail > 0) lastBootTap = now;
  });
  window.WOAHostUI = {
    settings, showDialog, closeModal, toast, success, record, runDevice, handleBack, startStartup, attachDropdown, createDropdown, closeDropdown,
    activity: () => activity.slice(),
    applyLocal: values => {
      const preferences = cleanSettings(values);
      if (preferences.language !== undefined) hasLanguagePreference = true;
      state = {...state,...preferences};
      render();
    }
  };
  render(); restorePage();
  // The APK starts this when the first WebView frame is ready.
  if (!window.WoaDevice?.hosted) startStartup();
})();
