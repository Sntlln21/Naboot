(() => {
  'use strict';

  const profiles = [
    {cpu:[18,28,36],temperature:34,memory:3.8},
    {cpu:[29,44,64],temperature:34.5,memory:4.1},
    {cpu:[24,32,47],temperature:35,memory:4},
    {cpu:[15,18,24],temperature:34.7,memory:3.9},
    {cpu:[33,50,71],temperature:35.2,memory:4.3},
    {cpu:[20,30,42],temperature:35.1,memory:4.1}
  ];
  const clusters = ['Efficiency','Performance','Prime'];
  const totalMemory = 5.4;
  const cpuLoad = values => Math.round((values[0] * 4 + values[1] * 3 + values[2]) / 8);

  function create({el,icon,tile,button,details,volumeUsage,volumeOSBadge,openStorage,openHealth}) {
    const old = document.querySelector('#device-vitals');
    const root = el('section',null,'hw-dashboard');
    root.id = 'device-dashboard';
    root.setAttribute('aria-label','Device dashboard');
    old.after(root);
    const simulation = {charge:80,index:0};
    let running;
    let volumes = [];
    // Start the rolling chart with the preceding simulated readings.
    let tracked = [...profiles.slice(1),profiles[0]];
    const formatting = new Intl.NumberFormat(undefined,{maximumFractionDigits:1});

    const actions = el('div',null,'hw-sample-actions');
    const refresh = button('Read now',() => nextReading(true),'hw-refresh','refresh',{size:20});
    const refreshMessage = el('span',null,'hw-visually-hidden');
    refreshMessage.setAttribute('role','status');
    const health = button('Health check',openHealth,'hw-health-link','pulse');
    const heading = el('div',null,'hw-heading');
    const timestamp = el('span',null,'hw-timestamp');
    heading.append(el('h2','Device vitals'),timestamp);
    const controlsRow = el('div',null,'hw-reading-controls');
    const modes = el('div',null,'hw-reading-mode');
    modes.setAttribute('role','group');
    modes.setAttribute('aria-label','Reading mode');
    const live = button('Live',() => selectMode(true));
    const manual = button('Manual',() => selectMode(false));
    modes.append(live,manual);
    controlsRow.append(modes,refresh);
    actions.append(heading,health,controlsRow,refreshMessage);
    let auto = true;
    let timer;
    let readAt = new Date();
    try { auto = localStorage.getItem('naboot.readings') !== 'manual'; } catch {}
    function stamp() {
      const time = readAt.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit'});
      timestamp.textContent = (auto ? 'Every 5 s' : 'Manual') + ' · ' + time;
    }
    function schedule() {
      clearInterval(timer);
      if (auto && !document.hidden && root.closest('.page.current')) {
        timer = window.setInterval(() => nextReading(false),5000);
      }
    }
    function selectMode(value) {
      auto = value;
      try { localStorage.setItem('naboot.readings',auto ? 'live' : 'manual'); } catch {}
      live.setAttribute('aria-pressed',String(auto));
      manual.setAttribute('aria-pressed',String(!auto));
      refresh.hidden = auto;
      stamp();
      schedule();
    }
    document.addEventListener('visibilitychange',schedule);
    window.addEventListener('woa:pagechange',schedule);
    window.addEventListener('pagehide',() => clearInterval(timer));
    window.addEventListener('pageshow',schedule);

    function dial(label) {
      const node = el('div',null,'hw-dial');
      node.setAttribute('role','meter');
      node.setAttribute('aria-label',label);
      node.setAttribute('aria-valuemin','0');
      node.setAttribute('aria-valuemax','100');
      const text = el('strong');
      node.append(text);
      function set(percent) {
        const value = Math.round(Math.max(0,Math.min(100,percent)));
        node.hidden = !Number.isFinite(value);
        if (node.hidden) return;
        node.setAttribute('aria-valuenow',String(value));
        node.style.setProperty('--percent',value + '%');
        text.textContent = value + '%';
      }
      return {node,set};
    }

    function componentIcon(key) {
      return tile(key,{size:20});
    }

    function gauge(label, max, value) {
      const meter = el('meter',null,'hw-meter');
      meter.setAttribute('min','0');
      meter.setAttribute('max',String(max));
      meter.setAttribute('value',String(value));
      meter.setAttribute('aria-label',label);
      return meter;
    }

    function batteryReport() {
      const report = old.querySelector('.vital-report')?.cloneNode(true);
      if (report) report.className = 'hw-battery-report';
      return report;
    }

    const battery = el('article',null,'group hw-battery');
    const reading = el('div',null,'hw-battery-reading');
    const batteryLabel = el('div',null,'hw-label');
    batteryLabel.append(componentIcon('battery'),el('h3','Battery'));
    const batteryDial = dial('Sample battery charge');
    const chargingStatus = el('p',null,'hw-battery-status');
    chargingStatus.setAttribute('role','status');
    const batteryFacts = details([['Battery health','Good'],['Charge cycles','124']]);
    const report = batteryReport();
    const batteryMain = el('div',null,'hw-battery-main');
    const summary = el('div',null,'hw-battery-copy');
    summary.append(chargingStatus,batteryFacts);
    batteryMain.append(batteryDial.node,summary);
    reading.append(batteryLabel,batteryMain);
    if (report) reading.append(report);

    battery.append(reading);

    const grid = el('div',null,'hw-grid');
    const metrics = {
      processor:{label:'CPU load',caption:'Snapdragon 860',unit:'%',min:0,max:100,read:sample => cpuLoad(sample.cpu)},
      thermals:{label:'Battery temperature',caption:'Battery sensor · Normal',unit:' °C',min:25,max:45,read:sample => sample.temperature}
    };
    root.append(actions,battery,grid);

    function card(key,title,value,caption,content) {
      const panel = el('article',null,'group hw-card');
      panel.dataset.hardware = key;
      const label = el('h3',null,'hw-label');
      label.id = 'hw-' + key + '-title';
      label.append(componentIcon(key),el('span',title));
      panel.setAttribute('aria-labelledby',label.id);
      const number = el('strong',value,'hw-value');
      const secondary = el('p',caption,'hw-caption');
      const body = el('div',null,'hw-card-body');
      if (content) body.append(content);
      const head = el('div',null,'hw-card-head');
      const copy = el('div');
      copy.append(label,number,secondary);
      head.append(copy);
      panel.append(head,body);
      grid.append(panel);
      return {number,secondary,body,head};
    }

    const processor = card('processor','Processor',metrics.processor.caption,'CPU load');
    const thermals = card('thermals','Thermals',null,metrics.thermals.caption);
    const memory = card('memory','Memory','3.8 GB','Used of 5.4 GB usable');
    const storage = card('storage','Storage',null,null);
    const network = card('connectivity','Connectivity','Online','Wi-Fi · 5 GHz');
    card('peripherals','Peripherals','2 connected','Keyboard and USB hub',
      details([['Keyboard','Bluetooth'],['USB hub','USB-C'],['Game controllers','0']]));

    const cpuDial = dial('CPU load');
    const ramDial = dial('Memory in use');
    const diskDial = dial('Current system storage used');
    processor.head.append(cpuDial.node);
    memory.head.append(ramDial.node);
    storage.head.append(diskDial.node);

    function updateBattery() {
      batteryDial.set(simulation.charge);
      chargingStatus.textContent = simulation.charge === 100 ? 'Fully charged · Plugged in' : 'Charging · Plugged in';
    }

    function trend(values, data) {
      const figure = el('figure',null,'hw-trend');
      const summary = el('figcaption',values.length + (values.length === 1 ? ' sample reading' : ' sample readings'));
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns,'svg');
      svg.setAttribute('viewBox','0 0 240 59');
      svg.setAttribute('preserveAspectRatio','none');
      svg.setAttribute('role','img');
      svg.setAttribute('aria-label',data.label + ', oldest to newest: ' + values.map(value => formatting.format(value) + data.unit).join(', '));
      const y = value => 54 - 49 * (value - data.min) / (data.max - data.min);
      const x = index => values.length === 1 ? 120 : 4 + index * 232 / (values.length - 1);
      const baseline = document.createElementNS(ns,'path');
      baseline.setAttribute('d','M4 5H236 M4 30H236 M4 54H236');
      baseline.setAttribute('class','hw-trend-guide');
      const path = document.createElementNS(ns,'polyline');
      path.setAttribute('points',values.map((value,index) => x(index) + ',' + y(value)).join(' '));
      const point = document.createElementNS(ns,'circle');
      point.setAttribute('cx',String(x(values.length - 1)));
      point.setAttribute('cy',String(y(values.at(-1))));
      point.setAttribute('r','3');
      svg.append(baseline,path,point);
      const chart = el('div',null,'hw-trend-chart');
      const axis = el('div',null,'hw-trend-axis');
      axis.setAttribute('aria-hidden','true');
      axis.append(el('span',data.max + data.unit),el('span',data.min + data.unit));
      chart.append(axis,svg);
      figure.append(chart,summary);
      return figure;
    }

    function usageRow(label,valueText,max,value) {
      const row = el('div',null,'hw-usage-row');
      const heading = el('div');
      heading.append(el('span',label),el('strong',valueText));
      row.append(heading,gauge(label,max,value));
      return row;
    }

    function updatePerformance() {
      const sample = tracked.at(-1);
      cpuDial.set(metrics.processor.read(sample));
      thermals.number.textContent = formatting.format(metrics.thermals.read(sample)) + metrics.thermals.unit;
      const clusterUsage = el('div',null,'hw-cpu-clusters');
      clusterUsage.append(...clusters.map((name,index) =>
        usageRow(name,sample.cpu[index] + '%',100,sample.cpu[index])));
      processor.body.replaceChildren(trend(tracked.map(metrics.processor.read),metrics.processor),clusterUsage);
      thermals.body.replaceChildren(trend(tracked.map(metrics.thermals.read),metrics.thermals),
        details([['Skin temperature','Not reported']]));
    }

    function updateReadings() {
      const sample = tracked.at(-1);
      memory.number.textContent = formatting.format(sample.memory) + ' GB';
      ramDial.set(sample.memory / totalMemory * 100);
      memory.body.replaceChildren(trend(tracked.map(item => item.memory),{label:'Memory in use',unit:' GB',min:0,max:totalMemory}),
        details([['Available',formatting.format(totalMemory - sample.memory) + ' GB']]));
      updatePerformance();
      const delta = [0,2,-3,1,4,-2][simulation.index % 6];
      network.body.replaceChildren(details([['Wi-Fi signal',(-53 + delta) + ' dBm'],['Bluetooth','On'],
        ['Estimated downlink',(48 + 2 * delta) + ' Mbps'],['Estimated uplink',(24 + delta) + ' Mbps']]));
    }

    function updateStorage() {
      const current = volumes.find(volume => volume.id === running.volume);
      storage.number.textContent = Number.isFinite(current?.used) && current.size
        ? formatting.format(Math.max(0,current.size - current.used)) + ' GB free' : 'Capacity unavailable';
      storage.secondary.textContent = running.label + ' usage · ' + volumes.length + (volumes.length === 1 ? ' system volume' : ' system volumes');
      diskDial.set(current?.used / current?.size * 100);
      const list = el('div',null,'hw-storage-list');
      for (const volume of volumes) {
        const item = el('div',null,'hw-storage-row');
        const heading = el('div',null,'mb-between');
        heading.append(el('strong',volume.label),volumeOSBadge(volume));
        item.append(heading,volumeUsage(volume));
        list.append(item);
      }
      storage.body.replaceChildren(list,button('Manage storage',openStorage,'mb-link','storage'));
    }

    function nextReading(announce) {
      simulation.charge = Math.min(100,simulation.charge + 2);
      simulation.index++;
      const sample = profiles[simulation.index % profiles.length];
      tracked = [...tracked,sample].slice(-12);
      updateBattery();
      updateReadings();
      readAt = new Date();
      stamp();
      if (announce) refreshMessage.textContent = 'Sample updated. CPU ' + cpuLoad(sample.cpu) + '%.';
    }

    updateReadings();
    selectMode(auto);
    return {
      update(profile,nextVolumes) {
        running = profile;
        volumes = nextVolumes;
        updateBattery();
        updateStorage();
      }
    };
  }

  window.WOAHardwareDashboard = {create};
})();
