(() => {
  'use strict';
  const host = window.WoaDevice;
  const ui = window.WOAHostUI;
  if (!host?.hosted || !ui) return;

  const upstream = 'https://github.com/erdilS/Port-Windows-11-Xiaomi-Pad-5/releases';
  function displayPath(side, path) {
    return side === 'windows' ? 'C:\\' + path.replaceAll('/', '\\') : 'Android:/' + path;
  }
  let copying = false;
  function element(tag, value, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value != null) node.textContent = value;
    return node;
  }
  function button(label, action, className = 'text-button') {
    const node = element('button', label, className);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  function panel(title, detail, load, choices, layout) {
    ui.showDialog(title, detail, choices, false, layout);
    const content = element('div', null, 'suite-panel');
    document.querySelector('#modal-shade .dialog-extras').append(content);
    if (load) load(content);
    return content;
  }
  function detailList(container, values) {
    const list = element('dl', null, 'suite-details');
    for (const [label, value] of values) {
      list.append(element('dt', label), element('dd', value || 'Unknown'));
    }
    container.append(list);
  }
  function card(container, title, detail) {
    const row = element('section', null, 'suite-card');
    row.append(element('h3', title));
    if (detail) row.append(element('p', detail));
    container.append(row);
    return row;
  }
  function bytes(value) {
    if (!Number.isFinite(value) || value < 0) return 'Unknown';
    const level = value < 1024 ? 0 : Math.min(4, Math.floor(Math.log(value) / Math.log(1024)));
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: level ? 1 : 0 }).format(value / (1024 ** level))
      + ' ' + ['B', 'KiB', 'MiB', 'GiB', 'TiB'][level];
  }
  function date(value) {
    const time = new Date(value);
    return Number.isNaN(time.valueOf()) ? 'Unknown' : time.toLocaleString();
  }
  async function request(action, args) {
    const result = await host.request('suite_' + action, args);
    if (result?.ok !== true) throw new Error(result?.message || 'The device operation failed.');
    return result;
  }
  function live(node) {
    return node.isConnected && document.querySelector('#modal-shade')?.classList.contains('show');
  }
  async function load(container, action, args, render) {
    const status = element('p', 'Checking device…', 'suite-status');
    status.setAttribute('role', 'status');
    container.replaceChildren(status);
    try {
      const result = await request(action, args);
      if (live(container)) { container.replaceChildren(); render(result); }
    } catch (error) {
      if (live(container)) {
        status.textContent = error.message;
        container.append(button('Retry', () => load(container, action, args, render)));
      }
    }
  }

  const devicePage = document.querySelector('#page-home');
  const windowsCard = element('section', null, 'device-windows-info');
  windowsCard.setAttribute('aria-labelledby','device-windows-heading');
  const windowsHeading = element('h2','Windows system information','section-heading');
  windowsHeading.id = 'device-windows-heading';
  const windowsHeader = element('div',null,'device-windows-header');
  const readButton = button('Retry Windows version',readWindows);
  const storageButton = element('button','Open Storage','text-button');
  storageButton.type = 'button';
  storageButton.dataset.nav = 'storage';
  windowsHeader.append(windowsHeading,storageButton,readButton);
  const windowsStatus = element('p',null,'device-windows-status');
  windowsStatus.setAttribute('role','status');
  const windowsFields = element('div');
  windowsCard.append(windowsHeader,windowsStatus,windowsFields);
  devicePage.querySelector('.device-card').append(windowsCard);
  let volume = '', pending = false, infoGeneration = 0;

  function updateWindowsCard() {
    const data = host.snapshot;
    const current = host.rootGranted && data?.mounted ? data.windowsMountLocation || data.mountPath || 'Windows' : '';
    storageButton.hidden = Boolean(current);
    if (current === volume && current) return;
    if (current !== volume) {
      volume = current;
      infoGeneration++;
      pending = false;
      windowsFields.replaceChildren();
    }
    readButton.hidden = true;
    if (volume) readWindows();
    else {
      const message = data?.windowsMountNotice || 'Mount Windows from Storage to read its system information.';
      if (windowsStatus.textContent !== message) windowsStatus.textContent = message;
    }
  }

  async function readWindows() {
    if (!volume || pending) return;
    const current = ++infoGeneration;
    pending = readButton.hidden = true;
    windowsStatus.textContent = 'Reading the Windows registry…';
    try {
      const data = await request('windows');
      if (current !== infoGeneration) return;
      windowsStatus.textContent = data.installation;
      windowsFields.replaceChildren();
      if (data.build || data.product || data.edition) {
        detailList(windowsFields, [['Product',data.product],['Edition',data.edition],['Version',data.version],
          ['Build',data.build],['Architecture',data.architecture],['Installation type',data.installationType]]);
        if (data.pendingLogs) windowsFields.append(element('p','The registry has pending transaction logs. Shut down Windows fully to refresh these values.'));
      }
    } catch (error) {
      if (current === infoGeneration) {
        windowsStatus.textContent = error.message;
        readButton.hidden = false;
      }
    } finally {
      if (current === infoGeneration) pending = false;
    }
  }
  window.addEventListener('woa:devicechange',updateWindowsCard);
  updateWindowsCard();

  function partitions() {
    panel('Partition manager', 'Inspect the detected partitions.', container => {
      load(container, 'partitions', {}, data => {
        for (const row of data.partitions || []) {
          const part = card(container, row.role, row.label + ' · ' + row.block);
          detailList(part, [['Filesystem', row.filesystem], ['Capacity', bytes(row.capacity)],
            ['Mount', row.mount ? row.mount + (row.readOnly ? ' (read-only)' : '') : 'Unmounted'],
            ['Used', bytes(row.used)], ['Free', bytes(row.free)]]);
        }
        if (data.missing?.length) container.append(element('p', 'Undetected labels: ' + data.missing.join(', ')));
        container.append(element('p', 'Used and free space are available for mounted filesystems.'));
      });
    });
  }

  function history(returnTo) {
    panel('Transfer history', 'Recent completed file copies.', container => {
      load(container, 'history', {}, data => {
        if (!data.history?.length) container.append(element('p', 'No transfers recorded.'));
        for (const row of data.history || []) {
          const entry = card(container, row.name, row.from + ' → ' + row.to);
          entry.append(element('p', bytes(row.bytes) + ' · ' + date(row.date)));
        }
      });
    }, [{label:'Back', action:returnTo}, {label:'Close'}]);
  }

  function explorer(windowsSource) {
    const opposite = side => side === 'windows' ? 'android' : 'windows';
    const labels = {windows:'Windows', android:'Android'};
    const folders = {windows:'', android:''};
    let fromSide = 'windows';
    let selected = windowsSource ? {...windowsSource, side:fromSide} : null;
    if (selected) folders.windows = selected.path.split('/').slice(0,-1).join('/');
    let query = '', offset = 0, view = 0;
    const pendingListings = new Map();

    function show() {
      const container = panel('Cross-OS file transfer', window.WOAPreview
        ? 'Preview with sample files.' : 'Copy files between Windows and Android.',
        null, [{label:'Close'}], 'transfer');
      const direction = element('div',null,'transfer-direction');
      direction.setAttribute('role','group');
      direction.setAttribute('aria-label','Transfer direction');
      const directions = ['windows','android'].map(side => {
        const control = button(labels[side] + ' → ' + labels[opposite(side)], () => {
          if (fromSide === side) return;
          fromSide = side;
          selected = null;
          changeFolder(folders[side]);
        });
        direction.append(control);
        return [side,control];
      });
      const heading = element('h3',null,'transfer-heading');
      heading.tabIndex = -1;
      const path = element('p',null,'suite-path transfer-path');
      path.dir = 'ltr';
      const actions = element('div', null, 'suite-actions transfer-actions');
      const up = button('Up one folder', () => changeFolder(folder().split('/').slice(0,-1).join('/')));
      const changeSource = button('Change file', () => { selected = null; changeFolder(folders[fromSide]); });
      const newFolder = button('New folder', () => edit());
      actions.append(up,button('History', () => history(show)),changeSource,newFolder);
      const form = element('form',null,'transfer-search');
      const search = element('input');
      search.type = 'search';
      search.placeholder = 'Search this folder';
      search.setAttribute('aria-label','Search this folder');
      search.maxLength = 120;
      const find = element('button','Search','text-button');
      find.type = 'submit';
      form.append(search, find);
      form.addEventListener('submit', event => {
        event.preventDefault();
        const term = search.value.trim();
        if (query === term) return;
        query = term;
        offset = 0;
        repaint();
      });
      search.addEventListener('search', () => {
        if (!search.value && query) form.requestSubmit();
      });
      const picked = element('div',null,'transfer-selection');
      const contents = element('div',null,'transfer-files');
      contents.setAttribute('role','region');
      contents.setAttribute('aria-label','Transfer files and folders');
      contents.tabIndex = 0;
      container.append(direction,heading,path,actions,form,picked,contents);

      const side = () => selected ? opposite(fromSide) : fromSide;
      const folder = () => folders[side()];
      function changeFolder(next) {
        folders[side()] = next;
        query = '';
        offset = 0;
        repaint();
      }
      function repaint() {
        const requestSide = side(), requestPath = folder();
        const currentView = ++view;
        const androidRoot = requestSide === 'android' && !requestPath;
        const readOnly = requestSide === 'windows' && host.snapshot?.windowsMountReadOnly;
        const mountRequired = requestSide === 'windows' && host.snapshot?.mounted !== true;
        directions.forEach(([source, control]) => control.setAttribute('aria-pressed',String(source === fromSide)));
        heading.textContent = selected ? 'Choose destination folder' : 'Choose source file';
        path.textContent = displayPath(requestSide,requestPath);
        up.disabled = !requestPath;
        changeSource.hidden = !selected;
        newFolder.hidden = !selected;
        newFolder.disabled = androidRoot || readOnly || mountRequired || copying;
        form.hidden = androidRoot;
        if (search.value !== query) search.value = query;
        picked.replaceChildren();
        picked.hidden = !selected;
        if (selected) {
          const copy = button('Copy here', () => {
            const source = selected;
            const destination = {side:requestSide,path:requestPath};
            ui.showDialog('Copy file', source.name + '\n' + path.textContent, [
              {label:'Cancel',action:show},
              {label:'Copy',primary:true,action:() => transfer(source,destination,show,() => {
                selected = null;
                query = '';
                offset = 0;
              })}
            ], false, 'toolbox');
          },'transfer-primary');
          copy.disabled = androidRoot || readOnly || mountRequired || copying;
          picked.append(element('strong',selected.name),copy);
          if (readOnly) picked.append(element('p','Windows is mounted read-only.'));
          else if (mountRequired) picked.append(element('p','Mount Windows from Storage to copy here.'));
          else if (androidRoot) picked.append(element('p','Choose an Android folder to copy here.'));
        }
        const key = JSON.stringify([requestSide,requestPath,query,offset]);
        const loading = element('p','Loading files…','transfer-list-status');
        loading.setAttribute('role','status');
        contents.setAttribute('aria-busy','true');
        contents.replaceChildren(loading);
        contents.scrollTop = 0;
        if (!pendingListings.has(key)) {
          pendingListings.set(key,request('files',{side:requestSide,path:requestPath,search:query,offset,metadata:!selected})
            .finally(() => pendingListings.delete(key)));
        }
        pendingListings.get(key).then(data => {
          if (!live(contents) || view !== currentView) return;
          contents.removeAttribute('aria-busy');
          const rows = document.createDocumentFragment();
          for (const entry of data.entries) {
            if (selected && !entry.directory) continue;
            const row = element('div',null,'transfer-file');
            if (entry.directory) {
              row.append(button(entry.name, () => changeFolder(entry.path),'transfer-folder'));
            } else {
              row.append(element('span',entry.name,'transfer-name'));
              if (Number.isFinite(entry.bytes)) row.append(element('small',bytes(entry.bytes),'transfer-size'));
              const select = button('Select', () => {
                selected = {...entry, side:requestSide};
                changeFolder(folders[side()]);
                heading.focus({preventScroll:true});
              });
              select.setAttribute('aria-label','Select ' + entry.name);
              select.disabled = copying;
              row.append(select);
            }
            rows.append(row);
          }
          if (!rows.childElementCount) rows.append(element('p',query ? 'No matching items.' : selected ? 'No subfolders.' : 'This folder is empty.','transfer-list-status'));
          if (data.limited || offset) {
            const pages = element('div',null,'transfer-actions');
            if (offset) pages.append(button('Previous',() => { offset = Math.max(0,offset - 200); repaint(); }));
            if (data.limited) pages.append(button('Next',() => { offset = data.nextOffset; repaint(); }));
            rows.append(pages);
          }
          if (data.truncated) rows.append(element('p','The result limit was reached. Try a narrower search.','transfer-list-status'));
          contents.replaceChildren(rows);
        }).catch(error => {
          if (!live(contents) || view !== currentView) return;
          contents.removeAttribute('aria-busy');
          loading.textContent = error.message;
          contents.append(button('Retry',repaint));
        });
      }

      function edit() {
        const destination = {side:side(),path:folder()};
        ui.showDialog('New folder', path.textContent, [
          {label:'Cancel',action:show},
          {label:'Create',primary:true,keepOpen:true,action:submit}
        ],false,'toolbox');
        const input = element('input');
        input.setAttribute('aria-label','Folder name');
        input.maxLength = 240;
        const feedback = element('p');
        feedback.setAttribute('role','status');
        document.querySelector('.dialog-extras').append(input,feedback);
        input.addEventListener('keydown', event => { if (event.key === 'Enter') submit(); });
        let saving = false;
        async function submit() {
          if (saving) return;
          const name = input.value.trim();
          if (!name) { feedback.textContent = 'Enter a name.'; return; }
          saving = true;
          const submitButton = document.querySelector('.dialog-buttons .primary');
          submitButton.disabled = true;
          feedback.textContent = 'Saving…';
          try {
            await request('mkdir',{...destination,name,confirmed:true});
            if (live(input)) show();
            ui.success('Folder created');
          } catch (error) {
            if (live(input)) { feedback.textContent = error.message; submitButton.disabled = false; }
          } finally { saving = false; }
        }
      }
      repaint();
    }
    show();
  }

  async function transfer(source, destination, back, complete) {
    if (copying) return;
    copying = true;
    const job = Array.from(crypto.getRandomValues(new Uint8Array(8)), number => number.toString(16).padStart(2, '0')).join('');
    const container = panel('Copying file', source.name, null, [{label:'Close'}], 'transfer-progress');
    const progress = element('progress');
    progress.setAttribute('aria-label', 'Copy progress');
    const status = element('p', 'Preparing copy…', 'suite-status');
    status.setAttribute('role', 'status');
    container.append(progress, status);
    let active = true;
    let timer;
    async function poll() {
      if (!active || !live(container)) return;
      try {
        const result = await request('progress', {job});
        if (!active) return;
        if (result.id === job && result.total > 0) {
          progress.max = result.total;
          progress.value = result.copied;
          const label = result.copied >= result.total ? 'Verifying copy…' : bytes(result.copied) + ' of ' + bytes(result.total);
          if (status.textContent !== label) status.textContent = label;
        }
      } catch { /* Progress can recover on the next poll. */ }
      finally { if (active) timer = setTimeout(poll, 450); }
    }
    timer = setTimeout(poll, 300);
    try {
      const data = await request('copy', {job, fromSide:source.side,toSide:destination.side,
        from:source.path,to:destination.path,confirmed:true});
      complete();
      const message = data.duplicate ? 'An identical file already exists.' : bytes(data.bytes) + (window.WOAPreview ? ' copied in the preview.' : ' copied and verified.')
        + (data.historySaved === false ? ' Transfer history could not be saved.' : '');
      if (live(container)) panel('Copy complete', message, null, [{label:'Back to files', action:back}, {label:'Close'}]);
      if (!data.duplicate) ui.success(message);
      else if (!live(container)) ui.toast(message);
    } catch (error) {
      if (live(container)) panel('Copy failed', error.message, null, [{label:'Back to files', action:back}, {label:'Close'}]);
      else ui.toast(error.message);
    } finally {
      active = false;
      clearTimeout(timer);
      copying = false;
    }
  }

  const readiness = element('section', null, 'system-health');
  readiness.id = 'system-health';
  const healthHeading = element('h2', 'System health check', 'section-heading');
  healthHeading.id = 'system-health-heading';
  readiness.setAttribute('aria-labelledby', healthHeading.id);
  const healthCard = element('div', null, 'system-health-card');
  const healthSummary = element('div', null, 'system-health-summary');
  const runScan = button(window.WOAPreview ? 'Run sample scan' : 'Run scan', scan, 'system-health-run');
  const pulse = element('div',null,'system-health-pulse');
  pulse.setAttribute('role','progressbar');
  pulse.setAttribute('aria-label','Health check progress');
  pulse.innerHTML = `<svg class="system-health-ring" viewBox="0 0 112 112" aria-hidden="true">
    <defs><linearGradient id="health-material-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0" stop-color="currentColor"/>
      <stop offset="1" class="system-health-shift" stop-color="currentColor"/>
    </linearGradient></defs>
    <circle class="system-health-track" cx="56" cy="56" r="49"/>
    <circle class="system-health-fill" pathLength="100" cx="56" cy="56" r="49"/>
  </svg>`;
  const pulseIcon = element('span',null,'system-health-icon');
  pulseIcon.setAttribute('aria-hidden','true');
  pulseIcon.innerHTML = '<svg viewBox="0 0 24 24" focusable="false"><path d="M2 12h5l3-8 4 16 3-8h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const progressValue = element('span',null,'system-health-count');
  progressValue.setAttribute('aria-hidden','true');
  const completeIcon = element('span',null,'system-health-icon system-health-complete');
  completeIcon.setAttribute('aria-hidden','true');
  completeIcon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" focusable="false"><path pathLength="1" d="m5 12 4.5 4.5L19 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  completeIcon.hidden = true;
  pulse.append(pulseIcon,progressValue,completeIcon);

  let completionTimer;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function showScanComplete(total) {
    if (!total) return;
    const reveal = () => {
      completeIcon.hidden = false;
      pulse.classList.add('complete');
      pulse.setAttribute('aria-valuetext',total + ' of ' + total + ' checks completed');
    };
    if (motion.matches) reveal();
    else completionTimer = setTimeout(reveal, 240);
  }

  function paintScanProgress(completed, total) {
    const pending = completed == null;
    const idle = completed === 0 && !total;
    const percent = total ? Math.round(100 * Math.min(completed,total) / total) : 0;
    pulse.classList.toggle('indeterminate', pending);
    if (pending) pulse.removeAttribute('aria-valuenow');
    else pulse.setAttribute('aria-valuenow',String(percent));
    if (total) pulse.setAttribute('aria-valuetext',completed + '/' + total);
    else pulse.removeAttribute('aria-valuetext');
    pulse.style.setProperty('--remaining',String(100 - (pending ? 25 : percent)));
    pulseIcon.hidden = !idle;
    progressValue.hidden = idle;
    progressValue.textContent = pending ? '…' : total ? completed + '/' + total : '';
  }

  paintScanProgress(0);
  const healthCopy = element('div',null,'system-health-copy');
  const healthTitle = element('h3','Check readiness');
  const healthDescription = element('p','verify windows partition, root, NTFS access, UEFI image and boot backup before switching','system-health-muted');
  const healthMessage = element('p',null,'system-health-muted system-health-feedback');
  healthMessage.hidden = true;
  healthMessage.setAttribute('role','status');
  healthCopy.append(healthTitle,healthDescription,healthMessage);
  healthSummary.append(pulse,healthCopy,runScan);
  const scanRows = element('ul', null, 'system-health-results');
  scanRows.hidden = true;
  healthCard.append(healthSummary,scanRows);
  readiness.append(healthHeading,healthCard);
  devicePage.querySelector('.device-secondary-grid').before(readiness);

  function appendCheck(check) {
    const row = element('li', null, 'system-health-row');
    const line = element('div',null,'system-health-row-body');
    const copy = element('div');
    copy.append(element('strong', check.label), element('p', check.message));
    const label = {pass:'Passed', warning:'Review', error:'Failed', sample:'Sample', unknown:'Unknown'};
    const state = element('span', label[check.state] || 'Unknown', 'system-health-chip');
    state.dataset.state = check.state;
    line.append(copy,state);
    row.append(line);
    scanRows.hidden = false;
    scanRows.append(row);
  }

  async function scan() {
    if (runScan.disabled) return;
    const preview = Boolean(window.WOAPreview);
    clearTimeout(completionTimer);
    completeIcon.hidden = true;
    pulse.classList.remove('complete');
    runScan.disabled = true;
    runScan.textContent = 'Scanning…';
    scanRows.hidden = true;
    scanRows.replaceChildren();
    readiness.setAttribute('aria-busy','true');
    healthTitle.textContent = preview ? 'Running sample checks…' : 'Checking device…';
    healthMessage.hidden = true;
    paintScanProgress(null);
    const job = Array.from(crypto.getRandomValues(new Uint8Array(8)), value => value.toString(16).padStart(2,'0')).join('');
    let active = true, rendered = 0, expected = 7, timer;
    function appendChecks(checks) {
      if (!Array.isArray(checks)) return;
      for (; rendered < checks.length; rendered++) appendCheck(checks[rendered]);
    }
    async function poll() {
      try {
        const progress = await request('health_progress',{job});
        if (active && progress.job === job && progress.total > 0) {
          expected = progress.total;
          appendChecks(progress.checks);
          paintScanProgress(progress.completed,expected);
        }
      } catch { /* The completed result can still arrive independently. */ }
      finally { if (active) timer = setTimeout(poll,120); }
    }
    timer = setTimeout(poll,80);
    try {
      const data = await request('health',{job});
      appendChecks(data.checks);
      healthTitle.textContent = 'Scan complete';
      healthMessage.textContent = preview ? 'Sample scan complete'
        : data.ready ? (data.checks.some(check => check.state === 'warning') ? 'Review warnings' : 'Checks passed')
        : 'Resolve failed checks before rebooting to Windows.';
      paintScanProgress(data.checks.length,expected);
      if (data.checks.length === expected) showScanComplete(expected);
      ui.success(preview ? 'Sample scan complete' : 'Health check complete');
    } catch (error) {
      if (!rendered) paintScanProgress(0);
      healthTitle.textContent = 'Health check unavailable';
      healthMessage.textContent = error.message;
    } finally {
      active = false;
      clearTimeout(timer);
      readiness.removeAttribute('aria-busy');
      runScan.disabled = false;
      runScan.textContent = 'Run again';
      healthMessage.hidden = false;
    }
  }

  function backups() {
    function create() {
      ui.showDialog('Back up Android boot image', 'Archive the active Android boot image with ROM, slot, date, and SHA-256 metadata.', [
        {label:'Cancel', action:backups},
        {label:'Create backup', primary:true, action:() => {
          panel('Boot image backup', 'Keep Naboot open until verification finishes.', target => {
            load(target, 'backup_create', {confirmed:true}, data => {
              ui.success('Backup verified');
              card(target, 'Backup verified', data.backup.rom + ' · ' + date(data.backup.date));
              target.append(button('View backups', backups));
            });
          });
        }}
      ]);
    }
    panel('Boot image backup manager', 'Manage dated Android boot backups.', container => {
      load(container, 'backups', {}, data => {
        container.append(button('Create backup', create));
        if (!data.backups.length) container.append(element('p', 'No dated backups. Current ROM: ' + data.rom));
        if (data.legacy) container.append(element('p', 'An older shared backup is also present. Its ROM and checksum are unknown.'));
        for (const backup of data.backups) {
          const row = card(container, date(backup.date), backup.rom + ' · Android ' + backup.android + ' · Slot ' + backup.slot);
          if (backup.outdated) row.append(element('p', 'Outdated for the current ROM.', 'suite-warning'));
          if (backup.differentSlot) row.append(element('p', 'Created for another slot.', 'suite-warning'));
          detailList(row, [['Size', bytes(backup.size)], ['ROM fingerprint', backup.fingerprint], ['SHA-256', backup.sha256]]);
          const feedback = element('p');
          feedback.setAttribute('role', 'status');
          const verify = button('Verify SHA-256', async () => {
            verify.disabled = true;
            feedback.textContent = 'Verifying…';
            try {
              const result = await request('backup_verify', {id:backup.id});
              feedback.textContent = result.verified ? 'Integrity verified.' : 'SHA-256 or file size mismatch.';
              if (result.verified) ui.success('Integrity verified.');
            } catch (error) { feedback.textContent = error.message; }
            finally { verify.disabled = false; }
          });
          row.append(verify, feedback);
        }
      });
    });
  }

  function uefi() {
    panel('UEFI manager', 'Inspect selected images and Xiaomi Pad 5 firmware releases.', container => {
      const artwork = document.querySelector('#modal-shade .dialog-icon');
      artwork.hidden = false;
      artwork.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><use href="#fluent-uefi-regular"/></svg>';
      load(container, 'uefi', {}, data => {
        for (const [label, image] of [['Primary', data.primary], ['Backup', data.secondary]]) {
          const row = card(container, label + ' · ' + image.name, image.notes);
          if (image.sha256) detailList(row, [['Version', image.version], ['Size', bytes(image.size)],
            ['SHA-256', image.sha256], ['Compatibility', image.known && image.compatible ? 'Verified nabu release'
              : image.compatible ? 'UEFI format detected, device compatibility unverified' : 'Image failed checks']]);
        }
        const included = card(container, 'Included releases');
        for (const asset of data.bundled) included.append(element('p', asset.version + ' · ' + asset.notes));
        const updates = element('div');
        const update = button('Check upstream releases', () => {
          load(updates, 'uefi_updates', {}, result => {
            if (!result.updates.length) updates.append(element('p', 'No matching nabu firmware releases found.'));
            for (const asset of result.updates) card(updates, asset.name,
              asset.release + ' · ' + bytes(asset.size) + ' · ' + (asset.included ? 'Included in this APK' : 'Compatibility review required'));
            updates.append(button('Open upstream release notes', () => host.request('open_url', {url:upstream}).catch(error => ui.toast(error.message))));
          });
        });
        container.append(update, updates);
        if (data.primary.known && data.primary.compatible && host.snapshot?.bootloader?.canFlash) {
          container.append(button('Review boot options', () => {
            ui.closeModal();
            document.querySelector('#boot-launcher').click();
          }));
        }
      });
    });
  }

  window.WOADualBoot = Object.freeze({
    openTransfer: () => explorer(),
    copyWindowsFile: explorer
  });

  const partitionSummary = document.querySelector('#windows-partition-details');
  partitionSummary.querySelector('.partition-card-footer').append(button('Inspect partitions',partitions));

  const bootTools = element('section',null,'suite-section');
  bootTools.append(element('h2','Dual boot tools','section-heading'));
  const group = element('div',null,'group');
  for (const [name,hint,open] of [
    ['Boot image backup manager','Create and verify dated Android boot backups',backups],
    ['UEFI manager','Review selected firmware, compatibility, and releases',uefi]
  ]) {
    const entry = button('',open,'action-row suite-entry');
    const copy = element('span',null,'row-copy');
    copy.append(element('strong',name),element('small',hint));
    if (open === uefi) {
      const artwork = element('span',null,'row-icon');
      artwork.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><use href="#fluent-uefi-regular"/></svg>';
      entry.append(artwork);
    }
    entry.append(copy);
    group.append(entry);
  }
  bootTools.append(group);
  document.querySelector('#page-boot .page-heading').after(bootTools);
})();
