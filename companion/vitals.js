(() => {
  'use strict';
  const section = document.querySelector('#device-vitals');
  const page = document.querySelector('#page-home');
  const host = window.WoaDevice;
  if (!section || !host?.hosted) return;

  const refresh = section.querySelector('[data-refresh-vitals]');
  const status = section.querySelector('[data-vitals-status]');
  const number = new Intl.NumberFormat(undefined,{maximumFractionDigits:1});
  const displayTime = new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'});
  const precision = value => number.format(value);
  const gibibytes = value => precision(value / (1024 ** 3)) + ' GiB';
  const reading = (value, minimum = 0, maximum = Infinity) =>
    Number.isFinite(value) && value >= minimum && value <= maximum;
  const states = ['Normal','Light','Moderate','Severe','Critical','Emergency','Shutdown'];
  const networks = {offline:'Offline',wifi:'Wi-Fi',ethernet:'Ethernet',cellular:'Mobile data',
    bluetooth:'Bluetooth',vpn:'VPN',other:'Connected'};
  let androidStorage = null, pending = false, sampledAt = 0, timer;
  const interval = 30000;
  const modeButtons = section.querySelectorAll('[data-vitals-mode]');
  const modeKey = 'naboot.vitals-mode';
  let mode = 'live';
  try { if (localStorage.getItem(modeKey) === 'manual') mode = 'manual'; } catch {}
  function reflectMode() {
    for (const button of modeButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.vitalsMode === mode));
    }
  }
  reflectMode();
  for (const button of modeButtons) {
    button.addEventListener('click', () => {
      if (button.dataset.vitalsMode === mode) return;
      mode = button.dataset.vitalsMode;
      try { localStorage.setItem(modeKey, mode); } catch {}
      reflectMode();
      clearTimeout(timer);
      if (mode === 'live') load(true);
    });
  }
  window.WOAVitals = Object.freeze({get androidStorage() { return androidStorage; }});

  function write(card, primary, detail = '', value) {
    const element = section.querySelector('[data-vital="' + card + '"]');
    element.querySelector('.vital-value').textContent = primary || 'Not available';
    element.querySelector('.vital-caption').textContent = detail;
    const meter = element.querySelector('meter');
    if (meter) {
      meter.hidden = !reading(value,0,100);
      if (!meter.hidden) meter.value = value;
    }
  }

  function breakdown(card, values) {
    for (const [key,value] of Object.entries(values)) {
      section.querySelector('[data-vital="' + card + '"] [data-reading="' + key + '"]').textContent = value || 'Not available';
    }
  }

  function paint(vitals) {
    const storage = vitals.storage;
    if (reading(storage?.total,1) && reading(storage?.available,0,storage.total)) {
      const totalGB = storage.total / 1e9, freeGB = storage.available / 1e9;
      androidStorage = {totalGB,freeGB,usedGB:totalGB - freeGB};
    }

    const battery = vitals.battery;
    const power = ({0:'On battery',1:'AC power',2:'USB power',4:'Wireless power',8:'Dock power'})[battery?.power];
    const charging = ({2:'Charging',3:'Discharging',4:'Plugged in, idle',5:'Fully charged'})[battery?.status];
    const validCharge = reading(battery?.percent,0,100);
    write('battery',validCharge ? precision(battery.percent) + '%' : null,
      'Charge level',validCharge ? battery.percent : null);
    const health = ({2:'Good',3:'Overheating',4:'Failed',5:'Overvoltage',6:'Failure detected',7:'Cold'})[battery?.health];
    breakdown('battery',{
      charging:[charging,power].filter(Boolean).join(' · '),
      health,cycles:reading(battery?.cycles) ? precision(battery.cycles) : ''
    });

    const thermal = Number.isInteger(vitals.thermal) ? states[vitals.thermal] : null;
    const temperature = reading(battery?.temperature,-40,125) ? precision(battery.temperature) + ' °C' : '';
    write('thermals',thermal || temperature,[thermal ? 'Android thermal status' : '',temperature
      ? (thermal ? 'Battery ' + temperature : 'Battery temperature') : ''].filter(Boolean).join(' · '));

    const memory = vitals.memory;
    const validMemory = reading(memory?.total,1) && reading(memory?.available,0,memory.total);
    if (validMemory) {
      const used = memory.total - memory.available;
      write('memory',gibibytes(used) + ' used',gibibytes(memory.available) + ' available of ' + gibibytes(memory.total)
        + (memory.low ? ' · Low memory' : ''),used / memory.total * 100);
    } else write('memory',null);

    const processor = vitals.processor;
    const model = typeof processor?.model === 'string' && processor.model.trim();
    const maker = typeof processor?.manufacturer === 'string' && processor.manufacturer.trim();
    const cores = reading(processor?.cores,1) ? precision(processor.cores)
      + (processor.cores === 1 ? ' available core' : ' available cores') : '';
    const architecture = typeof processor?.architecture === 'string' ? processor.architecture : '';
    write('processor',model || cores,[model && maker && !model.toLowerCase().includes(maker.toLowerCase()) ? maker : '',
      model ? cores : '',architecture].filter(Boolean).join(' · '));

    const network = vitals.network;
    const connected = network?.type && network.type !== 'offline';
    write('connectivity',networks[network?.type],connected
      ? [network.validated === true ? 'Internet available' : network.validated === false ? 'Internet access unverified' : '',
         network.metered === true ? 'Metered' : ''].filter(Boolean).join(' · ')
      : network?.type === 'offline' ? 'No active network' : '');

    breakdown('connectivity',{
      downlink:reading(network?.downKbps,1) ? precision(network.downKbps / 1000) + ' Mbps' : '',
      uplink:reading(network?.upKbps,1) ? precision(network.upKbps / 1000) + ' Mbps' : ''
    });

    const peripherals = vitals.peripherals;
    const keyboard = peripherals?.keyboards, pointers = peripherals?.pointers, controllers = peripherals?.gamepads;
    const inputCount = reading(keyboard) && reading(pointers) ? keyboard + pointers : null;
    const usb = peripherals?.usb;
    write('peripherals',reading(usb) ? precision(usb) : null,
      reading(usb) ? 'Connected USB devices' : '');
    breakdown('peripherals',{
      usb:reading(usb) ? precision(usb) : '',
      controllers:reading(controllers) ? precision(controllers) : '',
      input:reading(inputCount) ? precision(inputCount) : '',
      audio:typeof peripherals?.externalAudio === 'boolean' ? (peripherals.externalAudio ? 'Available' : 'None detected') : ''
    });
    window.dispatchEvent(new Event('woa:vitals'));
  }

  const onScreen = () => !document.hidden && page.classList.contains('current');
  function schedule() {
    clearTimeout(timer);
    if (mode === 'live' && onScreen() && !pending && !window.WOAPreview) timer = setTimeout(() => load(), interval);
  }

  async function load(force = false) {
    if (!onScreen() || pending) return;
    if (!force && sampledAt && (window.WOAPreview || Date.now() - sampledAt < interval)) {
      schedule();
      return;
    }
    pending = true;
    refresh.disabled = true;
    if (!sampledAt) status.textContent = 'Reading device…';
    try {
      const result = await host.request('suite_vitals');
      if (result?.ok !== true || !result.vitals || typeof result.vitals !== 'object') throw new Error();
      paint(result.vitals);
      sampledAt = Date.now();
      status.textContent = window.WOAPreview ? 'Sample readings' : 'Updated ' + displayTime.format(sampledAt);
    } catch {
      status.textContent = sampledAt ? 'Refresh failed. Showing last readings.' : 'Readings unavailable';
    } finally {
      pending = false;
      refresh.disabled = false;
      schedule();
    }
  }

  function visibilityChanged() {
    clearTimeout(timer);
    if (onScreen() && (!sampledAt || mode === 'live')) load();
  }
  refresh.addEventListener('click', () => load(true));
  window.addEventListener('woa:pagechange', visibilityChanged);
  document.addEventListener('visibilitychange', visibilityChanged);
  visibilityChanged();
})();
