/* APK-only controls. device-access.js is the sole native request/response broker. */
(() => {
  'use strict';
  const host = window.WoaDevice, ui = window.WOAHostUI;
  if (!host?.hosted || !ui) return;
  document.documentElement.dataset.native = '1';
  let pickerBusy = false, pendingSettings = null, savingSettings = false;
  const savedSettings = {};
  const error = message => ui.showDialog('Naboot', message || 'Operation failed.');
  const icon = name => '<svg class="svg-icon fluent-system-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><use href="#fluent-' + name + '-regular"></use></svg>';
  function row(label, detail, symbol, action, id) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'action-row'; button.id = id;
    button.innerHTML = '<span class="row-icon fluent-icon-surface">' + icon(symbol) + '</span><span class="row-copy"><strong></strong><small></small></span>' + icon('chevron');
    button.querySelector('strong').textContent = label; button.querySelector('small').textContent = detail;
    button.addEventListener('click', action); return button;
  }
  const section = document.createElement('section'); section.className = 'boot-section native-boot-files';
  const heading = document.createElement('h2'); heading.className = 'section-heading'; heading.textContent = 'Boot images';
  const group = document.createElement('div'); group.className = 'group';
  group.append(
    row('Primary boot image', 'Choose a file or an included image', 'windows', () => chooseImage('Primary'), 'native-primary-image'),
    row('Backup boot image', 'Choose a separate fallback image', 'windows', () => chooseImage('Backup'), 'native-backup-image'),
    row('Last boot attempt', '', 'recovery', () => showBootAttempt(), 'native-boot-attempt'),
    row('Refresh', 'Refresh device status and Quickboot paths', 'recovery', async () => {
      const result = await host.refresh();
      ui.toast(result?.rootGranted ? result.toolsReady === false ? result.toolsMessage || 'Device tools are not ready.' : 'Root access granted' : result?.rootMessage || 'Grant access in your root manager, then restart Naboot.');
    }, 'native-refresh')
  );
  function showBootloader() {
    const status = host.snapshot?.bootloader;
    const message = status ? status.summary + (status.diagnostics ? '\n\n' + status.diagnostics : '') : (host.snapshot?.toolsMessage || host.snapshot?.rootMessage || 'Refresh device status to check the bootloader.');
    ui.showDialog('Bootloader', message, [{label:'Close'}, {label:'Refresh',primary:true,action:async () => { await host.refresh(); showBootloader(); }}]);
  }
  function showBootAttempt() {
    const data = host.snapshot;
    const attempt = data?.bootAttempt;
    const timing = data?.quickBootTiming;
    const lines = [attempt ? attempt.summary : 'No saved boot attempt is available.'];
    if (attempt?.diagnostics) lines.push(attempt.diagnostics);
    if (timing) {
      const elapsed = new Intl.NumberFormat(undefined,{maximumFractionDigits:2});
      const seconds = value => elapsed.format(value / 1000) + ' s';
      const phases = [
        ['queuedMs','Wait before target check'],
        ['preflightMs','Target check'],
        ['uefiMs','UEFI preparation after confirmation'],
        ['windowsBackupMs','Windows return backup'],
        ['unmountMs','Unmount Windows'],
        ['androidBackupMs','Android recovery backup'],
        ['writeAndVerifyMs','Flash and readback']
      ];
      const values = phases.filter(([key]) => Number.isFinite(timing[key]))
        .map(([key,label]) => label + ' · ' + seconds(timing[key]));
      if (Number.isFinite(timing.preparedAheadMs)) values.unshift('Background UEFI preparation · ' + seconds(timing.preparedAheadMs));
      if (Number.isFinite(timing.elapsedMs)) {
        values.push((timing.outcome === 'reboot_requested' ? 'Time to reboot request' : 'Time before the attempt ended') + ' · ' + seconds(timing.elapsedMs));
      }
      if (values.length) lines.push('Quickboot timings\n' + values.join('\n'));
    }
    ui.showDialog('Last boot attempt', lines.join('\n\n'), [{label:'Close'}, {label:'Refresh',primary:true,action:async () => { await host.refresh(); showBootAttempt(); }}]);
  }
  const bootPage = document.getElementById('page-boot');
  const bootloader = row('Bootloader', 'Checking status…', 'windows', showBootloader, 'native-bootloader');
  const bootloaderStatus = bootloader.querySelector('small');
  bootloaderStatus.setAttribute('aria-live', 'polite');
  const bootloaderGroup = document.createElement('div');
  bootloaderGroup.className = 'group bootloader-group';
  bootloaderGroup.append(bootloader);
  bootPage.querySelector('.page-heading').after(bootloaderGroup);
  section.append(heading, group); bootPage.querySelector('.boot-sections').append(section);
  const advanced=document.createElement('section'); advanced.className='settings-section';
  advanced.innerHTML='<h2 class="section-heading">Advanced mounting</h2><div class="group"><div class="setting-row"><label class="setting-copy" for="native-selinux"><strong id="native-selinux-label">SELinux on mount</strong><small id="native-selinux-desc">Set SELinux to 0 when mounting Windows</small></label><button type="button" class="toggle" id="native-selinux" data-toggle="selinuxOnMount" role="switch" aria-checked="false" aria-labelledby="native-selinux-label" aria-describedby="native-selinux-desc"><span class="switch-thumb" aria-hidden="true">'+icon('check')+'</span></button></div></div>';
  document.querySelector('.preferences-sections').append(advanced);
  document.querySelector('.starton-setting-row').hidden = true;
  for (const key of ['rotationLock','confirmFlash','disableUpdates']) document.querySelector('[data-toggle="' + key + '"]')?.closest('.setting-row').setAttribute('hidden','');
  function canPickImage() {
    return !pickerBusy && host.snapshot?.operationBusy !== true && host.snapshot?.deviceSupported === true;
  }
  function chooseImage(mode = 'Primary') {
    if (!canPickImage()) return;
    mode = mode === 'Backup' ? 'Backup' : 'Primary';
    const choices = [{label:'Cancel'}, {label:'From file',action:() => pickImage(mode)}];
    if (mode === 'Primary' && host.rootGranted) choices.push({label:'Device UEFI',action:() => useDeviceImage()});
    if (host.snapshot?.essentials?.available === true) choices.push({label:'Bundled image',primary:true,action:() => chooseBundledVariant(mode)});
    ui.showDialog(mode + ' boot image', mode === 'Primary' ? 'Use the existing /sdcard/UEFI/uefi.img, or choose an image to import. Selecting an image does not boot.' : 'Choose where to import this image from.', choices);
  }
  async function useDeviceImage() {
    if (!canPickImage() || !host.rootGranted) return;
    pickerBusy = true; paint();
    try {
      const result = await host.request('use_device_uefi', {confirmed:true});
      if (result.ok !== true) throw new Error(result.message || 'The device UEFI image could not be selected.');
      ui.record('Boot image selected', 'Device UEFI');
      ui.success('Device UEFI selected. Select a boot action when you are ready.');
      await host.refresh();
    } catch (failure) { error(failure.message); }
    finally { pickerBusy = false; paint(); }
  }
  function chooseBundledVariant(mode) {
    if (!canPickImage() || host.snapshot?.essentials?.available !== true) return;
    ui.showDialog('Choose UEFI variant', 'Published nabu UEFI v4 fixed · 2501.27. Legacy release; use the image already working with your Windows installation. Importing prepares the image for a later boot action.', [
      {label:'Cancel'},
      {label:'No Secure Boot',action:() => importBundled('nosb',mode)},
      {label:'Standard UEFI',primary:true,action:() => importBundled('standard',mode)}
    ]);
  }
  async function importBundled(variant,mode) {
    if (!canPickImage() || host.snapshot?.essentials?.available !== true) return;
    pickerBusy=true; paint();
    try {
      const result=await host.request('use_bundled_uefi',{variant,mode,confirmed:true});
      if (result.ok!==true) throw new Error(result.message || 'Bundled image import failed.');
      ui.record('Boot image imported',mode+' · '+result.name+' · SHA-256: '+result.sha256);
      ui.success('Image imported. Select a boot action when you are ready.');
      await host.refresh();
    } catch(failure) { error(failure.message); }
    finally { pickerBusy=false; paint(); }
  }
  async function pickImage(mode = 'Primary') {
    if (!canPickImage()) return;
    pickerBusy = true; paint();
    try {
      const result = await host.request('pick_uefi', { mode: mode === 'Backup' ? 'Backup' : 'Primary' });
      if (result.ok !== true) { if (result.code !== 'CANCELLED') error(result.message); return; }
      ui.record('Boot image imported', mode + ' · SHA-256: ' + result.sha256);
      ui.success('Image imported. Select a boot action when you are ready.');
      await host.refresh();
    } catch (failure) { error(failure.message); }
    finally { pickerBusy = false; paint(); }
  }
  ui.pickImage = chooseImage;

  // These selective deployments are already included in Essentials. Keep their
  // original action buttons and native handlers in one chooser instead of
  // repeating them in the main Toolbox list.
  const essentialsButton = document.querySelector('#page-tools [data-tool="Essentials"]');
  const essentialsChoices = [
    '[data-tool="Framework Installers"]', '[data-tool="ARM Software"]',
    '[data-toggle-tool="usb"]', '[data-toggle-tool="rotation"]', '[data-tool="Tablet Mode Toggle"]'
  ].map(selector => document.querySelector('#page-tools ' + selector));
  essentialsChoices.forEach(button => button?.remove());
  const deployAllButton = essentialsButton.cloneNode(true);
  deployAllButton.id = 'native-essentials-all';
  deployAllButton.querySelector('strong').textContent = 'Deploy all essentials';
  deployAllButton.querySelector('[data-essentials-status]')?.removeAttribute('data-essentials-status');
  function chooseEssentials() {
    if (!host.rootGranted || !host.snapshot?.actions?.includes('tool_essentials')) {
      ui.runDevice('tool_essentials', {}, 'Essentials');
      return;
    }
    if (pickerBusy || host.snapshot?.operationBusy) { ui.toast('Finish the current device operation first.'); return; }
    ui.showDialog('Essentials', 'Deploy the complete set or choose an individual Windows tool.', [{label:'Cancel'}], false, 'toolbox');
    const list = document.createElement('div'); list.className = 'group'; list.dataset.essentialsChoices = '';
    // Keep the menu inside the available dialog height on tablets in landscape.
    Object.assign(list.style, {maxHeight:'min(50vh, 420px)',overflowY:'auto',marginTop:'16px'});
    list.append(deployAllButton, ...essentialsChoices.filter(Boolean));
    document.querySelector('.dialog-extras').append(list);
  }
  document.addEventListener('click', event => {
    if (event.target.closest('#page-tools [data-tool="Essentials"]') !== essentialsButton || essentialsButton.disabled) return;
    event.preventDefault(); event.stopImmediatePropagation(); chooseEssentials();
  }, true);
  function paint() {
    const data = host.snapshot;
    const bootState = data?.bootloader?.state;
    bootloader.dataset.bootloaderState = bootState || 'unknown';
    const labels = { unlocked: 'Unlocked', locked: 'Locked', conflict: 'Conflicting readings', unknown: 'Not verified' };
    bootloaderStatus.textContent = labels[bootState] || (host.checking ? 'Checking status…' : 'Not verified');
    for (const [id, ready] of [['native-primary-image', data?.uefiReady], ['native-backup-image', data?.backupUefiReady]]) {
      const button = document.getElementById(id); button.disabled = !canPickImage();
      button.querySelector('small').textContent = ready ? 'Image imported. Tap to replace.' : 'Choose a file or an included image';
    }
    const primary = data?.primaryImage;
    if (primary) {
      const detail = document.querySelector('#native-primary-image small');
      detail.textContent = primary.ready ? (primary.name ? primary.name + ' · ' : '') + primary.path : primary.message;
      detail.style.overflowWrap = 'anywhere';
    }
    const attempt = document.querySelector('#native-boot-attempt');
    attempt.hidden = !data?.bootAttempt && !data?.quickBootTiming;
    attempt.querySelector('small').textContent = data?.bootAttempt?.summary || (data?.quickBootTiming ? 'View Quickboot phase timings' : '');
    const essentials=document.querySelector('[data-essentials-status]');
    if(essentials && data?.essentials?.available===true) essentials.textContent='Bundled frameworks and Windows tools';
    const haptic = document.querySelector('[data-toggle="haptic"]');
    if (data) haptic.closest('.setting-row').hidden = !data.supportedSettings.includes('haptic');
    const badge = document.querySelector('.root-badge');
    if (badge && !host.rootGranted && !host.checking) badge.title = data?.rootMessage || 'Grant root access in your root manager, then refresh.';
  }
  async function syncSettings() {
    pendingSettings = ui.settings();
    if (savingSettings) return;
    savingSettings = true;
    try {
      while (pendingSettings) {
        const changes = {};
        for (const [key,value] of Object.entries(pendingSettings)) {
          if (savedSettings[key] !== value) changes[key] = value;
        }
        pendingSettings = null;
        if (!Object.keys(changes).length) continue;
        try {
          const result = await host.request('configure', changes);
          if (!result.ok) throw new Error(result.message || 'Preference could not be saved.');
          Object.assign(savedSettings, changes);
        } catch (failure) {
          for (const key of Object.keys(changes)) delete savedSettings[key];
          if (!pendingSettings) ui.toast(failure.message);
        }
      }
    } finally {
      savingSettings = false;
    }
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button?.matches('[data-theme-choice],[data-toggle="haptic"],[data-toggle="confirmQuickboot"]')) syncSettings();
  });
  document.getElementById('app-language').addEventListener('change', syncSettings);
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-export-activity]');
    if (!button || button.disabled) return;
    event.preventDefault(); event.stopImmediatePropagation();
    const payload = {app:'Naboot',version:2,exportedAt:new Date().toISOString(),activity:ui.activity()};
    host.request('export_json',{name:'woa-helper-activity.json',text:JSON.stringify(payload,null,2)}).then(result => {
      if (result.ok) ui.success('Activity downloaded.'); else if (result.code !== 'CANCELLED') error(result.message);
    }).catch(failure => error(failure.message));
  }, true);
  const open = url => host.request('open_url', {url:String(url)}).then(result => { if (!result.ok) error(result.message); }).catch(failure => error(failure.message));
  window.open = url => { open(url); return null; };
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (link && link.protocol === 'https:' && link.origin !== location.origin) { event.preventDefault(); event.stopImmediatePropagation(); open(link.href); }
  }, true);
  window.addEventListener('woa:devicechange', paint);
  paint(); syncSettings();
})();
