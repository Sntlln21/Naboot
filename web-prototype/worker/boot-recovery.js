(() => {
  'use strict';

  const device = 'Xiaomi Pad 5 (Nabu)';
  const pending = {
    googlebook:{
      label:'Googlebook OS',icon:'googlebook',storage:'Independent persistent install and partition map',
      loader:'Repeatable Nabu boot entry',recovery:'Verified return-to-Android path after restart'
    },
    hakios:{
      label:'iPadOS via HakiOS',icon:'hakios',storage:'Confirm whether the port uses RAM or a persistent installation',
      loader:'Reproducible Nabu boot and restart behavior',recovery:'Verified recovery path for the port’s boot method'
    }
  };
  const targets = ['android','windows','linux'];
  const copyFolder = 'NABOOT/Boot backups';

  function sourceFor(state, id) {
    if (id === 'esp') {
      const loaders = state.profiles.filter(item => item.verified && ['Windows','Linux'].includes(item.family));
      if (!loaders.length) return null;
      return {
        id, kind:'Shared EFI', label:'Shared EFI partition', icon:'storage', build:'Sample EFI snapshot',
        scope:'Shared EFI system partition', artifacts:['EFI/Boot/bootaa64.efi',
          ...(loaders.some(item => item.family === 'Windows') ? ['EFI/Microsoft/Boot/bootmgfw.efi','EFI/Microsoft/Boot/BCD'] : []),
          ...(loaders.some(item => item.family === 'Linux') ? ['EFI/ubuntu/grubaa64.efi'] : [])],
        bindings:loaders.map(item => item.volume + ' · ' + item.bootEntries.join(' / '))
      };
    }

    const profile = state.profiles.find(item => item.id === id);
    if (!profile?.verified || !targets.includes(profile.family.toLowerCase())) return null;
    if (profile.family === 'Android' && !profile.running) return null;
    const common = {id,kind:profile.family,label:profile.label,icon:profile.icon,build:profile.version,bindings:profile.bootEntries};
    if (profile.family === 'Android') {
      const partition = 'boot_' + state.bootSlot.toLowerCase();
      return {...common,scope:'Slot ' + state.bootSlot + ' · ' + partition,artifacts:[partition + '.img']};
    }
    if (profile.family === 'Windows') {
      return {...common,scope:state.volumes.get(profile.volume).label + ' · ' + profile.volume,
        artifacts:['Nabu UEFI image reference','Windows Boot Manager entry','BCD entry for ' + profile.volume],shared:true};
    }
    return {...common,scope:state.volumes.get(profile.volume).label + ' · ' + profile.volume,
      artifacts:['Linux kernel','Matching initramfs','GRUB entry for ' + profile.volume],shared:true};
  }

  const material = source => JSON.stringify([
    device,source.id,source.kind,source.build,source.scope,source.artifacts,source.bindings
  ]);
  async function digest(data) {
    if (!globalThis.crypto?.subtle) throw new Error('Checksum verification needs a secure browser context.');
    const result = await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));
    return [...new Uint8Array(result)].map(value => value.toString(16).padStart(2,'0')).join('');
  }
  function verifiedMatch(record,source) {
    return Boolean(source && record.verified && record.payload === material(source));
  }
  function currentBackup(state,id) {
    const source = sourceFor(state,id);
    return state.backups.find(record => verifiedMatch(record,source));
  }
  async function makeBackup(state,id) {
    const source = sourceFor(state,id);
    if (!source) throw new Error('This boot source is unavailable in the current sample.');
    const date = new Date().toISOString();
    const existingEfi = source.shared && currentBackup(state,'esp');
    const plans = source.shared && !existingEfi ? [sourceFor(state,'esp'),source] : [source];
    const created = await Promise.all(plans.map(async plan => {
      const payload = material(plan);
      return {...plan,payload,date,hash:await digest(payload),verified:true};
    }));
    const backup = created.at(-1);
    if (source.shared) backup.sharedHash = (existingEfi || created[0]).hash;
    // Another backup may have added the same shared snapshot while checks were running.
    const saved = created.filter(record => record.id !== 'esp' || id === 'esp' || !currentBackup(state,'esp'));
    state.backups.unshift(...saved.toReversed());
    return backup;
  }
  async function verify(record) {
    record.verified = record.hash === await digest(record.payload);
    return record.verified;
  }
  function linkedEfi(state,record) {
    return record.sharedHash && state.backups.find(item => item.id === 'esp' && item.verified && item.hash === record.sharedHash);
  }
  function backupStatus(record,source) {
    if (!record.verified) return 'Checksum mismatch';
    if (!verifiedMatch(record,source)) return 'Previous build, target, or boot configuration';
    return 'Manifest verified';
  }
  function overwrite(state,target) {
    if (state.running.id !== 'android' || target.family !== 'Windows') return null;
    return sourceFor(state,state.running.id);
  }
  function report(state, id) {
    const port = pending[id];
    if (!port) return null;
    const profile = state.profiles.find(item => item.id === id);
    return {
      type:'NABOOT sample port report',preview:true,device,
      port:port.label,setup:state.scenario.name,build:profile?.version ?? null,
      detection:profile ? (id === 'hakios' ? 'Candidate detected in sample' : 'Simulated installation in this setup') : 'Absent from this sample',
      requirements:[
        {check:port.storage,status:'Pending verification'},
        {check:port.loader,status:'Pending verification'},
        {check:port.recovery,status:'Pending verification'}
      ],
      actions:['Read-only inventory','Diagnostic report']
    };
  }
  function exportManifest(state,record) {
    const snapshot = linkedEfi(state,record);
    const serialize = item => ({
      installation:item.label,build:item.build,target:item.scope,createdAt:item.date,
      artifacts:item.artifacts,bootEntries:item.bindings,manifestSha256:item.hash
    });
    return {
      type:'NABOOT sample recovery manifest',preview:true,device,
      backup:serialize(record),sharedEfi:snapshot ? serialize(snapshot) : undefined,
      contents:'Sample metadata and checksums only'
    };
  }

  function copyTargets(state,record) {
    return state.profiles.filter(profile => profile.id !== record.id).map(profile => {
      const volume = state.volumes.get(profile.volume);
      const supported = profile.verified && !pending[profile.id] && volume.access === 'write';
      const available = supported && volume.mounted;
      const status = pending[profile.id] ? 'Return support unverified'
        : !profile.verified || volume.access === 'blocked' ? 'Unavailable'
        : volume.access === 'read' ? 'Read only'
        : available ? 'Ready to copy' : 'Mount required';
      return {profile,volume,supported,available,status,mountable:supported && !volume.mounted && volume.mountable};
    });
  }
  function copyMatches(record,entry) {
    return entry?.recoveryHash === record.hash && entry.recoveryPayload === record.payload &&
      entry.recoveryEfi === record.sharedHash;
  }
  function findCopy(state,record,targetId) {
    const target = copyTargets(state,record).find(entry => entry.profile.id === targetId);
    if (!target?.supported || !verifiedMatch(record,sourceFor(state,record.id))) return undefined;
    return target.volume.files[copyFolder]?.find(entry => copyMatches(record,entry));
  }
  async function copyBackup(state,record,targetId) {
    const target = copyTargets(state,record).find(entry => entry.profile.id === targetId);
    if (!target?.available) throw new Error('Choose a mounted, writable destination.');
    if (!await verify(record) || !verifiedMatch(record,sourceFor(state,record.id))) {
      throw new Error('Create a verified backup for the current configuration first.');
    }
    if (record.shared && !linkedEfi(state,record)) throw new Error('A matching shared EFI manifest is required.');
    const backupManifest = JSON.stringify(exportManifest(state,record),null,2);
    const payload = String(record.payload);
    if (await digest(payload) !== record.hash || !verifiedMatch(record,sourceFor(state,record.id))) {
      throw new Error('The sample backup changed during verification.');
    }
    if (!target.volume.mounted || target.volume.access !== 'write') throw new Error('The destination became unavailable.');
    const existing = findCopy(state,record,targetId);
    if (existing) return {entry:existing,created:false};
    const files = target.volume.files;
    const filename = record.id + '-' + record.hash + '-sample-recovery.json';
    if (files[copyFolder]?.some(entry => entry.name.toLowerCase() === filename.toLowerCase())) {
      throw new Error('A different file already uses this backup name.');
    }
    const addFolder = (parent,name) => {
      if (files[parent].some(entry => entry.name === name && !entry.directory)) {
        throw new Error('A file is blocking the recovery folder.');
      }
      if (!files[parent].some(entry => entry.name === name)) files[parent].push({name,directory:true});
    };
    const [base,folder] = copyFolder.split('/');
    if (files[base]?.some(entry => entry.name === folder && !entry.directory)) {
      throw new Error('A file is blocking the recovery folder.');
    }
    addFolder('',base);
    files[base] ||= [];
    addFolder(base,folder);
    files[copyFolder] ||= [];
    const entry = {name:filename,size:new TextEncoder().encode(backupManifest).length,
      recoveryHash:record.hash,recoveryPayload:payload,recoveryEfi:record.sharedHash,recoveryManifest:backupManifest};
    files[copyFolder].push(entry);
    return {entry,created:true};
  }

  window.WOABootRecovery = {pending,sourceFor,currentBackup,makeBackup,verify,linkedEfi,backupStatus,overwrite,report,exportManifest,
    copyFolder,copyTargets,findCopy,copyBackup};
})();
