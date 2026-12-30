(() => {
  'use strict';
  if (!window.WOAPreview || !window.WOAHostUI) return;

  const ui = window.WOAHostUI;
  const model = window.WOAMultiBootModel;
  const recovery = window.WOABootRecovery;
  const $ = selector => document.querySelector(selector);
  const app = $('#woa-ui');
  app.dataset.multiboot = 'true';

  function el(tag, text, classes) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (classes) node.className = classes;
    return node;
  }
  function icon(name, {size = 24, variant = 'regular', paired = false} = {}) {
    const node = document.createElementNS('http://www.w3.org/2000/svg','svg');
    node.setAttribute('viewBox','0 0 ' + size + ' ' + size);
    node.setAttribute('width',String(size));
    node.setAttribute('height',String(size));
    node.setAttribute('fill','currentColor');
    node.setAttribute('aria-hidden','true');
    node.setAttribute('focusable','false');
    node.classList.add('mb-icon');
    if (model.catalog.some(entry => entry.icon === name)) node.dataset.os = name;
    if (paired) node.classList.add('mb-icon-pair');
    const sizeSuffix = size === 24 ? '' : '-' + size;
    for (const style of paired ? ['regular','filled'] : [variant]) {
      const use = document.createElementNS(node.namespaceURI,'use');
      use.setAttribute('href','#fluent-' + name + '-' + style + sizeSuffix);
      use.classList.add('icon-' + style);
      node.append(use);
    }
    return node;
  }
  function button(label, action, kind = '', glyph = '', iconOptions) {
    const node = el('button',null,'mb-button ' + kind);
    node.type = 'button';
    if (glyph) node.append(icon(glyph,iconOptions));
    if (label) node.append(el('span',label));
    if (action) node.addEventListener('click',action);
    return node;
  }
  function iconButton(label, glyph, action, iconOptions = {size:20}) {
    const node = button('',action,'mb-icon-button',glyph,iconOptions);
    node.setAttribute('aria-label',label);
    node.title = label;
    return node;
  }
  function badge(label, tone = '') {
    return el('span',label,'mb-badge ' + tone);
  }
  function section(title, hint) {
    const node = el('section',null,'mb-section');
    const heading = el('h2',title,'section-heading');
    node.append(heading);
    if (hint) node.append(el('p',hint,'mb-hint'));
    return node;
  }
  function tile(name, iconOptions) {
    const node = el('span',null,'mb-icon-tile');
    node.append(icon(name,iconOptions));
    if (node.firstChild.dataset.os) node.dataset.os = name;
    return node;
  }
  function details(rows) {
    const list = el('dl',null,'mb-details');
    for (const [label,value] of rows) {
      const line = el('div');
      line.append(el('dt',label),el('dd',value));
      list.append(line);
    }
    return list;
  }
  let dropdownId = 0;
  const dropdownTriggers = new Map();
  new MutationObserver(() => {
    for (const [trigger,id] of dropdownTriggers) {
      if (trigger.isConnected) continue;
      if (trigger.getAttribute('aria-expanded') === 'true') ui.closeDropdown();
      document.getElementById(id)?.remove();
      dropdownTriggers.delete(trigger);
    }
  }).observe(app,{childList:true,subtree:true});
  function dropdown(label, options, value, change) {
    const trigger = button(options.find(option => option.value === value)?.label || label, null, 'mb-dropdown');
    trigger.append(icon('chevron-down',{size:16}));
    trigger.setAttribute('aria-label',label + ': ' + trigger.textContent);
    const id = 'mb-dropdown-' + ++dropdownId;
    dropdownTriggers.set(trigger,id);
    ui.attachDropdown(trigger,{id,label,translate:false,options:() => options,
      selected:() => value,choose:change});
    return trigger;
  }
  const show = (title, message, choices, body) => {
    ui.showDialog(title,message,choices);
    if (body) $('.dialog-extras').append(body);
  };
  function downloadReport(name, report) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    const link = el('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url),1000);
    ui.success('Sample report exported');
  }
  function openPage(page) {
    if (location.hash !== '#' + page) location.hash = page;
    window.scrollTo(0,0);
  }
  function cardRow(title, subtitle, glyph, action, iconOptions) {
    const row = action ? button('',action,'mb-row') : el('div',null,'mb-row');
    const copy = el('span',null,'mb-row-copy');
    copy.append(el('strong',title));
    if (subtitle) copy.append(el('small',subtitle));
    row.append(tile(glyph,iconOptions),copy);
    if (action) {
      const arrow = icon('chevron',{size:16});
      arrow.classList.add('mb-row-arrow');
      row.append(arrow);
    }
    return row;
  }
  function fileRow(item, description, action) {
    const extension = /\.([^.]+)$/.exec(item.name)?.[1].toLowerCase();
    let glyph = 'file';
    if (item.directory) glyph = 'folder';
    else if (/^(avif|gif|heic|jpe?g|png|svg|webp)$/.test(extension)) glyph = 'image';
    else if (extension === 'pdf') glyph = 'pdf';
    else if (/^(7z|gz|rar|tar|xz|zip)$/.test(extension)) glyph = 'archive';
    else if (/^(img|iso)$/.test(extension)) glyph = 'disc';
    return cardRow(item.name,description,glyph,action,{size:glyph === 'disc' ? 16 : 20});
  }
  function bytes(size) {
    if (size < 1024) return size + ' B';
    if (size < 1048576) return (size / 1024).toLocaleString(undefined,{maximumFractionDigits:1}) + ' KiB';
    return (size / 1048576).toLocaleString(undefined,{maximumFractionDigits:1}) + ' MiB';
  }

  const states = new Map();
  let state;
  let selectedSystem;
  let filter = 'all';
  let selectedVolume;
  let explorerPath = '';
  let explorerBack = [];
  let minorExpanded = false;
  let view = 'list';
  let sort = 'name';
  let healthPanel, boot, storage, toolbox, readout, scenarioControl, hardware, deviceSystems;
  let scan = {count:0,running:false};

  function chooseSetup(id) {
    const target = new URL(location.href);
    target.searchParams.set('setup',id);
    try { history.replaceState(null,'',target); } catch {}
    try { localStorage.setItem('naboot.setup',id); } catch {}
    installState(id);
    const focus = $('#page-boot.current .mb-choose') || scenarioControl;
    focus.focus({preventScroll:true});
  }

  function chooseSystems() {
    const list = el('div',null,'nb-picker');
    const picked = new Set(state.profiles.map(profile => profile.id));
    const summary = el('p',null,'mb-hint');
    summary.setAttribute('role','status');
    const describe = () => {
      summary.textContent = picked.size + ' selected' + (picked.has('hakios') ? ' · HakiOS is for diagnostics only' : '');
    };
    for (const entry of Object.values(model.installations)) {
      const row = el('label',null,'nb-option');
      const input = el('input');
      input.type = 'checkbox';
      input.checked = picked.has(entry.id);
      input.disabled = entry.id === 'android';
      const copy = el('span',null,'mb-row-copy');
      const label = entry.family === 'Windows' ? entry.name + (entry.id === 'windows' ? ' · Main' : ' · Lab') : entry.name;
      const caption = entry.id === 'android' ? 'Always included' : entry.id === 'hakios' ? 'Experimental · Diagnostics only' : entry.version;
      copy.append(el('strong',label),el('small',caption));
      input.addEventListener('change',() => {
        if (input.checked) picked.add(entry.id);
        else picked.delete(entry.id);
        describe();
      });
      row.append(tile(entry.icon),copy,input);
      list.append(row);
    }
    describe();
    list.append(summary);
    show('Choose operating systems','Select the systems to include in this preview. Android stays installed.',[
      {label:'Cancel'},{label:'Apply',primary:true,action:() => chooseSetup(model.mix([...picked]))}
    ],list);
  }

  function installState(scenario) {
    if (!states.has(scenario)) states.set(scenario,model.create(scenario));
    state = states.get(scenario);
    filter = 'all';
    selectedVolume = state.running.volume;
    explorerPath = '';
    explorerBack = [];
    minorExpanded = false;
    scan = {count:0,running:false};
    render();
  }
  const profileFor = volumeId => state.profiles.find(profile => profile.volume === volumeId);
  const profileForId = id => state.profiles.find(profile => profile.id === id);
  const systemVolume = volume => Boolean(profileFor(volume.id));
  const primaryBoots = () => state.ready.filter(profile => !profile.running);

  function addCatalog() {
    const drawer = el('dialog',null,'mb-catalog-drawer');
    drawer.id = 'mb-os-catalog';
    drawer.setAttribute('aria-labelledby','mb-os-catalog-title');
    const header = el('header',null,'mb-catalog-header');
    const heading = el('h2','OS catalog');
    heading.id = 'mb-os-catalog-title';
    const close = iconButton('Close OS catalog','close',() => drawer.close());
    close.autofocus = true;
    header.append(heading,close);
    const list = el('div',null,'mb-catalog-list');
    for (const entry of model.catalog) {
      const disclosure = el('details',null,'mb-catalog-entry');
      disclosure.name = 'mb-catalog-systems';
      const summary = el('summary',null,'mb-catalog-summary');
      const name = el('span',null,'mb-catalog-name');
      name.append(el('strong',entry.name),el('small',entry.description));
      summary.append(tile(entry.icon),name,icon('chevron'));
      const body = el('div',null,'mb-catalog-guide');
      const stateBadge = badge(entry.id === 'linux' ? entry.links.length + ' Linux options' : 'Community port','mb-soft');
      const links = el('ul',null,'mb-catalog-links');
      for (const [label,url,mark,note] of entry.links) {
        const item = el('li');
        const link = el('a',mark ? null : label);
        if (mark) {
          link.className = 'nb-distribution';
          link.dataset.os = entry.id;
          const copy = el('span',label);
          copy.append(el('small',note));
          link.append(icon('distro-' + mark),copy);
        }
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.append(icon('external',{size:16}));
        item.append(link);
        links.append(item);
      }
      body.append(stateBadge,el('p',entry.guide),links);
      disclosure.append(summary,body);
      list.append(disclosure);
    }
    const trigger = iconButton('OS catalog','navigation',() => {
      ui.closeDropdown();
      drawer.showModal();
      trigger.setAttribute('aria-expanded','true');
    },{size:24,paired:true});
    trigger.classList.add('mb-catalog-toggle');
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-controls',drawer.id);
    trigger.setAttribute('aria-expanded','false');
    drawer.addEventListener('close',() => {
      trigger.setAttribute('aria-expanded','false');
      trigger.focus({preventScroll:true});
    });
    let startedOutside = false;
    drawer.addEventListener('pointerdown',event => { startedOutside = event.target === drawer; });
    drawer.addEventListener('click',event => {
      if (startedOutside && event.target === drawer) drawer.close();
    });
    drawer.append(header,list);
    app.append(drawer);
    $('.bottom-pill').prepend(trigger);
  }

  function jumpTo(target) {
    target.tabIndex = -1;
    target.focus({preventScroll:true});
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({block:'start',behavior:reduced ? 'instant' : 'smooth'});
  }

  function initialize() {
    function replacePage(id) {
      const page = $(id);
      const legacy = el('div',null,'mb-legacy');
      for (const child of [...page.children].slice(1)) legacy.append(child);
      const newContent = el('div',null,'mb-page');
      page.append(legacy,newContent);
      return newContent;
    }
    boot = replacePage('#page-boot');
    storage = replacePage('#page-storage');
    toolbox = replacePage('#page-tools');
    const deviceCard = $('#page-home .device-card');
    $('.support-section').remove();
    const backup = button('Boot backups',openBackups,'device-backup','backup');
    backup.append(el('span',null,'device-backup-date'),icon('chevron',{size:16}));
    $('.device-backup').replaceWith(backup);
    healthPanel = section('System health check');
    healthPanel.classList.add('mb-health');
    $('.activity-section').before(healthPanel);
    readout = el('div',null,'mb-device-readout');
    readout.setAttribute('aria-live','polite');
    $('.device-labels').append(readout);
    deviceSystems = el('details',null,'mb-device-systems');
    const systemsTitle = el('summary');
    systemsTitle.append(el('strong','Operating systems'),el('span',null,'mb-system-count'),icon('chevron'));
    deviceSystems.append(systemsTitle,el('div',null,'mb-device-systems-content'));
    deviceCard.append(deviceSystems);
    $('#page-home .device-caption').textContent = 'Nabu · Snapdragon 860';
    $('.device-windows-info')?.remove();
    for (const node of [$('#system-health'),$('#device-vitals')]) {
      if (node) node.classList.add('mb-legacy');
    }
    hardware = window.WOAHardwareDashboard.create({
      el, icon, tile, button, details, volumeUsage, volumeOSBadge,
      openHealth:() => jumpTo(healthPanel),
      openStorage:() => openPage('storage')
    });
    addCatalog();
    app.addEventListener('click',event => {
      if (!event.target.closest('#boot-launcher')) return;
      event.stopImmediatePropagation();
      openPage('boot');
    },true);
    let requested = new URLSearchParams(location.search).get('setup');
    try { requested ??= localStorage.getItem('naboot.setup'); } catch {}
    installState(model.setupId(requested));
  }

  function render() {
    renderDevice();
    renderBoot();
    renderStorage();
    renderTools();
  }

  function renderDevice() {
    const count = state.ready.length;
    const running = state.running;
    $('#page-home .device-labels .eyebrow').textContent = state.scenario.partial ? 'Scan incomplete' : model.layoutName(count);
    readout.replaceChildren(badge(running.label + ' running','mb-good'));
    $('.device-photo').alt = 'Xiaomi Pad 5 with a black screen';
    updateDeviceBackup();
    const header = el('div',null,'mb-section-tools');
    const presets = model.scenarios.map(item => ({value:item.id,label:item.name}));
    if (state.scenario.id.startsWith('mix-')) presets.unshift({value:state.scenario.id,label:'Custom setup'});
    scenarioControl = button('Choose systems',chooseSystems,'mb-choose mb-primary','grid',{size:20});
    const controls = el('div',null,'mb-actions');
    controls.append(scenarioControl,button('Boot Manager',() => openPage('boot'),'mb-link','boot'));
    header.append(controls,dropdown('Sample setup',presets,state.scenario.id,chooseSetup));
    const body = [header];
    if (state.scenario.partial || state.profiles.length !== count) {
      body.push(el('p',state.profiles.length + ' detected · ' + count + ' verified' +
        (state.scenario.partial ? ' · Total may change after a complete scan' : ''),'mb-hint'));
    }
    const cards = el('div',null,'mb-os-grid');
    for (const profile of state.profiles) {
      const row = cardRow(profile.label,profile.version,profile.icon,() => openProfile(profile.id));
      row.querySelector('.mb-row-copy').append(profileStatus(profile));
      cards.append(row);
    }
    deviceSystems.querySelector('.mb-system-count').textContent = count + ' of ' + state.profiles.length + ' ready';
    deviceSystems.querySelector('.mb-device-systems-content').replaceChildren(...body,cards);
    renderHealth();
    hardware.update(state.running,model.storageGroups(state,'all').system);
  }

  function updateDeviceBackup() {
    const latest = recovery.currentBackup(state,state.running.id);
    $('.device-backup-date').textContent = latest ? new Date(latest.date).toLocaleDateString() :
      recovery.pending[state.running.id] ? 'Support pending' : 'None verified';
  }

  function profileStatus(profile) {
    if (profile.running) return badge('Running','mb-good');
    if (!profile.verified) return badge('Needs setup','mb-warn');
    if (profile.confirmed) return badge('Boot confirmed','mb-good');
    return badge('Ready to test','mb-soft');
  }

  function checkRows(profile) {
    return [
      ['Installation evidence',profile.marker],
      ['Installation volume',state.volumes.get(profile.volume).label + ' · ' + profile.volume],
      ['Boot entries',profile.bootEntries.join(' / ')],
      ['Compatibility',profile.verified ? 'Nabu · ARM64 · Verified in this sample' : profile.missing],
      ['Boot result',profile.running ? 'Current OS in this sample' : profile.confirmed ? 'Successful boot simulated in this preview' : 'No successful boot recorded'],
      ['Default boot',state.defaultBoot === profile.id ? 'Set in this sample' : 'Unchanged']
    ];
  }

  function openProfile(id) {
    const profile = profileForId(id);
    const body = details(checkRows(profile));
    if (profile.verified && !profile.running && profile.family === 'Windows') {
      const label = state.defaultBoot === id ? 'Clear sample default' : 'Set sample default';
      body.append(button(label,() => {
        show(label + '?',profile.label + ' · ' + state.volumes.get(profile.volume).label,[
          {label:'Cancel'},{label:'Confirm',primary:true,action:() => {
            state.defaultBoot = state.defaultBoot === id ? null : id;
            ui.record('Sample default boot',state.defaultBoot ? profile.label : 'Cleared for ' + profile.label);
            ui.success(state.defaultBoot ? 'Sample default set' : 'Sample default cleared');
            renderBoot();
          }}
        ]);
      },'mb-link'));
    }
    const choices = [{label:'Close'}];
    if (recovery.pending[id]) choices.push({label:'Port diagnostics',action:() => openPort(id)});
    else if (recovery.sourceFor(state,id)) choices.push({label:'Boot backups',action:() => openBackupSource(id)});
    if (profile.verified && !profile.running) choices.push({label:'Quickboot',primary:true,action:() => confirmBoot(id)});
    show(profile.label,profile.version,choices,body);
  }

  function recordBoot(id) {
    const profile = profileForId(id);
    if (!profile?.verified || profile.running) return;
    if (needsBootBackup(profile)) return openBootCheck(profile);
    state.attempts.unshift({id,confirmed:false});
    ui.record('Sample boot requested',profile.label + ' · ' + state.volumes.get(profile.volume).label);
    renderBoot();
    show('Sample boot requested',profile.label + ' · Waiting for a boot result in the preview.',[
      {label:'Close'},{label:'Simulate successful boot',primary:true,action:() => completeBoot(state.attempts[0])}
    ]);
  }

  function completeBoot(attempt) {
    if (!attempt || attempt.confirmed) return;
    attempt.confirmed = true;
    const profile = profileForId(attempt.id);
    profile.confirmed = true;
    ui.record('Sample boot confirmed',profile.label);
    ui.success('Sample boot confirmed');
    renderDevice();
    renderBoot();
    renderTools();
  }

  function confirmBoot(id) {
    const profile = profileForId(id);
    if (needsBootBackup(profile)) return openBootCheck(profile);
    const message = 'Simulate one boot from ' + state.volumes.get(profile.volume).label + '. The running system in this preview stays ' + state.running.label + '.';
    const slide = $('[data-boot-confirmation="slide"]')?.getAttribute('aria-pressed') === 'true';
    if (!slide) {
      show('Boot to ' + profile.label + '?',message,[{label:'Cancel'},{label:'Quickboot',primary:true,action:() => recordBoot(id)}]);
      return;
    }
    ui.showBootSlide('Boot to ' + profile.label + '?',message,() => recordBoot(id),profile.icon);
  }

  function needsBootBackup(profile) {
    const source = recovery.overwrite(state,profile);
    if (!source) return false;
    const record = recovery.currentBackup(state,source.id);
    return !record || !recovery.findCopy(state,record,profile.id);
  }
  function openBootCheck(profile) {
    const source = recovery.overwrite(state,profile);
    const record = recovery.currentBackup(state,source.id);
    const volume = state.volumes.get(profile.volume);
    const action = record
      ? {label:'Review destination',primary:true,action:() => reviewCopy(record,profile.id,profile.id)}
      : {label:'Review backup',primary:true,action:() => openBackupSource(source.id,profile.id)};
    show(record ? 'Return copy needed' : 'Boot backup needed',record
      ? 'Copy the verified sample backup to this Windows installation for the simulated return to Android.'
      : 'Create a verified sample backup of the current Android boot image before simulating this Windows switch.',
    [{label:'Cancel'},action],
    details([['Boot target',profile.label],['Recovery destination',volume.label],['Current image',source.label + ' · ' + source.build],['Partition to preserve',source.scope]]));
  }

  function bootSelector() {
    const card = el('div',null,'group nb-selector');
    const dial = el('div',null,'nb-orbit');
    dial.setAttribute('role','group');
    dial.setAttribute('aria-label','Select a system');
    const center = el('div',null,'nb-core');
    center.setAttribute('role','status');
    center.setAttribute('aria-atomic','true');
    dial.append(center);
    const variants = el('div',null,'nb-variants');
    const actions = el('div',null,'nb-launch');
    card.append(dial,variants,actions);

    const systems = model.catalog.map(entry => {
      const name = entry.id === 'hakios' ? 'iPadOS' : entry.name;
      const matches = state.profiles.filter(profile => profile.icon === entry.icon);
      const status = !matches.length ? 'Not installed' : matches.some(p => p.running) ? 'Running'
        : matches.some(p => p.verified) ? 'Ready' : entry.id === 'hakios' ? 'Diagnostics only' : 'Needs setup';
      const node = button(name,() => select(entry.id),'nb-node',entry.icon);
      node.dataset.os = entry.icon;
      node.classList.toggle('nb-absent',!matches.length);
      node.setAttribute('aria-label',name + ', ' + status);
      node.title = name + ' · ' + status;
      dial.append(node);
      return {entry,name,matches,status,node};
    });

    function display(system,profile) {
      const {name,status,matches} = system;
      const label = matches.length > 1 ? profile.label : name;
      center.replaceChildren(el('strong',label));
      actions.replaceChildren();
      if (!profile) {
        center.append(el('span',status,'nb-state'));
        actions.append(button('Choose systems',chooseSystems,'mb-primary nb-action mb-choose','grid',{size:20}));
        return;
      }
      const version = profile.version.replace(/ · Build [0-9]+/,'');
      const condition = profile.id === 'hakios' ? 'Diagnostics only' : profileStatus(profile).textContent;
      center.append(el('span',version,'nb-version'),el('span',condition,'nb-state'));
      if (profile.verified && !profile.running) {
        actions.append(button('Quickboot',() => confirmBoot(profile.id),'mb-primary nb-action','boot'));
      } else if (profile.id === 'hakios') {
        actions.append(button('Diagnostics',() => openPort(profile.id),'mb-primary nb-action'));
      }
      const detailsButton = button('Details',() => openProfile(profile.id),actions.childElementCount ? 'mb-link nb-details' : 'mb-primary nb-action');
      actions.append(detailsButton);
      if (state.defaultBoot === profile.id) actions.append(badge('Sample default','mb-soft'));
      for (const option of variants.children) option.setAttribute('aria-pressed',String(option.dataset.profile === profile.id));
    }
    function select(id) {
      selectedSystem = id;
      for (const {entry,node} of systems) node.setAttribute('aria-pressed',String(entry.id === id));
      const system = systems.find(item => item.entry.id === id);
      variants.replaceChildren();
      if (system.matches.length > 1) {
        for (const profile of system.matches) {
          const option = button(profile.label,() => display(system,profile),'nb-variant');
          option.dataset.profile = profile.id;
          variants.append(option);
        }
      }
      display(system,system.matches.find(p => p.id === state.defaultBoot) || system.matches[0]);
    }
    select(selectedSystem || state.defaultBoot && profileForId(state.defaultBoot)?.icon ||
      state.profiles.find(profile => profile.verified && !profile.running)?.icon || state.running.icon);
    return card;
  }

  function renderBoot() {
    const summary = el('div',null,'group nb-summary');
    const text = el('div');
    text.append(el('strong',state.scenario.partial ? 'Scan incomplete' : model.layoutName(state.ready.length)),
      el('p',state.profiles.length + ' detected · ' + state.ready.length + ' ready · ' + state.running.label + ' running','mb-hint'));
    const scanButton = button('Scan for installations',() => {
      scanButton.disabled = true;
      scanButton.querySelector('span').textContent = 'Scanning…';
      const current = state;
      window.setTimeout(() => {
        if (current !== state) return;
        renderBoot();
        ui.record('Sample installation scan',state.ready.length + ' of ' + state.profiles.length + ' detected installations verified');
        const candidates = details(state.profiles.map(profile => [profile.label,profile.verified
          ? profile.bootEntries.length + ' boot ' + (profile.bootEntries.length === 1 ? 'entry' : 'entries') + ' · ' + state.volumes.get(profile.volume).label
          : profile.missing]));
        show(state.scenario.partial ? 'Scan incomplete' : 'Installation scan complete',
          state.ready.length + ' verified of ' + state.profiles.length + ' detected. The preview reads sample OS markers, volume identities and boot entries.',undefined,candidates);
      },350);
    },'','refresh');
    const controls = el('div',null,'mb-actions');
    controls.append(button('Choose systems',chooseSystems,'mb-choose','grid',{size:20}),scanButton);
    summary.append(text,controls);

    const ports = section('Port diagnostics');
    const portList = el('div',null,'group mb-stack');
    for (const [id,port] of Object.entries(recovery.pending)) {
      const detected = profileForId(id);
      const subtitle = id === 'hakios' && detected ? 'Candidate detected · Diagnostics only'
        : detected ? 'Simulated profile · View diagnostics' : 'View Nabu compatibility checks';
      portList.append(cardRow(port.label,subtitle,port.icon,() => openPort(id)));
    }
    ports.append(portList);

    const maintenance = section('Maintenance');
    const maintenanceList = el('div',null,'group mb-stack');
    for (const [label, description, glyph] of [['Recovery','Android maintenance tools','recovery'],['Fastboot','Bootloader mode','fastboot'],['Power off','Shut down the device','boot']]) {
      maintenanceList.append(cardRow(label,description,glyph,() => show(label + '?','Simulate this action in the preview.',[{label:'Cancel'},
        {label:'Simulate',primary:true,action:() => { ui.record('Sample maintenance',label); ui.success(label + ' simulated'); }}])));
    }
    maintenance.append(maintenanceList);
    boot.replaceChildren(bootSelector(),summary,ports,maintenance,bootTools());
  }

  function bootTools() {
    const tools = section('Boot tools');
    const list = el('div',null,'group mb-stack');
    const last = state.attempts[0];
    list.append(cardRow('Boot backups','Per-installation recovery and shared EFI','backup',openBackups),
      cardRow('Port compatibility','Read-only diagnostics for developing systems','info',openPortList),
      cardRow('UEFI manager','Firmware and loader compatibility','firmware',openUEFI),
      cardRow('Boot history',last ? profileForId(last.id).label + (last.confirmed ? ' · Sample boot confirmed' : ' · Awaiting result') : 'No sample boot attempts','history',() => {
        const history = state.attempts.length ? details(state.attempts.map(item => [profileForId(item.id).label,item.confirmed ? 'Sample boot confirmed' : 'Boot requested · awaiting result'])) : undefined;
        const pending = state.attempts.find(item => !item.confirmed);
        const actions = [{label:'Close'}];
        if (pending) actions.push({label:'Simulate successful boot',primary:true,action:() => completeBoot(pending)});
        show('Boot history',history ? 'Latest sample attempts first.' : 'No sample boot attempts yet.',actions,history);
      }));
    tools.append(list);
    return tools;
  }

  function openBackups() {
    const list = el('div',null,'mb-recovery-list');
    for (const profile of state.profiles) {
      const source = recovery.sourceFor(state,profile.id);
      if (source || recovery.pending[profile.id]) {
        const ready = recovery.currentBackup(state,profile.id);
          list.append(cardRow(profile.label,source ? source.scope + (ready ? ' · Verified backup' : ' · None verified')
          : 'Backup support pending',profile.icon,source ? () => openBackupSource(profile.id) : () => openPort(profile.id)));
      } else {
        list.append(cardRow(profile.label,profile.missing || 'Boot source unavailable',profile.icon,() => openProfile(profile.id)));
      }
    }
    if (recovery.sourceFor(state,'esp')) {
      const shared = recovery.currentBackup(state,'esp');
      list.append(cardRow('Shared EFI partition',shared ? 'Verified snapshot · One copy for all loaders'
        : 'One snapshot for shared boot files','storage',() => openBackupSource('esp')));
    }
    show('Boot backups','Build and verify sample recovery manifests for each installation.',undefined,list);
  }

  function openBackupSource(id, resumeBootId) {
    const source = recovery.sourceFor(state,id);
    if (!source) return openBackups();
    const context = state;
    const body = el('div',null,'mb-recovery-body');
    body.append(details([['Build',source.build],['Backup target',source.scope],['Files covered',source.artifacts.join(' · ')]]));
    const history = el('div',null,'mb-recovery-list');
    const records = state.backups.filter(record => record.id === id);
    if (records.length) {
      body.append(el('h3','Sample backup history'));
      for (const record of records) history.append(cardRow(new Date(record.date).toLocaleString(),
        recovery.backupStatus(record,source),source.icon,() => openBackupRecord(record,resumeBootId)));
      body.append(history);
    } else body.append(el('p','No sample backup created yet.','mb-hint'));
    const notice = el('p',null,'mb-hint');
    notice.setAttribute('role','status');
    body.append(notice);
    const choices = [{label:'Back',action:openBackups},{label:'Create sample backup',primary:true,keepOpen:true,action:async () => {
      if (notice.dataset.busy === 'true') return;
      notice.dataset.busy = 'true';
      notice.textContent = 'Verifying sample manifest…';
      try {
        const record = await recovery.makeBackup(context,id);
        if (state !== context) return;
        ui.record('Sample boot backup created',source.label + ' · ' + source.scope);
        ui.success('Sample boot backup verified');
        updateDeviceBackup();
        renderHealth();
        if (body.isConnected && $('#modal-shade').classList.contains('show')) openBackupRecord(record,resumeBootId);
      } catch (error) {
        notice.textContent = error.message;
      } finally {
        delete notice.dataset.busy;
      }
    }}];
    show(source.label + ' backup',source.shared ? 'Includes a reference to the shared EFI snapshot.' : 'Sample recovery metadata for this target.',choices,body);
  }

  function openBackupRecord(record,resumeBootId) {
    const source = recovery.sourceFor(state,record.id);
    const body = el('div',null,'mb-recovery-body');
    body.append(details([['Device','Xiaomi Pad 5 · Nabu'],['Build',record.build],['Target',record.scope],
      ['Created',new Date(record.date).toLocaleString()],['Files covered',record.artifacts.join(' · ')],
      ['Manifest SHA-256',record.hash]]));
    const status = el('p',recovery.backupStatus(record,source),'mb-hint');
    status.setAttribute('role','status');
    const savedDestinations = recovery.copyTargets(state,record)
      .filter(target => recovery.findCopy(state,record,target.profile.id))
      .map(target => target.volume.label);
    if (savedDestinations.length) body.append(details([['Recovery copies',savedDestinations.join(' · ')]]));
    const actions = el('div',null,'mb-actions');
    const verify = button('Verify checksum',async () => {
      verify.disabled = true;
      try {
        await recovery.verify(record);
        status.textContent = recovery.backupStatus(record,source);
        updateDeviceBackup();
        renderHealth();
      } catch (error) {
        status.textContent = error.message;
      } finally { verify.disabled = false; }
    });
    actions.append(verify,button('Review recovery',() => {
      const ready = recovery.backupStatus(record,source);
      const snapshot = recovery.linkedEfi(state,record);
      const rows = [['Recovery target',record.scope],['Compatibility',ready],['Files covered',record.artifacts.join(' · ')]];
      if (record.shared) rows.push(['Shared EFI snapshot',snapshot ? 'Matching manifest verified' : 'Verified snapshot required']);
      show('Review recovery','Review the sample target and files that a recovery would affect.',[
        {label:'Back to backup',action:() => openBackupRecord(record,resumeBootId)}
      ],details(rows));
    }),button('Export recovery manifest',() =>
      downloadReport('woa-' + record.id + '-sample-recovery.json',recovery.exportManifest(state,record)),'mb-link','download'));
    const matches = recovery.backupStatus(record,source) === 'Manifest verified';
    if (!resumeBootId && matches) actions.prepend(button('Copy to another OS',() => chooseCopyTarget(record),'mb-primary','copy'));
    body.append(status,actions);
    const choices = [{label:'Back',action:() => openBackupSource(record.id,resumeBootId)}];
    if (resumeBootId && matches) {
      const copied = recovery.findCopy(state,record,resumeBootId);
      choices.push(copied
        ? {label:'Continue to boot confirmation',primary:true,action:() => confirmBoot(resumeBootId)}
        : {label:'Copy to boot target',primary:true,action:() => reviewCopy(record,resumeBootId,resumeBootId)});
    }
    show(record.label + ' backup details','Sample manifest with recovery metadata and checksums.',choices,body);
  }

  function chooseCopyTarget(record) {
    const entries = recovery.copyTargets(state,record);
    const body = el('div',null,'mb-recovery-list');
    for (const {profile,volume,available,mountable,status} of entries) {
      const copied = recovery.findCopy(state,record,profile.id);
      const action = available || mountable ? () => reviewCopy(record,profile.id) : null;
      body.append(cardRow(profile.label,volume.label + ' · ' + (copied ? 'Verified copy saved' : status),profile.icon,action));
    }
    show('Copy to another OS',entries.length ? 'Choose an installation to hold a sample recovery copy.'
      : 'This setup has one OS. Export the manifest from backup details to keep a separate copy.',
    [{label:'Back to backup',action:() => openBackupRecord(record)}],entries.length ? body : undefined);
  }

  function reviewCopy(record,targetId,resumeBootId) {
    const target = recovery.copyTargets(state,record).find(entry => entry.profile.id === targetId);
    if (!target) return chooseCopyTarget(record);
    const {profile,volume,available,mountable,status} = target;
    const context = state;
    const back = () => resumeBootId ? openBackupRecord(record,resumeBootId) : chooseCopyTarget(record);
    const body = el('div',null,'mb-recovery-body');
    body.append(details([['Backup',record.label + ' · ' + record.build],['Backup scope',record.scope],
      ['Destination',profile.label + ' · ' + volume.label],['Sample folder',displayPath(volume,recovery.copyFolder)],
      ['Volume',status]]));
    const notice = el('p',null,'mb-hint');
    notice.setAttribute('role','status');
    body.append(notice);
    const choices = [{label:'Back',action:back}];
    if (mountable) choices.push({label:'Mount sample volume',primary:true,action:() => {
      setMount(volume.id,false);
      reviewCopy(record,targetId,resumeBootId);
    }});
    if (available) choices.push({label:'Verify and copy',primary:true,keepOpen:true,action:async () => {
      if (notice.dataset.busy) return;
      notice.dataset.busy = 'true';
      notice.textContent = 'Checking the backup checksum…';
      try {
        const {entry,created} = await recovery.copyBackup(context,record,targetId);
        if (state !== context) return;
        if (created) {
          ui.record('Sample boot backup copied',record.label + ' → ' + volume.label);
          renderStorage();
        }
        ui.success(created ? 'Sample recovery copy saved' : 'Verified copy already saved');
        if (!body.isConnected || !$('#modal-shade').classList.contains('show')) return;
        const next = [{label:'Back to backup',action:() => openBackupRecord(record,resumeBootId)}];
        if (resumeBootId) next.push({label:'Continue to boot confirmation',primary:true,action:() => confirmBoot(resumeBootId)});
        show('Return copy ready',volume.label + ' has a matching sample manifest.',next,details([
          ['Saved to',displayPath(volume,joinPath(recovery.copyFolder,entry.name))],
          ['Manifest checksum',entry.recoveryHash]
        ]));
      } catch (error) {
        notice.textContent = error.message;
      } finally { delete notice.dataset.busy; }
    }});
    show('Review recovery copy','The preview copies a sample manifest and verifies its checksum.',choices,body);
  }

  function openPortList() {
    const ports = el('div',null,'mb-recovery-list');
    for (const [id,port] of Object.entries(recovery.pending)) {
      ports.append(cardRow(port.label,recovery.report(state,id).detection,port.icon,() => openPort(id)));
    }
    show('Port compatibility','Review the checks each Nabu port needs before boot backup and recovery support can be verified.',undefined,ports);
  }
  function openPort(id) {
    const report = recovery.report(state,id);
    const body = el('div',null,'mb-recovery-body');
    body.append(details([['Detection',report.detection],['Build',report.build || 'No sample build detected'],
      ...report.requirements.map(requirement => [requirement.check,requirement.status]),
      ['Available tools','Read-only inventory and diagnostic export']]));
    body.append(button('Export diagnostics',() => downloadReport('woa-' + id + '-sample-diagnostics.json',report),'mb-link','download'));
    show(report.port + ' diagnostics','Backup and restore support depends on these port checks.',[
      {label:'Close'},{label:'All ports',action:openPortList}
    ],body);
  }
  function openUEFI() {
    const eligible = primaryBoots().filter(profile => ['Windows','Linux'].includes(profile.family));
    show('UEFI manager','Sample compatibility for detected boot targets.',undefined,details(
      eligible.length ? eligible.map(profile => [profile.label,'Nabu ARM64 firmware · Compatible in this sample'])
        : [['Firmware','No detected profile requiring UEFI']]
    ));
  }

  function volumeOSBadge(volume) {
    const profile = profileFor(volume.id);
    const os = profile?.id === 'hakios' ? 'HakiOS' : profile?.family;
    return badge(os || (volume.id === 'esp' ? 'Shared EFI' : 'Device'),'mb-soft');
  }

  function volumeStatus(volume) {
    return model.writable(volume) ? 'Mounted' : model.accessLabel(volume);
  }

  function setMount(id,openVolume = true) {
    const volume = state.volumes.get(id);
    if (!volume?.mountable || volume.access === 'blocked') return;
    volume.mounted = !volume.mounted;
    ui.record(volume.mounted ? 'Sample volume mounted' : 'Sample volume unmounted',volume.label);
    ui.success(volume.label + (volume.mounted ? ' mounted' : ' unmounted'));
    if (volume.mounted && openVolume) selectVolume(id);
    else {
      renderStorage();
      if (openVolume && selectedVolume === id) $('[data-mb-mount="' + id + '"]')?.focus({preventScroll:true});
    }
    renderDevice();
    renderTools();
  }

  function selectVolume(id, focus = '#mb-explorer-title') {
    if (!state.volumes.has(id)) return;
    if (filter !== 'all' && profileFor(id)?.id !== filter) filter = 'all';
    selectedVolume = id;
    explorerPath = '';
    explorerBack = [];
    renderStorage();
    $(focus)?.focus({preventScroll:true});
  }

  function volumeUsage(volume) {
    const usage = el('div',null,'mb-usage');
    const meter = el('div',null,'mb-usage-meter');
    if (!volume.size || !Number.isFinite(volume.used)) {
      meter.classList.add('nb-no-reading');
      meter.setAttribute('aria-hidden','true');
      usage.append(el('p','Capacity unavailable','mb-hint'),meter);
      return usage;
    }
    const value = el('div',null,'mb-usage-value');
    const format = amount => {
      const megabytes = volume.size < 1;
      const scaled = megabytes ? amount * 1000 : amount;
      return scaled.toLocaleString(undefined,{maximumFractionDigits:megabytes ? 0 : 1}) + (megabytes ? ' MB' : ' GB');
    };
    value.append(el('strong',format(volume.used)),el('span','used of ' + format(volume.size),'mb-hint'));
    const ratio = Math.min(1,Math.max(0,volume.used / volume.size));
    meter.setAttribute('role','meter');
    meter.setAttribute('aria-label',volume.label + ' storage used');
    meter.setAttribute('aria-valuemin','0');
    meter.setAttribute('aria-valuemax','100');
    meter.setAttribute('aria-valuenow',String(Math.round(ratio * 100)));
    meter.setAttribute('aria-valuetext',format(volume.used) + ' of ' + format(volume.size) + ' used');
    const fill = el('span');
    fill.style.inlineSize = ratio * 100 + '%';
    meter.append(fill);
    usage.append(value,meter,el('p',format(Math.max(0,volume.size - volume.used)) + ' free','mb-hint'));
    return usage;
  }

  function volumeCard(volume) {
    const profile = profileFor(volume.id);
    const card = el('article',null,'mb-volume group');
    const top = el('div',null,'mb-volume-heading');
    const name = el('div',null,'mb-volume-name');
    name.append(el('h3',volume.label),el('p',volume.fs + ' · ' + volumeStatus(volume),'mb-hint'));
    top.append(tile(profile?.icon || (volume.id === 'recovery' ? 'recovery' : 'storage')),name,volumeOSBadge(volume));
    card.append(top,volumeUsage(volume));
    const actions = el('div',null,'mb-actions');
    if (volume.mountable && volume.access !== 'blocked') {
      const mount = button((volume.mounted ? 'Unmount' : 'Mount') + (profile?.family === 'Windows' ? ' Windows' : ''),
        () => setMount(volume.id),volume.mounted ? '' : 'mb-primary');
      mount.dataset.mbMount = volume.id;
      mount.setAttribute('aria-label',(volume.mounted ? 'Unmount ' : 'Mount ') + volume.label);
      actions.append(mount);
    }
    if (model.readable(volume)) {
      const browse = button('Browse files',() => selectVolume(volume.id),selectedVolume === volume.id ? 'mb-selected' : '');
      browse.setAttribute('aria-label','Browse ' + volume.label);
      actions.append(browse);
    }
    if (actions.childElementCount) card.append(actions);
    return card;
  }

  function storageGrid(volumes) {
    const grid = el('div',null,'mb-volume-grid');
    grid.dataset.count = String(volumes.length);
    grid.append(...volumes.map(volumeCard));
    return grid;
  }

  function renderStorage() {
    const header = el('div',null,'mb-bar');
    const filters = [{value:'all',label:'All volumes'},...state.profiles.map(profile => ({value:profile.id,label:profile.label}))];
    header.append(dropdown('Filter volumes',filters,filter,value => {
      filter = value;
      if (filter !== 'all') {
        selectedVolume = profileForId(value).volume;
        explorerPath = '';
        explorerBack = [];
      }
      renderStorage();
      storage.querySelector('[aria-label^="Filter volumes"]')?.focus({preventScroll:true});
    }),button('Transfer files',() => openTransfer(),'mb-primary','copy'));
    const {system,detected,minor} = model.storageGroups(state,filter);
    const panels = [header];
    if (system.length) {
      const installed = section('System storage');
      installed.append(storageGrid(system));
      panels.push(installed);
    }
    if (detected.length) {
      const candidates = section('Detected volumes');
      candidates.append(storageGrid(detected));
      panels.push(candidates);
    }
    if (minor.length) {
      const disclosure = el('details',null,'group mb-minor');
      disclosure.open = minorExpanded;
      const summary = el('summary',null,'mb-minor-summary');
      const name = el('span',null,'mb-minor-name');
      name.append(el('strong','Other partitions'),el('small','EFI, recovery and shared system volumes'));
      summary.append(tile('storage'),name,badge(String(minor.length)),icon('chevron'));
      disclosure.addEventListener('toggle',() => { if (disclosure.isConnected) minorExpanded = disclosure.open; });
      disclosure.append(summary,storageGrid(minor));
      panels.push(disclosure);
    }
    storage.replaceChildren(...panels,explorer(state.volumes.get(selectedVolume)));
  }

  function displayPath(volume, path) {
    return volume.fs === 'NTFS' ? 'C:\\' + path.replaceAll('/','\\') : '/' + path;
  }
  function pathFromInput(volume, text) {
    if (volume.fs !== 'NTFS') return text.trim().replace(/^\/+|\/+$/g,'');
    const path = text.trim().replace(/^C:/i,'').replaceAll('\\','/').replace(/^\/+|\/+$/g,'');
    return Object.keys(volume.files).find(candidate => candidate.toLowerCase() === path.toLowerCase()) ?? path;
  }
  function openFolder(volume, path, goBack = false) {
    if (path === explorerPath && !goBack) return;
    if (!Object.hasOwn(volume.files,path)) return ui.toast('Folder unavailable in this sample');
    if (!goBack) explorerBack.push(explorerPath);
    explorerPath = path;
    $('#mb-explorer').replaceWith(explorer(volume));
    $('#mb-explorer-title').focus({preventScroll:true});
  }
  const parentPath = path => path.split('/').slice(0,-1).join('/');
  const joinPath = (path,name) => path ? path + '/' + name : name;
  function fileRows(volume,path,query = '') {
    return (volume.files[path] || []).filter(item => item.name.toLowerCase().includes(query.toLowerCase())).sort((a,b) => {
      if (a.directory !== b.directory) return a.directory ? -1 : 1;
      if (sort === 'size' && !a.directory && a.size !== b.size) return b.size - a.size;
      return a.name.localeCompare(b.name);
    });
  }
  function explorer(volume) {
    const pane = el('section',null,'mb-section');
    pane.id = 'mb-explorer';
    const heading = el('h2','File explorer','section-heading');
    heading.id = 'mb-explorer-title';
    heading.tabIndex = -1;
    pane.append(heading);
    const card = el('div',null,'group mb-explorer');
    pane.append(card);
    const toolbar = el('div',null,'mb-bar mb-explorer-tools');
    const systems = [...state.volumes.values()].map(item => ({value:item.id,label:profileFor(item.id)?.label || item.label}));
    const systemControl = dropdown('Browse system',systems,volume.id,id => selectVolume(id,'#mb-explorer-system'));
    systemControl.id = 'mb-explorer-system';
    toolbar.append(systemControl);
    card.append(toolbar);
    if (!model.readable(volume)) {
      const empty = el('div',null,'mb-empty');
      empty.append(tile('storage'),el('strong',volume.label + (volume.access === 'blocked' ? ' is unavailable' : ' is unmounted')),
        el('p',volume.access === 'blocked' ? 'This volume cannot be browsed in the selected sample setup.' : 'Mount this sample volume to browse its files.','mb-hint'));
      if (volume.mountable && volume.access !== 'blocked') empty.append(button('Mount sample storage',() => setMount(volume.id),'mb-primary'));
      card.append(empty);
      return pane;
    }
    const organization = el('div',null,'mb-explorer-organization');
    organization.setAttribute('role','group');
    organization.setAttribute('aria-label','Organize files');
    organization.append(sortedControl());
    function sortedControl() {
      return dropdown('Sort files',[{value:'name',label:'Sort by name'},{value:'size',label:'Sort by size'}],sort,value => {
        sort = value;
        redraw(search.value);
        const replacement = sortedControl();
        organization.firstElementChild.replaceWith(replacement);
        replacement.focus();
      });
    }
    const viewToggle = el('div',null,'mb-segment');
    viewToggle.setAttribute('role','group');
    viewToggle.setAttribute('aria-label','File view');
    const modes = ['list','grid'].map(mode => {
      const control = iconButton(mode === 'list' ? 'List view' : 'Grid view',mode,() => {
        view = mode;
        for (const item of modes) item.setAttribute('aria-pressed',String(item === control));
        redraw(search.value);
      },{size:20,paired:true});
      control.setAttribute('aria-pressed',String(view === mode));
      return control;
    });
    viewToggle.append(...modes);
    if (!model.writable(volume)) toolbar.append(badge(volumeStatus(volume)));
    organization.append(viewToggle);
    toolbar.append(organization);

    const addressBar = el('div',null,'mb-address-bar');
    const back = iconButton('Back','arrow-left',() => openFolder(volume,explorerBack.pop(),true));
    back.querySelector('svg').classList.add('mb-back-arrow');
    back.disabled = !explorerBack.length;
    const up = iconButton('Up one folder','arrow-up',() => openFolder(volume,parentPath(explorerPath)));
    up.disabled = !explorerPath;
    const path = el('input',null,'mb-input');
    path.type = 'text';
    path.dir = 'ltr';
    path.value = displayPath(volume,explorerPath);
    path.setAttribute('aria-label','Folder path in ' + volume.label);
    path.spellcheck = false;
    const pathForm = el('form',null,'mb-path');
    pathForm.addEventListener('submit',event => { event.preventDefault(); openFolder(volume,pathFromInput(volume,path.value)); });
    pathForm.append(icon('storage',{size:20}),path);
    const search = el('input',null,'mb-input mb-search');
    search.type = 'search';
    search.placeholder = 'Search this folder';
    search.setAttribute('aria-label','Search this folder');
    search.addEventListener('input',() => redraw(search.value));
    addressBar.append(back,up,pathForm,search);
    card.append(addressBar);

    const body = el('div',null,'mb-explorer-body');
    const shortcuts = el('div',null,'mb-shortcuts');
    const paths = [['Home','','home']];
    for (const name of ['Desktop','Documents','Downloads','Pictures']) {
      const target = Object.keys(volume.files).find(key => key.split('/').at(-1) === name || (name === 'Downloads' && key === 'Download'));
      if (target) paths.push([name,target,{Desktop:'desktop',Documents:'docs',Downloads:'download',Pictures:'image'}[name]]);
    }
    for (const [name,target,glyph] of paths) {
      const current = explorerPath === target;
      const shortcut = button(name,() => openFolder(volume,target),current ? 'mb-selected' : '',glyph,
        {size:20,variant:current ? 'filled' : 'regular'});
      if (current) shortcut.setAttribute('aria-current','location');
      shortcuts.append(shortcut);
    }
    const contents = el('div',null,'mb-file-scroll');
    contents.tabIndex = 0;
    contents.setAttribute('aria-label','Files in ' + volume.label);
    const footer = el('div',null,'mb-file-footer');
    footer.setAttribute('role','status');
    body.append(shortcuts,contents);
    card.append(body,footer);
    function redraw(query = '') {
      const files = fileRows(volume,explorerPath,query.trim());
      const listing = el('div',null,'mb-files ' + (view === 'grid' ? 'mb-grid' : ''));
      for (const item of files) {
        const entry = fileRow(item,item.directory ? 'Folder' : bytes(item.size),() => {
          if (!item.directory) {
            show(item.name,volume.label + ' · ' + bytes(item.size),[{label:'Close'},{label:'Copy to another system',primary:true,
              action:() => openTransfer({volume:volume.id,path:explorerPath,item})}]);
            return;
          }
          const next = joinPath(explorerPath,item.name);
          volume.files[next] ||= [];
          openFolder(volume,next);
        });
        listing.append(entry);
      }
      contents.replaceChildren(files.length ? listing : el('p',query ? 'No matching files' : 'This folder is empty','mb-empty'));
      footer.textContent = files.length + (files.length === 1 ? ' item' : ' items') + ' · ' + volume.label;
    }
    redraw();
    return pane;
  }

  function openTransfer(initial) {
    const available = [...state.volumes.values()].filter(volume => systemVolume(volume) && model.readable(volume));
    const chooseDestinations = source => available.filter(item => item.id !== source && model.writable(item));
    let source = initial?.volume || available.find(item => item.id === selectedVolume)?.id || available[0]?.id;
    let destination = chooseDestinations(source)[0]?.id;
    let path = initial?.path || '';
    let selected = initial?.item;
    let destinationPath = '';
    let selectingDestination = false;
    let copyPlan;
    const context = state;

    if (!available.length) {
      show('Cross-OS file transfer','There are no readable system volumes in this sample.');
      return;
    }

    function history() {
      show('Transfer history',context.history.length ? 'Latest sample transfers first.' : 'No sample transfers yet.',
        [{label:'Back to transfer',action:renderTransfer},{label:'Close'}], context.history.length
          ? details(context.history.map(item => [item.file,item.source + ' → ' + item.destination + ' · ' + item.result])) : undefined);
    }

    function renderTransfer() {
      const layout = el('div',null,'mb-transfer');
      const direction = el('div',null,'mb-transfer-direction');
      const options = available.map(item => ({value:item.id,label:item.label}));
      const destinations = chooseDestinations(source);
      const from = el('div');
      from.append(el('strong','From'),dropdown('Source volume',options,source,value => {
        source = value;
        destination = chooseDestinations(value)[0]?.id;
        path = '';
        selected = undefined;
        destinationPath = '';
        selectingDestination = false;
        renderTransfer();
      }));
      const to = el('div');
      to.append(el('strong','To'));
      if (destinations.length) {
        to.append(dropdown('Destination volume',destinations.map(item => ({value:item.id,label:item.label})),destination,value => {
          destination = value;
          destinationPath = '';
          renderTransfer();
        }));
      } else to.append(el('p','No writable destination','mb-hint'));
      direction.append(from,to);

      const actions = el('div',null,'mb-actions');
      const currentPath = selectingDestination ? destinationPath : path;
      const currentVolume = context.volumes.get(selectingDestination ? destination : source);
      const up = button('Up one folder',() => {
        if (selectingDestination) destinationPath = parentPath(destinationPath);
        else { path = parentPath(path); selected = undefined; }
        renderTransfer();
      },'mb-link','arrow-up');
      up.disabled = !currentPath;
      actions.append(up,button('History',history,'mb-link','history'));
      const query = el('input',null,'mb-input');
      query.type = 'search';
      query.placeholder = 'Search this folder';
      query.setAttribute('aria-label','Search transfer folder');
      const listing = el('div',null,'mb-transfer-files');
      const draw = () => {
        const items = fileRows(currentVolume,currentPath,query.value.trim()).filter(item => !selectingDestination || item.directory);
        listing.replaceChildren();
        for (const item of items) {
          const description = item.directory ? 'Open folder' : (selected === item ? 'Selected · ' : 'Select · ') + bytes(item.size);
          const row = fileRow(item,description,() => {
            if (item.directory) {
              const next = joinPath(currentPath,item.name);
              currentVolume.files[next] ||= [];
              if (selectingDestination) destinationPath = next;
              else { path = next; selected = undefined; }
            } else selected = item;
            renderTransfer();
          });
          if (!item.directory) row.setAttribute('aria-pressed',String(selected === item));
          listing.append(row);
        }
        if (!items.length) listing.append(el('p',query.value ? 'No matching files' : 'This folder is empty','mb-hint'));
      };
      query.addEventListener('input',draw);
      draw();
      layout.append(direction,el('h3',selectingDestination ? 'Choose destination folder' : 'Choose source file'),
        el('p',displayPath(currentVolume,currentPath),'mb-hint mb-transfer-path'),actions,query,listing);

      const choices = [{label:'Close'}];
      if (selectingDestination) {
        layout.append(el('p','Selected file · ' + selected.name,'mb-hint'));
        choices.unshift({label:'Change source',action:() => { selectingDestination = false; renderTransfer(); }});
        choices.push({label:'Review copy',primary:true,action:review});
      } else if (selected && destination) {
        choices.push({label:'Choose destination folder',primary:true,action:() => { selectingDestination = true; renderTransfer(); }});
      }
      const hint = destinations.length ? 'Copy between mounted sample systems.' : 'Mount a writable volume from another system to copy.';
      show('Cross-OS file transfer',hint,choices,layout);
    }

    function review() {
      const sourceVolume = context.volumes.get(source);
      const destinationVolume = context.volumes.get(destination);
      if (!selected || !model.readable(sourceVolume) || !model.writable(destinationVolume)) return;
      const destinationFiles = destinationVolume.files[destinationPath];
      const conflict = destinationFiles.find(item => item.name.toLowerCase() === selected.name.toLowerCase());
      const report = details([
        ['From',sourceVolume.label + ' · ' + displayPath(sourceVolume,joinPath(path,selected.name))],
        ['To',destinationVolume.label + ' · ' + displayPath(destinationVolume,joinPath(destinationPath,selected.name))],
        ['Size',bytes(selected.size)]
      ]);
      const metadata = {file:selected.name,source:sourceVolume.label,destination:destinationVolume.label};
      const choices = [{label:'Back',action:renderTransfer}];
      if (conflict) {
        choices.push({label:'Skip copy',primary:true,action:() => {
          context.history.unshift({...metadata,result:'Skipped · file name already exists'});
          ui.record('Sample copy skipped',selected.name + ' · ' + destinationVolume.label);
          ui.success('Duplicate skipped');
        }});
      } else {
        copyPlan = {destinationFiles,entry:{...selected},metadata};
        choices.push({label:'Copy sample file',primary:true,action:copyFile});
      }
      show(conflict ? 'File already exists' : 'Review file transfer',
        conflict ? 'A file with this name already exists in the destination folder.' : 'Confirm the source and destination before copying.',choices,report);
    }

    function copyFile() {
      const progress = el('progress');
      progress.max = 100;
      progress.value = 0;
      progress.setAttribute('aria-label','Sample copy progress');
      let canceled = false;
      show('Copying sample file',copyPlan.entry.name,[{label:'Cancel copy',action:() => { canceled = true; }}],progress);
      const timer = window.setInterval(() => {
        if (canceled || context !== state || !$('#modal-shade').classList.contains('show') || !progress.isConnected) {
          window.clearInterval(timer);
          return;
        }
        progress.value += 25;
        if (progress.value < 100) return;
        window.clearInterval(timer);
        copyPlan.destinationFiles.push(copyPlan.entry);
        context.history.unshift({...copyPlan.metadata,result:'Copied in preview'});
        ui.record('Sample file copied',copyPlan.metadata.file + ' · ' + copyPlan.metadata.source + ' → ' + copyPlan.metadata.destination);
        ui.success('Sample file copied');
        renderStorage();
        show('Transfer complete',copyPlan.metadata.file + ' · ' + copyPlan.metadata.destination,[
          {label:'Close'},{label:'History',primary:true,action:history}
        ]);
      },105);
    }

    renderTransfer();
  }

  const windowsTools = [
    ['Deploy essentials','Stage bundled frameworks and Windows tools','framework',true],
    ['STA Creator','Prepare startup task configuration','sta',true],
    ['ARM Software','Review Windows on ARM applications','software',false],
    ['Copy Atlas/ReviOS Files','Stage selected files in Windows storage','copy',true],
    ['USB Host Mode','Stage USB Host Mode Control in Windows','usb',true],
    ['Rotation Toggle','Stage QuickRotate in Windows','rotation',true],
    ['Tablet Mode Toggle','Prepare a Windows tablet mode shortcut','tablet',true],
    ['Framework Installers','Stage Windows ARM framework installers','framework',true]
  ];
  function renderTools() {
    const shared = section('Device tools');
    const sharedList = el('div',null,'group mb-stack');
    sharedList.append(cardRow('Partition manager','Inspect shared and per-system volumes','storage',() => {
      show('Partition manager','Read-only sample partition inventory.',undefined,details(
        [...state.volumes.values()].map(volume => [volume.label,volume.fs + ' · ' + model.accessLabel(volume)])
      ));
    }));
    shared.append(sharedList);
    const sections = [shared,bootTools()];
    for (const profile of state.profiles) {
      const title = profile.id === 'hakios' ? 'HakiOS' : profile.family;
      const tools = section(title + ' tools');
      if (profile.family === 'Windows' && state.profiles.filter(p => p.family === 'Windows').length > 1) {
        tools.querySelector('h2').append(el('span',state.volumes.get(profile.volume).label.split(' · ').pop(),'nb-instance'));
      }
      tools.dataset.os = profile.icon;
      tools.querySelector('h2').prepend(icon(profile.icon));
      const list = el('div',null,'group mb-stack');
      if (!profile.verified) {
        list.append(cardRow('Diagnostics',profile.missing,profile.icon,
          () => recovery.pending[profile.id] ? openPort(profile.id) : openProfile(profile.id)));
      } else if (profile.family === 'Windows') {
        for (const [label,hint,glyph,writes] of windowsTools) {
          list.append(cardRow(label,hint,glyph,() => targetedTool(profile,label,writes)));
        }
      } else {
        list.append(cardRow(profile.family === 'Linux' ? 'Distribution information' : 'Installation information',
          profile.version,profile.icon,() => openProfile(profile.id)));
        if (profile.family === 'Android') list.append(cardRow('Multiboot kernel compatibility','Review requirements for this Android ROM','kernel',() => {
          show('Multiboot kernel compatibility',profile.label + ' · ' + profile.version,undefined,details([
            ['Device','Xiaomi Pad 5 · Nabu'],['Current ROM',profile.version],['Boot profiles',state.ready.map(item => item.label).join(' / ')]
          ]));
        }));
      }
      tools.append(list);
      sections.push(tools);
    }
    toolbox.replaceChildren(...sections);
  }
  function targetedTool(profile,label,writes) {
    const volume = state.volumes.get(profile.volume);
    const target = profile.label + ' · ' + volume.label + ' (' + volume.id + ')';
    const writable = model.writable(volume);
    const rows = [['Target installation',target],['Volume access',model.accessLabel(volume)]];
    const actions = [{label:'Close'}];
    if (writes && writable) actions.push({label:'Simulate on this installation',primary:true,action:() => {
      ui.record('Sample ' + label,target);
      ui.success(label + ' simulated');
    }});
    if (writes && !writable && volume.mountable) actions.push({label:'Open Storage',primary:true,action:() => { selectVolume(volume.id); openPage('storage'); }});
    const message = writes ? writable ? 'Review the selected target before simulating this tool.'
      : 'Mount this installation’s writable volume before using this tool.' : 'Sample tool for the selected installation.';
    show(label,message,actions,details(rows));
  }

  function renderHealth() {
    const rows = [
      ['Boot profiles',state.ready.length + ' verified of ' + state.profiles.length + ' detected',state.profiles.length === state.ready.length && !state.scenario.partial],
      ['Root access','Sample root session available',true],
      ['Partition identity','System volumes and one shared EFI partition',true],
      ['Filesystem access',[...state.volumes.values()].filter(model.readable).length + ' readable sample volumes',true],
      ['Boot entries','Verified targets have matched boot entries',true],
      ['UEFI compatibility','Checked for eligible Nabu profiles in this sample',true],
      ['Boot backup',recovery.currentBackup(state,state.running.id) ? 'Current boot source has a verified sample backup'
        : recovery.pending[state.running.id] ? 'Backup support pending for ' + state.running.label
        : 'No verified sample backup for the current boot source',Boolean(recovery.currentBackup(state,state.running.id))]
    ];
    const complete = scan.count === rows.length;
    const card = el('div',null,'group mb-health-card');
    const head = el('div',null,'mb-health-head');
    const ring = el('span',null,'mb-health-ring');
    ring.setAttribute('role','progressbar');
    ring.setAttribute('aria-label','Check progress');
    ring.setAttribute('aria-valuemax',rows.length);
    ring.setAttribute('aria-valuenow',scan.count);
    ring.style.setProperty('--progress',100 * scan.count / rows.length + '%');
    ring.append(complete ? icon('check',{variant:'filled'})
      : scan.count || scan.running ? el('span',scan.count + '/' + rows.length) : icon('pulse'));
    const summary = el('div',null,'mb-health-copy');
    const issues = rows.filter(row => !row[2]).length;
    const result = issues ? issues + (issues === 1 ? ' item needs review' : ' items need review') : 'All checks passed';
    const title = el('strong',complete ? result : scan.running ? 'Checking readiness…' : 'Check readiness');
    if (complete && issues) {
      ring.replaceChildren(icon('health-review',{size:20,variant:'filled'}));
      ring.classList.add('needs-review');
    }
    title.setAttribute('role','status');
    summary.append(title,el('p',complete ? (rows.length - issues) + ' of ' + rows.length + ' checks passed.' :
      'Verify boot profiles, root, partition access, UEFI and boot backups before switching.','mb-hint'));
    const run = button(complete ? 'Run again' : scan.running ? 'Checking…' : 'Run sample scan',() => {
      const current = scan = {count:0,running:true};
      renderHealth();
      const timer = window.setInterval(() => {
        if (scan !== current) return window.clearInterval(timer);
        current.count++;
        if (current.count === rows.length) {
          current.running = false;
          window.clearInterval(timer);
          ui.record('Sample health check complete',state.ready.length + ' ready · ' + state.running.label);
        }
        renderHealth();
        if (!current.running && document.activeElement === document.body && $('#page-home').classList.contains('current')) {
          const repeat = $('.mb-health .mb-primary');
          if (repeat && repeat.getBoundingClientRect().top < innerHeight && repeat.getBoundingClientRect().bottom > 0) {
            repeat.focus({preventScroll:true});
            healthPanel.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
          }
        }
      },130);
    },'mb-primary');
    run.disabled = scan.running;
    head.append(ring,summary,run);
    card.append(head);
    if (scan.count) {
      const group = el('div',null,'mb-health-results');
      const results = rows.slice(0,scan.count);
      if (complete) results.sort((a,b) => Number(a[2]) - Number(b[2]));
      for (const [name,description,passed] of results) {
        const row = cardRow(name,description,passed ? 'health-passed' : 'health-review',null,{size:20,variant:'filled'});
        row.classList.add(passed ? 'mb-health-passed' : 'mb-health-review');
        row.append(badge(passed ? 'Passed' : 'Review',passed ? 'mb-good' : 'mb-warn'));
        if (complete && !passed) {
          const backups = name === 'Boot backup';
          const action = button(backups ? 'Boot backups' : 'Boot Manager',
            backups ? openBackups : () => openPage('boot'),'mb-link');
          row.querySelector('.mb-row-copy').append(action);
        }
        group.append(row);
      }
      card.append(group);
    }
    const previous = healthPanel.querySelector('.mb-health-card');
    if (previous) previous.replaceWith(card);
    else healthPanel.append(card);
  }

  initialize();
})();
