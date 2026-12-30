(() => {
  'use strict';

  const installations = {
    android: {id:'android', family:'Android', name:'Android', version:'Android 14 · HyperOS', icon:'android', order:0, volume:'userdata', marker:'Running Android build and slot metadata', loader:'Android boot chain', confirmed:true},
    windows: {id:'windows', family:'Windows', name:'Windows 11', version:'Pro · 24H2 · Build 26100 · ARM64', icon:'windows', order:1, volume:'win-main', marker:'Offline SOFTWARE and SYSTEM registry hives', loader:'Windows Boot Manager · Primary'},
    winLab: {id:'winLab', family:'Windows', name:'Windows 11', version:'Pro · 23H2 · Build 22631 · ARM64', icon:'windows', order:2, volume:'win-lab', marker:'Offline SOFTWARE and SYSTEM registry hives', loader:'Windows Boot Manager · Lab'},
    linux: {id:'linux', family:'Linux', name:'Linux', version:'Ubuntu 24.04 LTS · ARM64', icon:'linux', order:3, volume:'linux-root', marker:'/etc/os-release and root filesystem UUID', loader:'GRUB · Ubuntu'},
    googlebook: {id:'googlebook', family:'Googlebook OS', name:'Googlebook OS', version:'Sample Nabu profile · ARM64', icon:'googlebook', order:4, volume:'googlebook-data', marker:'Identified by an independent system image and data volume', loader:'Googlebook OS · Separate boot profile'},
    hakios: {id:'hakios', family:'iPadOS', name:'iPadOS via HakiOS', version:'Experimental Nabu port', icon:'hakios', order:5, volume:'hakios-data', marker:'Candidate image signature', loader:'No verified Nabu boot entry', missing:'Nabu compatibility and a boot entry remain unverified.'}
  };

  const catalog = [
    {
      id:'android', name:'Android', description:'Xiaomi Pad 5 ROMs',
      guide:'Keep a backup for your current ROM. If you see Android slots A and B, they normally belong to the same installation.',
      links:[['NABU Ports Hub · Telegram group','https://t.me/NabuPortsHubChat'],
        ['NABU ROM guides and updates · Telegram','https://t.me/NabuPortsHub']]
    },
    {
      id:'windows', name:'Windows', description:'Windows on ARM',
      guide:'Choose the installation guide that matches your setup. Back up your files before repartitioning.',
      links:[['Install Windows with a PC','https://github.com/erdilS/Port-Windows-11-Xiaomi-Pad-5/blob/main/guide/English/1-partition-en.md'],
        ['Install Windows without a PC','https://github.com/Kumar-Jy/Windows-in-NABU-Without-PC/blob/main/guide/Installation.md']]
    },
    {
      id:'linux', name:'Linux', description:'Xiaomi Pad 5 distributions and builds',
      guide:'These community projects target Nabu. Some require building your own image. Check hardware support and back up Android first. Installation may erase the tablet.',
      links:[
        ['Fedora','https://github.com/jhuang6451/nabu_fedora/releases','fedora','Nabu release images'],
        ['postmarketOS','https://github.com/map220v/postmarket_xiaomi_nabu','postmarket','Mobile Linux port'],
        ['Pocketblue','https://pocketblue.github.io/devices/xiaomi-nabu/','pocketblue','Fedora Atomic · device guide'],
        ['CachyOS for Nabu','https://github.com/FisiFla/nabu-cachyos','cachy','Experimental Arch Linux ARM build'],
        ['Ubuntu Touch','https://t.me/s/MiPad_5?q=%23UbuntuTouch','touch','Community port · Telegram'],
        ['NixOS','https://github.com/hybrid-orbital/nixos-for-nabu','nixos','Device configuration and build'],
        ['Armbian','https://github.com/MCC45TR/nabu-linux-builder','armbian','Image builder · includes Ubuntu base'],
        ['Debian','https://github.com/MCC45TR/nabu-linux-builder','debian','ARM image builder'],
        ['Kubuntu','https://github.com/MCC45TR/nabu-linux-builder','kubuntu','KDE Plasma image builder'],
        ['Ubuntu','https://github.com/TheMojoMan/Xiaomi-Nabu','ubuntu','Archived Nabu guide'],
        ['Ubuntu Server & Core','https://github.com/MCC45TR/nabu-linux-builder','ubuntu-server','ARM image builder · also supports Desktop'],
        ['Arch Linux ARM','https://github.com/nabu-alarm/installation-guide','arch','Archived installation guide']
      ]
    },
    {
      id:'googlebook', name:'Googlebook OS', description:'Googlebook OS on Nabu',
      guide:'See the Nabu project for device compatibility, installation notes, and updates.',
      links:[['Googlebook OS on Nabu · GitHub','https://github.com/Giovix64/googlebook-nabu']]
    },
    {
      id:'hakios', name:'HakiOS', description:'Experimental iPadOS port for Nabu',
      guide:'The preview lists the port as a candidate until a persistent installation and boot entry can be verified. See the project for current boot notes.',
      links:[['iPadOS on Nabu project','https://github.com/mytiantian001/iPadOS-nabu']]
    }
  ].map(entry => ({...entry,icon:installations[entry.id].icon}));

  const scenarios = [
    {id:'single', name:'Android only', entries:['android']},
    {id:'dual-windows', name:'Dual boot · Android + Windows', entries:['android','windows']},
    {id:'dual-linux', name:'Dual boot · Android + Linux', entries:['android','linux']},
    {id:'dual-goog', name:'Android + Googlebook OS + Windows', entries:['android','googlebook','windows']},
    {id:'triple', name:'Triple boot · Android + Windows + Linux', entries:['android','windows','linux']},
    {id:'quad', name:'Quad boot · Android + Windows + Linux + Googlebook OS', entries:['android','windows','linux','googlebook']},
    {id:'port', name:'Experimental HakiOS detection', entries:['android','windows','linux','hakios']},
    {id:'two-windows', name:'Two separate Windows installations', entries:['android','windows','winLab','linux']},
    {id:'partial', name:'Incomplete scan', entries:['android','windows','linux'], partial:true}
  ];

  const folder = name => ({name, directory:true});
  const file = (name, size) => ({name, size});
  const volumeData = {
    userdata: {label:'Android data', kind:'System volume', fs:'F2FS', size:132.5, used:116.7, access:'write', files:{
      '':[folder('Documents'),folder('Download'),folder('Pictures')],
      Documents:[file('Device notes.txt',2048)], Download:[file('nabu-guide.pdf',780288)], Pictures:[file('Wallpaper.webp',1280000)]
    }},
    'win-main': {label:'Windows · Main', kind:'System volume', fs:'NTFS', size:93.1, used:77.6, access:'write', mountable:true, files:{
      '':[folder('Program Files'),folder('Users'),folder('Windows'),file('boot.img',67108864),file('uefi.img',3250586)],
      Users:[folder('Nabu'),folder('Public')], 'Users/Nabu':[folder('Desktop'),folder('Documents'),folder('Downloads'),folder('Pictures')],
      'Users/Nabu/Documents':[file('Multiboot setup.txt',4096)], 'Users/Nabu/Downloads':[file('Nabu drivers.zip',10485760)],
      'Users/Nabu/Pictures':[file('Boot splash.png',393216)]
    }},
    'win-lab': {label:'Windows · Lab', kind:'System volume', fs:'NTFS', size:41, used:18.4, access:'write', mountable:true, files:{
      '':[folder('Users'),folder('Windows')], Users:[folder('Nabu')], 'Users/Nabu':[folder('Downloads')],
      'Users/Nabu/Downloads':[file('Lab notes.txt',2048)]
    }},
    'linux-root': {label:'Linux root', kind:'System volume', fs:'ext4', size:28, used:11.3, access:'read', files:{
      '':[folder('etc'),folder('home'),folder('var')], etc:[file('os-release',475)],
      home:[folder('nabu')], 'home/nabu':[folder('Documents'),folder('Downloads'),folder('Pictures')],
      'home/nabu/Documents':[file('Linux setup.md',4096)], 'home/nabu/Downloads':[file('kernel-notes.txt',8192)]
    }},
    'googlebook-data': {label:'Googlebook OS data', kind:'System volume', fs:'ext4', size:24, used:9.6, access:'write', files:{
      '':[folder('Documents'),folder('Download')], Documents:[file('Nabu port notes.txt',1844)], Download:[file('Keyboard guide.pdf',172032)]
    }},
    'hakios-data': {label:'HakiOS candidate volume', kind:'Experimental volume', fs:'Unknown', access:'blocked', files:{}},
    esp: {label:'EFI system partition', kind:'Shared system volume', fs:'FAT32', size:.512, used:.083, access:'read', files:{
      '':[folder('EFI')], EFI:[folder('Boot')], 'EFI/Boot':[file('bootaa64.efi',237568)]
    }},
    recovery: {label:'Device recovery', kind:'Maintenance volume', fs:'Raw image', access:'blocked', files:{}}
  };

  // Canonical keys make equivalent selections share a single sample workspace.
  function mix(keys) {
    const entries = Object.keys(installations).filter(key => key === 'android' || keys.includes(key));
    const preset = scenarios.find(s => !s.partial && s.entries.length === entries.length &&
      entries.every(key => s.entries.includes(key)));
    return preset?.id || 'mix-' + entries.slice(1).join('.');
  }

  function setupId(value) {
    if (scenarios.some(item => item.id === value)) return value;
    if (typeof value === 'string' && value.startsWith('mix-')) return mix(value.slice(4).split('.'));
    return 'triple';
  }

  function create(value) {
    const id = setupId(value);
    const scenario = scenarios.find(item => item.id === id) ??
      {id, name:'Custom setup', entries:['android',...id.slice(4).split('.')]};
    const running = 'android';
    const entries = scenario.entries.flatMap(key => {
      const profile = installations[key];
      if (key === 'android') return ['A','B'].map(slot => ({profile, entry:'Android slot ' + slot, identity:'android:userdata'}));
      if (key === 'windows') return ['Primary','Fallback'].map(method => ({profile, entry:'Windows Boot Manager · ' + method, identity:'windows:win-main'}));
      return [{profile, entry:profile.loader, identity:key + ':' + profile.volume}];
    });
    const found = new Map();
    for (const {profile, entry, identity} of entries) {
      if (!found.has(identity)) found.set(identity,{...profile, identity, bootEntries:[], partial:scenario.partial && profile.id !== running && profile.id !== 'windows'});
      found.get(identity).bootEntries.push(entry);
    }

    const profiles = [...found.values()].sort((a,b) => (a.id === running ? -1 : b.id === running ? 1 : a.order - b.order));
    for (const profile of profiles) {
      profile.running = profile.id === running;
      profile.verified = !profile.missing && !profile.partial;
      profile.missing ||= profile.partial ? 'The sample scan ended before the boot entry could be verified.' : '';
      profile.confirmed ||= profile.running;
      profile.label = profile.family === 'Windows' && (profile.id === 'winLab' || profiles.filter(item => item.family === 'Windows').length > 1)
        ? profile.name + (profile.id === 'winLab' ? ' · Lab' : ' · Main') : profile.name;
    }

    const volumes = new Map();
    for (const volumeId of [...profiles.map(profile => profile.volume),'esp','recovery']) {
      const definition = volumeData[volumeId];
      volumes.set(volumeId,{id:volumeId,...structuredClone(definition),mounted:!definition.mountable && definition.access !== 'blocked'});
    }
    for (const profile of profiles.filter(item => !item.verified)) {
      const volume = volumes.get(profile.volume);
      volume.access = 'blocked';
      volume.mounted = false;
    }
    if (profiles.some(item => item.family === 'Windows')) volumes.get('esp').files.EFI.push(folder('Microsoft'));
    if (profiles.some(item => item.family === 'Linux')) volumes.get('esp').files.EFI.push(folder('ubuntu'));
    const ready = profiles.filter(profile => profile.verified);
    return {scenario,profiles,volumes,ready,running:profiles.find(profile => profile.running),
      bootSlot:'A', backups:[], attempts:[],history:[],defaultBoot:null};
  }

  const layoutName = total => ['','Single boot','Dual boot','Triple boot','Quad boot'][total] ?? total + '-boot setup';
  const accessLabel = volume => volume.access === 'blocked' ? 'Unavailable' : !volume.mounted ? 'Unmounted' : volume.access === 'read' ? 'Read only' : 'Writable';
  const readable = volume => volume?.mounted && volume.access !== 'blocked';
  const writable = volume => volume?.mounted && volume.access === 'write';

  function storageGroups(state,filter) {
    const system = [];
    const detected = [];
    const minor = [];
    const profiles = new Map(state.profiles.map(profile => [profile.volume,profile]));
    for (const volume of state.volumes.values()) {
      const profile = profiles.get(volume.id);
      if (!profile) minor.push(volume);
      else if (filter === 'all' || filter === profile.id) {
        (profile.verified ? system : detected).push(volume);
      }
    }
    return {system,detected,minor};
  }

  window.WOAMultiBootModel = {create,scenarios,catalog,installations,mix,setupId,layoutName,accessLabel,readable,writable,storageGroups};
})();
