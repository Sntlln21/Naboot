(() => {
  'use strict';
  const host = window.WoaDevice;
  const dialogs = window.WOAHostUI;
  const page = document.querySelector('#page-storage');
  if (!host?.hosted || !dialogs || !page) return;

  const symbols = {
    folder:'folder', file:'docs', picture:'image', drive:'storage', home:'home',
    download:'download', back:'arrow-left', up:'arrow-up', refresh:'refresh',
    desktop:'desktop', disc:'disc', chevron:'chevron', sort:'sort',
    search:'search', grid:'grid', list:'list', star:'star', more:'more', transfer:'copy'
  };
  function node(tag, content, className) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content != null) element.textContent = content;
    return element;
  }
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    svg.classList.add('fluent-system-icon');
    const use = document.createElementNS(ns,'use');
    use.setAttribute('href','#fluent-' + symbols[name] + '-regular');
    svg.append(use);
    return svg;
  }
  function button(name, action, symbol, className = 'wx-button') {
    const control = node('button', null, className);
    control.type = 'button';
    if (symbol) control.append(icon(symbol));
    if (!symbol || className !== 'wx-icon') control.append(node('span',name));
    else { control.setAttribute('aria-label',name); control.title = name; }
    if (action) control.addEventListener('click', action);
    return control;
  }

  const state = {path:'', search:'', offset:0, view:'list', order:'name'};
  const visited = [], forwardHistory = [];
  const pinsKey = 'woaWindowsExplorerPinsV1';
  let pins = [];
  try {
    const saved = JSON.parse(localStorage.getItem(pinsKey) || '[]');
    if (Array.isArray(saved)) pins = saved.filter(item => typeof item === 'string' && item.length > 0 && item.length <= 2048).slice(0,12);
  } catch {}
  let generation = 0, entries = [];
  let shortcutsGeneration = 0;
  let lastVolumeState, lastMount = '';
  let pageInitialized = false;

  const section = node('section', null, 'wx');
  section.id = 'windows-file-explorer';
  const heading = node('h2','File Explorer','wx-title');
  heading.id = 'windows-explorer-title';
  section.setAttribute('aria-labelledby', heading.id);
  const header = node('div',null,'wx-heading');
  const access = node('span',null,'wx-volume-state');
  header.append(heading, access);
  const frame = node('div',null,'wx-frame');
  const sidebar = node('aside',null,'wx-sidebar');
  sidebar.setAttribute('aria-label','Folder shortcuts');
  const main = node('div',null,'wx-main');
  section.append(header,frame);
  page.querySelector('#windows-partition-details').after(section);

  const pinned = node('div',null,'wx-pins');
  const pinnedHeading = node('h3','Pinned folders','wx-label');
  const shortcuts = node('div',null,'wx-shortcuts');
  const home = button('Home', () => navigate(''), 'home','wx-shortcut');
  shortcuts.append(home);
  const quickAccess = new Map();
  for (const [folder,symbol] of [['Desktop','desktop'],['Documents','file'],['Downloads','download'],['Pictures','picture']]) {
    const shortcut = button(folder, () => openShortcut(folder), symbol, 'wx-shortcut');
    quickAccess.set(folder,shortcut);
    shortcuts.append(shortcut);
  }
  sidebar.append(node('h3','Quick access','wx-label'),shortcuts,pinnedHeading,pinned);

  const toolbar = node('div',null,'wx-toolbar');
  const controls = node('div',null,'wx-controls');
  const sorts = [
    {value:'name',label:'Name'},
    {value:'reverse',label:'Name (Z–A)'},
    {value:'size',label:'Size'},
    {value:'modified',label:'Date modified'},
    {value:'type',label:'Type'}
  ];
  const order = node('button',null,'language-trigger wx-sort-trigger');
  order.type = 'button';
  order.setAttribute('aria-label','Sort files');
  const sortLabel = node('span',sorts[0].label);
  const sortChevron = icon('chevron');
  sortChevron.classList.add('language-chevron');
  order.append(sortLabel,sortChevron);
  dialogs.attachDropdown(order,{
    id:'wx-sort-options',label:'Sort files',options:() => sorts,selected:() => state.order,
    choose:value => {
      state.order = value;
      sortLabel.textContent = sorts.find(option => option.value === value).label;
      renderEntries();
    }
  });
  const layout = node('div',null,'seg file-layout-seg');
  layout.setAttribute('role','group');
  layout.setAttribute('aria-label','File layout');
  const layoutIndicator = node('span',null,'seg-indicator');
  layoutIndicator.setAttribute('aria-hidden','true');
  const listView = button('List view',() => setView('list'),'list','wx-icon');
  const gridView = button('Grid view',() => setView('grid'),'grid','wx-icon');
  layout.append(layoutIndicator,listView,gridView);
  const refresh = button('Refresh files', () => { if (host.snapshot?.mounted) reload(); else host.refresh(); },'refresh','wx-icon');
  const newFolder = button('New folder', () => showNameDialog(),'folder','wx-icon');
  const transfer = button('Transfer files', () => window.WOADualBoot?.openTransfer(), 'transfer','wx-icon');
  const fileActions = node('div',null,'wx-file-actions');
  fileActions.append(refresh,newFolder,transfer);
  controls.append(order,layout,fileActions);

  const nav = node('div',null,'wx-nav');
  const back = button('Back',() => goHistory(visited,forwardHistory),'back','wx-icon');
  back.classList.add('wx-back');
  const forward = button('Forward',() => goHistory(forwardHistory,visited),'back','wx-icon');
  forward.classList.add('wx-forward');
  const up = button('Up one folder',() => navigate(parentPath(state.path)),'up','wx-icon');
  const arrows = node('div',null,'wx-arrows');
  arrows.append(back,forward,up);
  const displayPath = node('input',null,'wx-path');
  displayPath.type = 'text';
  displayPath.inputMode = 'text';
  displayPath.enterKeyHint = 'go';
  displayPath.autocomplete = 'off';
  displayPath.autocapitalize = 'off';
  displayPath.spellcheck = false;
  displayPath.maxLength = 2051;
  displayPath.dir = 'ltr';
  displayPath.setAttribute('aria-label','Windows folder path');
  const address = node('form',null,'wx-address');
  const go = button('Go to folder', () => address.requestSubmit(),'back','wx-icon');
  go.classList.add('wx-go');
  go.setAttribute('aria-label','Go to folder');
  go.title = 'Go to folder';
  go.hidden = true;
  address.append(icon('drive'),displayPath,go);
  displayPath.addEventListener('input', () => {
    go.hidden = displayPath.value === windowsPath(state.path);
    displayPath.removeAttribute('aria-invalid');
  });
  displayPath.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.isComposing) {
      event.stopPropagation();
      renderPath();
      displayPath.blur();
    } else if (event.key === 'Enter' && event.isComposing) event.preventDefault();
  });
  address.addEventListener('submit',event => {
    event.preventDefault();
    openTypedPath();
  });
  const form = node('form',null,'wx-search');
  form.setAttribute('role','search');
  const search = node('input');
  search.type = 'search';
  search.placeholder = 'Search';
  search.setAttribute('aria-label','Search Windows files');
  search.maxLength = 120;
  const searchSubmit = button('Search files',() => form.requestSubmit(),'search','wx-icon');
  form.append(searchSubmit,search);
  form.addEventListener('submit', event => {
    event.preventDefault();
    state.search = search.value.trim();
    state.offset = 0;
    reload();
  });
  nav.append(arrows,address,form);
  toolbar.append(controls,nav);
  frame.append(toolbar,sidebar,main);
  const body = node('div',null,'wx-body');
  body.tabIndex = 0;
  body.setAttribute('role','region');
  body.setAttribute('aria-label','Windows files');
  const unmounted = node('div',null,'wx-unmounted');
  const placeholders = node('div',null,'wx-placeholder-grid');
  placeholders.setAttribute('aria-hidden','true');
  const sampleFolders = window.WOAPreview ? ['PerfLogs','Program Files','Program Files (Arm)','ProgramData','Users','Windows'] : Array(6).fill('');
  for (const name of sampleFolders) {
    const item = node('div',null,'wx-placeholder');
    item.append(icon('folder'),node('span',name));
    placeholders.append(item);
  }
  const mountOverlay = node('div',null,'wx-mount-action');
  const mountTitle = node('h3','Windows storage is unmounted');
  const mountCopy = node('p');
  const mount = button('Mount Windows', () => page.querySelector('button[data-mount]')?.click(), 'drive','wx-mount-button');
  mountOverlay.append(icon('drive'),mountTitle,mountCopy,mount);
  unmounted.append(placeholders,mountOverlay);
  const message = node('p',null,'wx-message');
  message.setAttribute('role','status');
  const results = node('div',null,'wx-results');
  const attachFileActions = dialogs.createDropdown({id:'wx-file-actions',label:'File actions',commands:true});
  const columns = node('div',null,'wx-columns');
  columns.append(node('span','Name'),node('span','Size'),node('span','Date modified'),node('span'));
  body.append(unmounted,columns,message,results);
  const footer = node('div',null,'wx-footer');
  const count = node('span');
  const previous = button('Previous page', () => { state.offset = Math.max(0,state.offset - 200); reload(); });
  const next = button('Next page', () => { state.offset = nextOffset; reload(); });
  footer.append(count,previous,next);
  main.append(body,footer);
  let nextOffset = 0;

  const collator = new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
  const byteFormatter = new Intl.NumberFormat(undefined,{maximumFractionDigits:1});
  const when = new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'});
  const dayFormat = new Intl.DateTimeFormat(undefined,{dateStyle:'medium'});
  const relativeDate = new Intl.RelativeTimeFormat(undefined,{numeric:'auto'});
  function size(value) {
    if (!Number.isFinite(value) || value < 0) return 'Unknown';
    const level = value < 1024 ? 0 : Math.min(4,Math.floor(Math.log(value) / Math.log(1024)));
    return byteFormatter.format(value / 1024 ** level) + ' ' + ['B','KiB','MiB','GiB','TiB'][level];
  }
  function modifiedDate(value) {
    if (!Number.isFinite(value) || value < 0) return '—';
    const date = new Date(value * 1000);
    if (!Number.isFinite(date.getTime())) return '—';
    const days = Math.round((new Date(date).setHours(0,0,0,0) - new Date().setHours(0,0,0,0)) / 86400000);
    if (Math.abs(days) <= 1) return relativeDate.format(days,'day');
    return dayFormat.format(date);
  }
  function basename(path) { return path.slice(path.lastIndexOf('/') + 1); }
  function windowsPath(path) { return 'C:\\' + path.replaceAll('/', '\\'); }
  function parentPath(path) { return path.includes('/') ? path.slice(0,path.lastIndexOf('/')) : ''; }
  function type(entry) { return entry.directory ? 'Folder' : (basename(entry.path).match(/\.([a-zA-Z0-9]{1,12})$/)?.[1]?.toUpperCase() || 'File'); }
  function fileIcon(entry) { return entry.directory ? 'folder' : ['JPG','JPEG','PNG','GIF','WEBP'].includes(type(entry)) ? 'picture' : type(entry) === 'IMG' ? 'disc' : 'file'; }

  async function request(action,args) {
    const result = await host.request('suite_' + action,args);
    if (result?.ok !== true) throw new Error(result?.message || 'Windows files could not be read.');
    return result;
  }

  function setView(view) {
    state.view = view;
    layout.dataset.active = view;
    listView.setAttribute('aria-pressed',String(view === 'list'));
    gridView.setAttribute('aria-pressed',String(view === 'grid'));
    results.dataset.view = view;
    columns.hidden = view !== 'list' || !host.snapshot?.mounted;
    renderEntries();
  }

  function goHistory(from,to) {
    if (!from.length) return;
    to.push(state.path);
    navigate(from.pop(),false);
  }

  function navigate(path, addHistory = true, listing) {
    if (addHistory && path !== state.path) {
      visited.push(state.path);
      forwardHistory.length = 0;
    }
    shortcutsGeneration++;
    state.path = path;
    state.search = '';
    state.offset = 0;
    search.value = '';
    renderPath();
    reload(listing);
  }

  function renderPath() {
    displayPath.value = windowsPath(state.path);
    displayPath.removeAttribute('aria-invalid');
    go.hidden = true;
    back.disabled = !visited.length;
    forward.disabled = !forwardHistory.length;
    up.disabled = !state.path;
    home.setAttribute('aria-pressed',String(!state.path));
    const parts = state.path.toLowerCase().split('/');
    for (const [folder,shortcut] of quickAccess) {
      shortcut.setAttribute('aria-pressed',String(parts.length === 3 && parts[0] === 'users' && parts[2] === folder.toLowerCase()));
    }
  }

  async function openTypedPath() {
    if (displayPath.disabled || address.getAttribute('aria-busy') === 'true') return;
    const draft = displayPath.value;
    let value = draft.trim().replaceAll('\\','/');
    if (/^c:/i.test(value)) value = value.slice(2);
    const path = value.replace(/^\/+|\/+$/g,'');
    const invalid = /[<>:"|?*]/.test(path) || value.length > 2048 ||
      (path && path.split('/').some(part => !part || part.length > 240 || /[. ]$/.test(part))) ||
      /^[/]{2}/.test(value);
    const fail = message => {
      displayPath.setAttribute('aria-invalid','true');
      dialogs.toast(message);
    };
    if (invalid) {
      fail('Enter a folder path on the Windows C drive.');
      return;
    }
    if (path === state.path) { navigate(path); displayPath.blur(); return; }
    const current = generation;
    address.setAttribute('aria-busy','true');
    try {
      const listing = await request('files',{side:'windows',path,metadata:true});
      if (generation !== current || displayPath.value !== draft || !page.classList.contains('current')) return;
      navigate(path,true,listing);
      displayPath.blur();
    } catch (error) {
      if (generation === current && displayPath.value === draft) fail(error.message || 'This folder could not be opened.');
    } finally {
      address.removeAttribute('aria-busy');
    }
  }

  async function openShortcut(folder) {
    const current = ++shortcutsGeneration;
    if (!host.snapshot?.mounted) { open(); return; }
    const profile = state.path.match(/^Users\/[^/]+/i)?.[0];
    try {
      if (profile && !/^(all users|default|default user|public)$/i.test(basename(profile))) {
        navigate(profile + '/' + folder);
        return;
      }
      const users = await request('files',{side:'windows',path:'Users'});
      if (current !== shortcutsGeneration) return;
      const profiles = users.entries.filter(entry => entry.directory && !/^(all users|default|default user|public)$/i.test(entry.name));
      if (profiles.length === 1) { navigate(profiles[0].path + '/' + folder); return; }
      if (!profiles.length) { navigate('Users'); return; }
      dialogs.showDialog(folder,'Choose a Windows user folder.',[{label:'Cancel'}]);
      const options = node('div',null,'wx-profile-options');
      for (const candidate of profiles) {
        options.append(button(candidate.name, () => { dialogs.closeModal(); navigate(candidate.path + '/' + folder); }, 'folder'));
      }
      document.querySelector('.dialog-extras').append(options);
    } catch { if (current === shortcutsGeneration) navigate('Users'); }
  }

  function renderPins() {
    pinned.replaceChildren();
    pinnedHeading.hidden = pinned.hidden = !pins.length;
    for (const path of pins) {
      const row = node('div',null,'wx-pin');
      row.append(button(basename(path),() => navigate(path),'folder','wx-shortcut'),
        button('Unpin ' + basename(path),() => togglePin(path),'star','wx-icon'));
      pinned.append(row);
    }
  }
  function togglePin(path) {
    pins = pins.includes(path) ? pins.filter(item => item !== path) : [path,...pins].slice(0,12);
    try { localStorage.setItem(pinsKey,JSON.stringify(pins)); } catch {}
    renderPins();
    dialogs.success(pins.includes(path) ? 'Folder pinned' : 'Folder unpinned');
  }

  function renderEntries() {
    const sorted = [...entries].sort((a,b) => {
      const folders = Number(b.directory) - Number(a.directory);
      const types = state.order === 'type' ? collator.compare(type(a),type(b)) : 0;
      const field = state.order === 'size' ? 'bytes' : state.order === 'modified' ? 'modified' : null;
      const values = field ? (b[field] ?? -1) - (a[field] ?? -1) : 0;
      const names = collator.compare(basename(a.path),basename(b.path)) * (state.order === 'reverse' ? -1 : 1);
      return folders || values || types || names;
    });
    const cards = sorted.map(entry => {
      const card = node('article',null,'wx-card');
      const item = node('button',null,'wx-item');
      item.type = 'button';
      const badge = node('span',null,'wx-item-icon');
      badge.dataset.kind = entry.directory ? 'folder' : 'file';
      badge.append(icon(fileIcon(entry)));
      const copy = node('span',null,'wx-item-copy');
      const name = basename(entry.path);
      const filename = node('strong',name);
      filename.translate = false;
      const bytes = entry.directory || !Number.isFinite(entry.bytes) ? '—' : size(entry.bytes);
      const modified = modifiedDate(entry.modified);
      copy.append(filename);
      if (state.search) {
        const location = node('small',windowsPath(parentPath(entry.path)),'wx-location');
        location.dir = 'ltr';
        copy.append(location);
      }
      const metadata = [bytes,modified].filter(value => value !== '—').join(' · ');
      if (metadata) copy.append(node('small',metadata,'wx-item-meta'));
      item.setAttribute('aria-label',name + ' ' + type(entry));
      item.append(badge,copy);
      item.addEventListener('click', () => entry.directory ? navigate(entry.path) : openItem(entry));
      const more = button('Options for ' + name, null, 'more', 'wx-icon');
      attachFileActions(more,() => [
        ...itemActions(entry),
        {label:'Properties', action:() => openItem(entry,false)}
      ]);
      card.append(item,node('span',bytes,'wx-file-size'),node('span',modified,'wx-file-date'),more);
      return card;
    });
    if (results.querySelector('[aria-expanded=true]')) dialogs.closeDropdown();
    results.replaceChildren(...cards);
    count.textContent = entries.length === 1 ? '1 item' : entries.length + ' items';
  }

  function definition(container, pairs) {
    const list = node('dl',null,'wx-props');
    for (const [label,value] of pairs) list.append(node('dt',label),node('dd',value));
    container.append(list);
  }

  function itemActions(entry) {
    const path = entry.path;
    const actions = [];
    if (entry.directory) {
      actions.push({label:pins.includes(path) ? 'Unpin folder' : 'Pin folder', action:() => togglePin(path)});
    } else {
      actions.push({label:'Copy to Android', action:() => window.WOADualBoot?.copyWindowsFile(entry)});
    }
    if (!state.search && !host.snapshot?.windowsMountReadOnly) actions.push({label:'Rename',action:() => showNameDialog(entry)});
    return actions;
  }

  async function openItem(entry, withActions = true) {
    const path = entry.path;
    const actions = withActions ? [{label:'Close'}, ...itemActions(entry)] : [{label:'Close'}];
    dialogs.showDialog(basename(path),windowsPath(path),actions);
    const properties = node('div',null,'wx-item-properties');
    const status = node('p','Reading item properties…');
    status.setAttribute('role','status');
    properties.append(status);
    document.querySelector('.dialog-extras').append(properties);
    const active = () => properties.isConnected && !properties.closest('#modal-shade').inert;
    try {
      const info = await request('file_info',{path,directory:entry.directory});
      if (!active()) return;
      let modified = '—';
      if (Number.isFinite(info.modified) && info.modified >= 0) {
        const date = new Date(info.modified * 1000);
        if (Number.isFinite(date.getTime())) modified = when.format(date);
      }
      properties.replaceChildren();
      definition(properties,[['Type',type(entry)],['Size',entry.directory ? '—' : size(info.bytes)],['Modified',modified]]);
    } catch (error) {
      if (active()) status.textContent = error.message;
    }
  }

  function statusLabel() {
    const response = host.snapshot;
    if (!host.rootGranted) return host.checking ? 'Checking device…' : 'Root access required';
    if (response?.mounted) return response.windowsMountReadOnly ? 'Read-only' : 'Mounted';
    return {elsewhere:'Mounted elsewhere',blocked:'Mount folder in use',unknown:'Mount status unknown'}[response?.windowsMountState] || 'Not mounted';
  }

  function renderVolume() { access.textContent = statusLabel(); }

  async function reload(listing) {
    const current = ++generation;
    body.scrollTop = 0;
    entries = [];
    renderEntries();
    if (document.activeElement !== displayPath || displayPath.disabled) renderPath();
    renderVolume();
    previous.hidden = next.hidden = true;
    const mounted = host.rootGranted && host.snapshot?.mounted === true;
    newFolder.disabled = !mounted || host.snapshot?.windowsMountReadOnly === true;
    displayPath.disabled = !mounted;
    if (!mounted) renderPath();
    search.disabled = !mounted;
    searchSubmit.disabled = !mounted;
    unmounted.hidden = mounted;
    columns.hidden = !mounted || state.view !== 'list';
    message.hidden = !mounted;
    if (!mounted) {
      const issue = ['elsewhere','blocked','unknown'].includes(host.snapshot?.windowsMountState);
      mountTitle.textContent = issue || !host.rootGranted ? statusLabel() : 'Windows storage is unmounted';
      mountCopy.textContent = host.snapshot?.windowsMountNotice || (window.WOAPreview
        ? 'Mount the sample NTFS partition to browse read-only demo files.'
        : host.rootGranted ? 'Mount the Windows partition to browse its files.' : 'Refresh device status to check root access.');
      mount.lastElementChild.textContent = issue ? 'Check Windows mount' : window.WOAPreview ? 'Mount sample storage' : 'Mount Windows';
      mount.disabled = !host.rootGranted;
      return;
    }
    message.textContent = state.search ? 'Searching Windows files…' : 'Loading Windows files…';
    try {
      const data = listing || await request('files',{side:'windows',path:state.path,search:state.search,offset:state.offset,metadata:true});
      if (current !== generation) return;
      entries = data.entries || [];
      renderEntries();
      previous.hidden = state.offset === 0;
      next.hidden = !data.limited;
      nextOffset = data.nextOffset || 0;
      message.hidden = entries.length > 0 && !data.truncated;
      message.textContent = data.truncated ? 'Try a more specific folder or search.' : state.search ? 'No matching files.' : 'This folder is empty.';
    } catch (error) {
      if (current === generation) message.textContent = error.message;
    }
  }

  function showNameDialog(entry) {
    const input = node('input');
    input.setAttribute('aria-label',entry ? 'New file or folder name' : 'Folder name');
    input.maxLength = 240;
    input.value = entry ? basename(entry.path) : '';
    const feedback = node('p');
    feedback.setAttribute('role','status');
    let saving = false;
    const save = async () => {
      if (saving) return;
      const name = input.value.trim();
      if (!name) { feedback.textContent = 'Enter a name.'; return; }
      saving = true;
      const confirm = document.querySelector('.dialog-buttons .primary');
      confirm.disabled = true;
      feedback.textContent = 'Saving…';
      try {
        await request(entry ? 'rename' : 'mkdir',{side:'windows',path:state.path,
          from:entry?.path,directory:entry?.directory,name,confirmed:true});
        if (input.isConnected && !input.closest('#modal-shade').inert) dialogs.closeModal();
        dialogs.success(entry ? 'Item renamed' : 'Folder created');
        reload();
      } catch (error) { if (input.isConnected) feedback.textContent = error.message; }
      finally { saving = false; confirm.disabled = false; }
    };
    dialogs.showDialog(entry ? 'Rename item' : 'New folder',windowsPath(state.path),
      [{label:'Cancel'},{label:entry ? 'Rename' : 'Create',primary:true,keepOpen:true,action:save}]);
    document.querySelector('.dialog-extras').append(input,feedback);
    input.addEventListener('keydown', event => { if (event.key === 'Enter') save(); });
  }

  function update() {
    const snapshot = host.snapshot;
    const mountKey = host.rootGranted && snapshot?.mounted ? snapshot.windowsMountLocation || snapshot.mountPath || 'Windows' : '';
    if (lastMount !== mountKey) {
      lastMount = mountKey;
      generation++;
      shortcutsGeneration++;
      visited.length = forwardHistory.length = 0;
      Object.assign(state,{path:'',search:'',offset:0});
      search.value = '';
    }
    if (!page.classList.contains('current')) return;
    const stamp = [host.rootGranted,snapshot?.mounted,snapshot?.windowsMountState,snapshot?.windowsMountLocation,snapshot?.windowsMountNotice,snapshot?.windowsMountReadOnly].join('|');
    if (!pageInitialized || stamp !== lastVolumeState) {
      pageInitialized = true;
      lastVolumeState = stamp;
      reload();
    } else renderVolume();
  }

  new MutationObserver(update).observe(page,{attributes:true,attributeFilter:['class']});
  window.addEventListener('woa:devicechange',update);
  renderPins();
  setView(state.view);
  update();
})();
