/* LIFEBridge AI — pure decision logic (no DOM, no network).
   Shared by the browser app (window.LifeLogic) and tests.js (Node).
   Deterministic on purpose: in a crisis the same answers must always
   produce the same, auditable safety plan. Gemini, when a user adds
   their own key, only rephrases — it never overrides these rules. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LifeLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function haversineKm(a, b) {
    var R = 6371, rad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function nearestPlaces(origin, places, limit) {
    if (!origin || !Array.isArray(places)) return [];
    return places
      .map(function (p) { return Object.assign({}, p, { km: haversineKm(origin, p) }); })
      .sort(function (x, y) { return x.km - y.km; })
      .slice(0, limit || 3);
  }

  /* Red-flag phrases: any hit forces CRITICAL + "call 112 now",
     whatever the rest of the score says. Safety beats scoring. */
  var RED_FLAGS = ['trapped', 'cannot breathe', "can't breathe", 'chest pain',
    'unconscious', 'bleeding heavily', 'heavy bleeding', 'drowning',
    'electric shock', 'building collapsing', 'collapsed', 'no pulse',
    'seizure', 'suicidal', 'fire spreading'];

  function findRedFlags(text) {
    var t = String(text || '').toLowerCase();
    return RED_FLAGS.filter(function (f) { return t.indexOf(f) !== -1; });
  }

  var DISASTERS = {
    flood:     { label: 'Flood / heavy rain', icon: '🌊' },
    heatwave:  { label: 'Heatwave', icon: '☀️' },
    cyclone:   { label: 'Cyclone / storm', icon: '🌀' },
    earthquake:{ label: 'Earthquake', icon: '🏚️' }
  };

  /* Severity: transparent points, every point explained in `reasons`
     so the user (and a judge) can audit why a level was chosen. */
  function assessSeverity(input) {
    input = input || {};
    var score = 0, reasons = [];
    function add(points, why) { if (points) { score += points; reasons.push(why + ' (+' + points + ')'); } }

    var exposure = { safe: 0, nearby: 15, inside: 35, trapped: 60 };
    add(exposure[input.exposure] || 0,
      { nearby: 'Crisis is nearby', inside: 'You are inside the affected area', trapped: 'You cannot leave on your own' }[input.exposure]);

    var trend = { improving: -10, steady: 5, worsening: 20 };
    add(trend[input.trend] || 0,
      { improving: 'Situation improving', steady: 'Situation steady', worsening: 'Situation getting worse' }[input.trend]);

    if (input.vulnerable) add(15, 'Children, elderly, pregnant or ill person with you');
    if (input.alone) add(10, 'You are alone');
    if (input.noPower) add(8, 'No power / phone battery low');
    if (input.noWater) add(12, 'No safe drinking water');
    if (input.night) add(8, 'Night-time / low visibility');

    var flags = findRedFlags(input.freeText);
    if (flags.length) { score = Math.max(score, 90); reasons.push('Red-flag words detected: ' + flags.join(', ')); }

    score = Math.max(0, Math.min(100, score));
    var level = score >= 75 ? 'CRITICAL' : score >= 50 ? 'HIGH' : score >= 25 ? 'MODERATE' : 'LOW';
    return { score: score, level: level, reasons: reasons, redFlags: flags,
             callNow: level === 'CRITICAL' || flags.length > 0 };
  }

  var PLANS = {
    flood: {
      doNow: ['Move to the highest floor or high ground you can reach safely', 'Switch off electricity at the main board if water is entering', 'Keep phone, ID, medicines and drinking water in a sealed bag'],
      doNot: ['Do not walk or drive through moving water — 15 cm can knock you down', 'Do not touch electrical switches with wet hands', 'Do not drink flood or tap water until officials say it is safe'],
      nextHour: ['Tell a family member your exact location', 'Pack dry food, torch, power bank and warm clothes', 'Listen to official radio / district alerts only'],
      tonight: ['Stay at the shelter or high ground even if water drops', 'Watch for snakes and open manholes near receding water', 'Boil or purify all drinking water']
    },
    heatwave: {
      doNow: ['Move the person to shade or the coolest room', 'Loosen clothing and cool the skin with wet cloths', 'Give small sips of water or ORS if they can swallow'],
      doNot: ['Do not give very cold water or ice baths suddenly', 'Do not leave children or elderly in parked vehicles', 'Do not work outdoors between 12:00 and 16:00'],
      nextHour: ['Check on elderly neighbours living alone', 'Keep curtains closed on sun-facing windows', 'Plan travel for early morning or evening'],
      tonight: ['Sleep in the coolest, ventilated space', 'Keep drinking water beside the bed', 'Seek care if vomiting, confusion or no sweating appears']
    },
    cyclone: {
      doNow: ['Stay indoors, away from windows and glass', 'Charge phones and power banks now', 'Store drinking water in clean covered containers'],
      doNot: ['Do not go out during the calm eye — winds return suddenly', 'Do not shelter under trees, hoardings or weak roofs', 'Do not touch fallen power lines'],
      nextHour: ['Secure loose objects that can fly', 'Keep documents and medicines in a waterproof pouch', 'Follow district administration evacuation orders immediately'],
      tonight: ['Stay inside until officials declare it safe', 'Use torch, not candles, near any gas smell', 'Report fallen lines and blocked roads to authorities']
    },
    earthquake: {
      doNow: ['Drop, cover and hold on during shaking', 'Move away from glass, shelves and outer walls', 'After shaking stops, leave by stairs to open ground'],
      doNot: ['Do not use lifts', 'Do not run back inside for belongings', 'Do not light matches if you smell gas'],
      nextHour: ['Expect aftershocks — stay in open areas', 'Check others for injuries and give first aid', 'Turn off gas and water if pipes are damaged'],
      tonight: ['Sleep in open ground or a relief shelter if walls are cracked', 'Keep shoes, torch and whistle beside you', 'Follow official building-safety announcements']
    }
  };

  function buildPlan(disaster, severity) {
    var base = PLANS[disaster] || PLANS.flood;
    var plan = { doNow: base.doNow.slice(), doNot: base.doNot.slice(),
                 nextHour: base.nextHour.slice(), tonight: base.tonight.slice() };
    if (severity && severity.callNow) {
      plan.doNow.unshift('CALL 112 NOW and state your location and what is happening');
    } else if (severity && severity.level === 'HIGH') {
      plan.doNow.unshift('Call 112 or your district helpline and register your location');
    }
    return plan;
  }

  var CHECKLIST = ['Drinking water (1 litre per person)', 'Phone + power bank, charged',
    'ID cards and important documents (photo on phone too)', 'Medicines for 3 days',
    'Torch and whistle', 'Dry food / biscuits', 'Cash in small notes',
    'Change of clothes in a sealed bag', 'Face masks and sanitiser'];

  /* Weather risk from an Open-Meteo current-conditions object.
     Pure function so the fallback path is testable without network. */
  function weatherRisk(current) {
    if (!current) return { level: 'UNKNOWN', notes: ['Live weather unavailable — showing labelled demo guidance'] };
    var notes = [], points = 0;
    var temp = current.temperature_2m, rain = current.precipitation,
        wind = current.wind_speed_10m;
    if (typeof temp === 'number') {
      if (temp >= 42) { points += 40; notes.push('Extreme heat ' + temp + '°C'); }
      else if (temp >= 38) { points += 25; notes.push('Severe heat ' + temp + '°C'); }
      else if (temp >= 35) { points += 10; notes.push('Hot ' + temp + '°C'); }
    }
    if (typeof rain === 'number' && rain > 0) {
      if (rain >= 15) { points += 40; notes.push('Very heavy rain now (' + rain + ' mm)'); }
      else if (rain >= 5) { points += 20; notes.push('Heavy rain now (' + rain + ' mm)'); }
      else { points += 5; notes.push('Rain now (' + rain + ' mm)'); }
    }
    if (typeof wind === 'number') {
      if (wind >= 60) { points += 40; notes.push('Dangerous wind ' + wind + ' km/h'); }
      else if (wind >= 40) { points += 20; notes.push('Strong wind ' + wind + ' km/h'); }
    }
    if (!notes.length) notes.push('No extreme heat, rain or wind in live readings');
    var level = points >= 60 ? 'CRITICAL' : points >= 35 ? 'HIGH' : points >= 15 ? 'MODERATE' : 'LOW';
    return { level: level, points: points, notes: notes };
  }

  function sosMessage(state) {
    state = state || {};
    var lines = ['SOS — I need help.',
      'Crisis: ' + ((DISASTERS[state.disaster] || {}).label || state.disaster || 'emergency'),
      'Location: ' + (state.city || 'not shared') +
        (state.coords ? ' (' + state.coords.lat.toFixed(4) + ', ' + state.coords.lon.toFixed(4) + ')' : ''),
      'Severity: ' + (state.level || 'unknown')];
    if (state.vulnerable) lines.push('A child / elderly / ill person is with me.');
    if (state.alone) lines.push('I am alone.');
    lines.push('Sent via LIFEBridge AI. Please call me back.');
    return lines.join('\n');
  }

  function detectDisaster(text) {
    var t = String(text || '').toLowerCase();
    if (/(flood|water rising|rain|drain|river)/.test(t)) return 'flood';
    if (/(heat|sun|temperature|dehydrat|heatstroke)/.test(t)) return 'heatwave';
    if (/(cyclone|storm|wind|hurricane)/.test(t)) return 'cyclone';
    if (/(earthquake|tremor|shaking|quake)/.test(t)) return 'earthquake';
    return null;
  }

  return { escapeHtml: escapeHtml, haversineKm: haversineKm,
    nearestPlaces: nearestPlaces, findRedFlags: findRedFlags,
    assessSeverity: assessSeverity, buildPlan: buildPlan,
    weatherRisk: weatherRisk, sosMessage: sosMessage,
    detectDisaster: detectDisaster, DISASTERS: DISASTERS, CHECKLIST: CHECKLIST };
});
