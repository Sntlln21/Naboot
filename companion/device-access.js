/* Hardware state is ephemeral and comes only from the bundled Android host. */
(() => {
  'use strict';
  const hosted = location.origin === 'https://woa.local' && typeof window.WoaAndroid?.postMessage === 'function';
  const pending = new Map();
  const session = Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => byte.toString(16).padStart(2,'0')).join('');
  let snapshot = null, sequence = 0, refreshing = null, accessEpoch = 0;
  let materialPalette = null, materialAppearance = null, materialSignature = '';
  const materialRoles = ['bg','surface','ink','muted','edge','strongedge','iconbg',
    'accent','accent-hover','on-accent','accent-soft','selection-fill','selection-ink'];
  function readMaterialPalette(value) {
    if (!value) return null;
    const themes = ['light','dark'].map(theme => [
      theme,Object.fromEntries(materialRoles.filter(role => {
        const color = value[theme]?.[role];
        return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);
      }).map(role => [role,value[theme][role]]))
    ]);
    return themes.every(([,colors]) => colors.accent) ? Object.fromEntries(themes) : null;
  }
  const allowed = new Set(['pick_uefi','use_bundled_uefi','use_device_uefi','export_json','open_url','file_access','status','configure','mount','unmount','boot_windows','boot_android','reboot_recovery','reboot_fastboot','power_off','tool_essentials','tool_sta','tool_kernel','tool_software','tool_atlas','tool_usb','tool_rotation','tool_tablet','tool_frameworks','haptic']);
  for (const action of ['prepare_quickboot','windows','files','file_info','partitions','copy','progress','history','mkdir','rename','health','health_progress',
    'backups','backup_create','backup_verify','uefi','uefi_updates','vitals']) allowed.add('suite_' + action);
  function notify() { window.dispatchEvent(new Event('woa:devicechange')); }
  function clear() { snapshot = null; accessEpoch++; notify(); }
  function request(action, args = {}) {
    if (!hosted || !allowed.has(action)) return Promise.reject(new Error('Open the Android app to access your device.'));
    return new Promise((resolve, reject) => {
      const id = 'device-' + session + '-' + (++sequence);
      // Root managers can wait for permission on each of the two native sessions.
      const timeout = action === 'status' ? 90000 : action === 'suite_copy' ? 3600000 : action === 'suite_health_progress' ? 2000 : action === 'suite_vitals' ? 5000 : 600000;
      const timer = setTimeout(() => { pending.delete(id); if (!['suite_health_progress','suite_vitals'].includes(action)) clear(); reject(new Error('Device not connected')); }, timeout);
      pending.set(id, { resolve, reject, timer });
      try { window.WoaAndroid.postMessage(JSON.stringify({ id, action, args })); }
      catch (error) { clearTimeout(timer); pending.delete(id); clear(); reject(error); }
    });
  }
  function normalize(value) {
    if (!value || value.ok !== true || typeof value.rootGranted !== 'boolean' || typeof value.deviceSupported !== 'boolean') throw new Error('Device not connected');
    for (const key of ['actions','supportedSettings']) if (value[key] != null && (!Array.isArray(value[key]) || !value[key].every(item => typeof item === 'string'))) throw new Error('Device not connected');
    if (value.settings != null && (typeof value.settings !== 'object' || Array.isArray(value.settings) || !Object.entries(value.settings).every(([key,item]) => typeof item === 'boolean' || (['theme','language','startOn'].includes(key) && typeof item === 'string')))) throw new Error('Device not connected');
    if (value.storagePermission != null && typeof value.storagePermission !== 'boolean') throw new Error('Device not connected');
    for (const key of ['toolsReady','mountReady']) if (value[key] != null && typeof value[key] !== 'boolean') throw new Error('Device not connected');
    for (const key of ['rootMessage','toolsMessage','mountMessage']) if (value[key] != null && typeof value[key] !== 'string') throw new Error('Device not connected');
    if (value.bootloader != null && (typeof value.bootloader !== 'object' || !['unlocked','locked','unknown','conflict'].includes(value.bootloader.state) || typeof value.bootloader.summary !== 'string' || typeof value.bootloader.diagnostics !== 'string' || typeof value.bootloader.canFlash !== 'boolean')) throw new Error('Device not connected');
    const text = (field, limit) => typeof field === 'string' && field.length <= limit;
    if (value.primaryImage != null && (typeof value.primaryImage !== 'object' || Array.isArray(value.primaryImage) || !['device','imported'].includes(value.primaryImage.source) || typeof value.primaryImage.ready !== 'boolean' || !text(value.primaryImage.name,256) || !text(value.primaryImage.path,4096) || !text(value.primaryImage.message,4096))) throw new Error('Device not connected');
    if (value.bootAttempt != null && (typeof value.bootAttempt !== 'object' || Array.isArray(value.bootAttempt) || !text(value.bootAttempt.summary,4096) || !text(value.bootAttempt.diagnostics,32768))) throw new Error('Device not connected');
    if (value.mounted != null && typeof value.mounted !== 'boolean') throw new Error('Device not connected');
    return Object.freeze({...value, actions:Object.freeze((value.actions || []).filter(action => allowed.has(action))), supportedSettings:Object.freeze([...(value.supportedSettings || [])]), settings:Object.freeze({...value.settings})});
  }
  async function refresh() {
    if (!hosted) { if (snapshot) clear(); return null; }
    if (refreshing) return refreshing;
    const epoch = accessEpoch;
    refreshing = request('status').then(value => {
      if (epoch !== accessEpoch) return null;
      snapshot = normalize(value);
      return snapshot;
    }).catch(() => {
      snapshot = null;
      accessEpoch++;
      return null;
    }).finally(() => { refreshing = null; notify(); });
    notify();
    return refreshing;
  }
  function updateSettings(changes) {
    if (!snapshot || !changes) return;
    snapshot = normalize({...snapshot, settings:{...snapshot.settings,...changes}});
    notify();
  }
  let preparingQuickboot;
  function prepareQuickboot() {
    if (snapshot?.quickBootReady !== true || snapshot.operationBusy || preparingQuickboot) return;
    preparingQuickboot = request('suite_prepare_quickboot').catch(() => {}).finally(() => { preparingQuickboot = null; });
  }
  let startup;
  const ready = () => startup;
  window.WoaDevice = Object.freeze({ get hosted() { return hosted; }, get checking() { return refreshing !== null; }, get snapshot() { return snapshot; }, get rootGranted() { return snapshot?.rootGranted === true && snapshot?.deviceSupported === true; }, get materialPalette() { return materialPalette; }, get materialAppearance() { return materialAppearance; }, request, refresh, ready, updateSettings, prepareQuickboot });
  if (hosted) {
    window.WOANative = {
      receive(id, response) {
        const item = pending.get(id); if (!item) return;
        clearTimeout(item.timer); pending.delete(id);
        if (!response || typeof response !== 'object') { clear(); item.reject(new Error('Device not connected')); }
        else {
          if (response.ok === false && (['DEVICE_ACCESS','ROOT_DENIED'].includes(response.code) || /root.{0,30}(denied|not granted|revoked)/i.test(response.message || ''))) clear();
          item.resolve(response);
        }
      },
      onResume(openBoot = false, openMount = false, confirmTileBoot = false) {
        if (confirmTileBoot === true) {
          window.dispatchEvent(new Event('woa:tile-windows'));
        } else {
          if (openBoot) window.dispatchEvent(new Event('woa:request-windows'));
          if (openMount) window.dispatchEvent(new Event('woa:request-mount'));
        }
      },
      onOperationClosed() { refresh(); },
      onMaterialPalette(value, appearance) {
        const palette = readMaterialPalette(value);
        const mode = appearance === 'light' || appearance === 'dark' ? appearance : null;
        const signature = JSON.stringify([palette, mode]);
        if (signature === materialSignature) return;
        materialSignature = signature;
        materialPalette = palette;
        materialAppearance = mode;
        window.dispatchEvent(new Event('woa:materialpalette'));
      },
      onBootProgress(kind, phase, message) {
        window.dispatchEvent(new CustomEvent('woa:boot-progress',{detail:{kind,phase,message}}));
      }
    };
  }
  startup = refresh();
  startup.then(prepareQuickboot);
})();
