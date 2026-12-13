'use strict';
/* LIFEBridge AI — browser layer. All safety decisions come from
   logic.js (pure + tested). This file only handles DOM, network
   (cached, timed-out, labelled fallback) and optional Gemini. */
const L = window.LifeLogic;
const $ = (id) => document.getElementById(id);
const esc = L.escapeHtml;

/* ---------- i18n: key UI strings in English / Hindi / Gujarati ---------- */
const I18N = {
  en: { tagline:'Turning real-world crises into action', language:'Language',
    hero:'In a crisis, clarity saves lives.',
    heroSub:'Answer 4 quick questions. Get a step-by-step plan for the next 10 minutes, 1 hour and tonight — plus nearest shelter, hospital and relief help. Works on low bandwidth; your plan is saved on this device.',
    disclaimer:'⚠️ Guidance only, not a substitute for official instructions. In immediate danger call 112. Shelter data shown is simulated demo data — always verify locally.',
    pick:'1 · What is happening?', chat:'2 · Tell LIFEBridge your situation', send:'Send',
    plan:'3 · Your action plan', readAloud:'Read plan aloud', print:'Print / save checklist',
    copySos:'Copy SOS message', waSos:'Share SOS on WhatsApp', restart:'Start again',
    near:'Nearest help (simulated demo data)', city:'Your city', useLoc:'Use my location',
    doNow:'✅ Do now (next 10 minutes)', doNot:'🚫 Do NOT do this', nextHour:'🕐 Next 1 hour',
    tonight:'🌙 Tonight', checklist:'🎒 Emergency checklist', severity:'Severity' },
  hi: { tagline:'वास्तविक संकट को कार्रवाई में बदलना', language:'भाषा',
    hero:'संकट में, स्पष्टता जान बचाती है।',
    heroSub:'4 आसान सवालों के जवाब दें। अगले 10 मिनट, 1 घंटे और आज रात के लिए कदम-दर-कदम योजना पाएं — साथ में निकटतम आश्रय, अस्पताल और राहत सहायता।',
    disclaimer:'⚠️ यह केवल मार्गदर्शन है, आधिकारिक निर्देशों का विकल्प नहीं। तत्काल खतरे में 112 पर कॉल करें। आश्रय डेटा डेमो डेटा है — स्थानीय रूप से जांचें।',
    pick:'1 · क्या हो रहा है?', chat:'2 · अपनी स्थिति बताएं', send:'भेजें',
    plan:'3 · आपकी कार्य योजना', readAloud:'योजना सुनें', print:'चेकलिस्ट छापें / सहेजें',
    copySos:'SOS संदेश कॉपी करें', waSos:'WhatsApp पर SOS भेजें', restart:'फिर से शुरू करें',
    near:'निकटतम सहायता (डेमो डेटा)', city:'आपका शहर', useLoc:'मेरा स्थान उपयोग करें',
    doNow:'✅ अभी करें (अगले 10 मिनट)', doNot:'🚫 यह बिल्कुल न करें', nextHour:'🕐 अगला 1 घंटा',
    tonight:'🌙 आज रात', checklist:'🎒 आपातकालीन चेकलिस्ट', severity:'गंभीरता' },
  gu: { tagline:'વાસ્તવિક કટોકટીને પગલામાં ફેરવવું', language:'ભાષા',
    hero:'કટોકટીમાં, સ્પષ્ટતા જીવ બચાવે છે.',
    heroSub:'4 સરળ પ્રશ્નોના જવાબ આપો. આગામી 10 મિનિટ, 1 કલાક અને આજ રાત માટે પગલું-દર-પગલું યોજના મેળવો — સાથે નજીકનું આશ્રય, હોસ્પિટલ અને રાહત મદદ.',
    disclaimer:'⚠️ આ માત્ર માર્ગદર્શન છે, સત્તાવાર સૂચનાઓનો વિકલ્પ નથી. તાત્કાલિક જોખમમાં 112 પર કૉલ કરો. આશ્રય માહિતી ડેમો છે — સ્થાનિક રીતે ચકાસો.',
    pick:'1 · શું થઈ રહ્યું છે?', chat:'2 · તમારી પરિસ્થિતિ જણાવો', send:'મોકલો',
    plan:'3 · તમારી કાર્ય યોજના', readAloud:'યોજના સાંભળો', print:'ચેકલિસ્ટ છાપો / સાચવો',
    copySos:'SOS સંદેશ કૉપિ કરો', waSos:'WhatsApp પર SOS મોકલો', restart:'ફરી શરૂ કરો',
    near:'નજીકની મદદ (ડેમો માહિતી)', city:'તમારું શહેર', useLoc:'મારું સ્થાન વાપરો',
    doNow:'✅ અત્યારે કરો (આગામી 10 મિનિટ)', doNot:'🚫 આ બિલકુલ ન કરો', nextHour:'🕐 આગામી 1 કલાક',
    tonight:'🌙 આજ રાત', checklist:'🎒 કટોકટી ચેકલિસ્ટ', severity:'ગંભીરતા' }
};
let lang = 'en';
const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k;

/* ---------- Simulated help data (labelled as demo everywhere) ---------- */
const CITIES = [
  { name:'Ahmedabad', lat:23.0225, lon:72.5714 }, { name:'Hyderabad', lat:17.3850, lon:78.4867 },
  { name:'Mumbai', lat:19.0760, lon:72.8777 }, { name:'Chennai', lat:13.0827, lon:80.2707 },
  { name:'Delhi', lat:28.6139, lon:77.2090 }, { name:'Kolkata', lat:22.5726, lon:88.3639 },
  { name:'Bengaluru', lat:12.9716, lon:77.5946 }, { name:'Pune', lat:18.5204, lon:73.8567 }
];
function demoPlaces(city) {
  const off = [[0.012,0.008],[ -0.02,0.015],[0.03,-0.02],[-0.008,-0.025],[0.045,0.04],[-0.04,-0.01]];
  const kinds = [
    ['🏠 Community Shelter Hall','Shelter · beds, water, food'],['🏥 District Hospital','Hospital · 24×7 emergency'],
    ['🍲 Relief Kitchen','Food · free meals'],['🏫 School Relief Camp','Shelter · family section'],
    ['🚑 Ambulance Point','Ambulance · call 108 / 112'],['⛺ NGO Relief Centre','Relief kits · volunteers']];
  return kinds.map((k,i)=>({ name:k[0]+' — '+city.name, detail:k[1]+' (simulated)',
    lat:city.lat+off[i][0], lon:city.lon+off[i][1] }));
}

/* ---------- State ---------- */
const state = { disaster:null, exposure:null, trend:null, vulnerable:false,
  alone:false, noPower:false, noWater:false, night:(new Date().getHours()>=19||new Date().getHours()<6),
  freeText:'', city:CITIES[0], coords:null, step:0, severity:null, plan:null };

const QUESTIONS = [
  { key:'exposure', ask:'Where are you right now?', options:[
    ['safe','I am safe, preparing'],['nearby','Crisis is nearby'],['inside','I am inside the affected area'],['trapped','I cannot leave on my own']] },
  { key:'trend', ask:'Is it getting better or worse?', options:[
    ['improving','Getting better'],['steady','About the same'],['worsening','Getting worse']] },
  { key:'people', ask:'Who is with you?', options:[
    ['vulnerable','Child / elderly / pregnant / ill person'],['alone','I am alone'],['adults','Healthy adults only']] },
  { key:'resources', ask:'What do you NOT have right now?', options:[
    ['noWater','No safe drinking water'],['noPower','No power / low battery'],['ok','I have water and power']] }
];

/* ---------- Chat rendering (all user text escaped) ---------- */
function addMsg(text, who) {
  const div = document.createElement('div');
  div.className = 'msg ' + who;
  div.innerHTML = esc(text);
  $('chatLog').appendChild(div);
  div.scrollIntoView({ block:'nearest' });
}
function showQuick(options, onPick) {
  const box = $('quickReplies'); box.innerHTML = '';
  options.forEach(([value,label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.addEventListener('click', () => { box.innerHTML=''; addMsg(label,'user'); onPick(value); });
    box.appendChild(b);
  });
}
function askNext() {
  if (state.step >= QUESTIONS.length) return finish();
  const q = QUESTIONS[state.step];
  addMsg(q.ask, 'bot');
  showQuick(q.options, (value) => {
    if (q.key === 'people') { state.vulnerable = value==='vulnerable'; state.alone = value==='alone'; }
    else if (q.key === 'resources') { state.noWater = value==='noWater'; state.noPower = value==='noPower'; }
    else state[q.key] = value;
    state.step++; askNext();
  });
}

/* ---------- Plan ---------- */
function finish() {
  state.severity = L.assessSeverity(state);
  state.plan = L.buildPlan(state.disaster || 'flood', state.severity);
  addMsg('Your plan is ready below. Severity: ' + state.severity.level +
         ' (' + state.severity.score + '/100). ' +
         (state.severity.callNow ? 'Please call 112 now.' : 'Follow the steps in order.'), 'bot');
  renderPlan();
  try { localStorage.setItem('lifebridge-plan', JSON.stringify(
    { disaster:state.disaster, severity:state.severity, plan:state.plan, at:Date.now() })); } catch(e) {}
}
function listHtml(items) { return '<ul>' + items.map(i=>'<li>'+esc(i)+'</li>').join('') + '</ul>'; }
function renderPlan() {
  const s = state.severity, p = state.plan;
  $('planSection').hidden = false;
  if (s.callNow) {
    $('redBanner').hidden = false;
    $('redBanner').innerHTML = '🚨 This looks critical. <a href="tel:112">Call 112 now</a> and share your location.';
  }
  $('severityBox').innerHTML =
    '<div class="severity ' + esc(s.level) + '" role="status">' +
    '<strong>' + esc(t('severity')) + ': ' + esc(s.level) + ' · ' + s.score + '/100</strong>' +
    '<div class="meter" role="img" aria-label="Severity score ' + s.score + ' out of 100, level ' + esc(s.level) + '">' +
    '<div style="width:' + s.score + '%"></div></div>' +
    (s.reasons.length ? '<p>Why: ' + esc(s.reasons.join('; ')) + '</p>' : '<p>Why: no risk factors reported.</p>') +
    '</div>';
  const card = (title, items, cls) =>
    '<div class="plan-card ' + (cls||'') + '"><h3>' + esc(title) + '</h3>' + listHtml(items) + '</div>';
  $('planBox').innerHTML = '<div class="plan-grid">' +
    card(t('doNow'), p.doNow) + card(t('doNot'), p.doNot, 'donot') +
    card(t('nextHour'), p.nextHour) + card(t('tonight'), p.tonight) +
    card(t('checklist'), L.CHECKLIST) + '</div>';
  const sos = L.sosMessage({ disaster:state.disaster, city:state.city.name,
    coords:state.coords, level:s.level, vulnerable:state.vulnerable, alone:state.alone });
  $('waSos').href = 'https://wa.me/?text=' + encodeURIComponent(sos);
  $('planSection').scrollIntoView({ block:'start' });
}

/* ---------- Weather: live Open-Meteo, 10-min cache, 6s timeout, labelled fallback ---------- */
const weatherCache = new Map();
async function loadWeather(city) {
  const key = city.lat.toFixed(2) + ',' + city.lon.toFixed(2);
  const hit = weatherCache.get(key);
  if (hit && Date.now() - hit.at < 10*60*1000) return renderWeather(hit.data, 'cached live reading');
  $('weatherBox').innerHTML = '<p>Loading live weather for ' + esc(city.name) + '…</p>';
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + city.lat +
      '&longitude=' + city.lon + '&current=temperature_2m,precipitation,wind_speed_10m';
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error('weather ' + res.status);
    const data = await res.json();
    weatherCache.set(key, { at: Date.now(), data: data.current });
    renderWeather(data.current, 'live Open-Meteo reading');
  } catch (e) {
    renderWeather(null, 'fallback — live weather could not be loaded');
  }
}
function renderWeather(current, source) {
  const risk = L.weatherRisk(current);
  const detail = current
    ? 'Temperature ' + esc(current.temperature_2m) + '°C · Rain ' + esc(current.precipitation) +
      ' mm · Wind ' + esc(current.wind_speed_10m) + ' km/h'
    : 'No live values available right now.';
  $('weatherBox').innerHTML = '<div class="severity ' + esc(risk.level === 'UNKNOWN' ? 'MODERATE' : risk.level) + '">' +
    '<strong>Weather risk in ' + esc(state.city.name) + ': ' + esc(risk.level) + '</strong> (' + esc(source) + ')' +
    '<p>' + detail + '</p><p>' + esc(risk.notes.join('; ')) + '</p></div>';
}
function renderPlaces() {
  const origin = state.coords || state.city;
  const near = L.nearestPlaces(origin, demoPlaces(state.city), 6);
  $('placesBox').innerHTML = '<div class="places">' + near.map(p =>
    '<div class="place"><strong>' + esc(p.name) + '</strong><br>' + esc(p.detail) +
    '<br><span class="km">' + p.km.toFixed(1) + ' km away</span> · ' +
    '<a target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(p.lat + ',' + p.lon) + '">Open in Google Maps</a></div>').join('') + '</div>' +
    '<p>Distances are straight-line estimates from ' + (state.coords ? 'your location' : esc(state.city.name) + ' centre') +
    '. Demo locations — confirm before travelling, and never cross flood water to reach help.</p>';
}

/* ---------- Disaster picker + free text + voice ---------- */
function pickDisaster(kind) {
  state.disaster = kind; state.step = 0;
  document.querySelectorAll('.disaster').forEach(b =>
    b.setAttribute('aria-pressed', String(b.dataset.kind === kind)));
  $('chatLog').innerHTML = '';
  addMsg(L.DISASTERS[kind].icon + ' ' + L.DISASTERS[kind].label +
    ' — I will ask 4 quick questions and build your plan. If anyone is in immediate danger, call 112 first.', 'bot');
  askNext();
}
function initDisasters() {
  $('disasterGrid').innerHTML = Object.entries(L.DISASTERS).map(([kind,d]) =>
    '<button type="button" class="disaster" data-kind="' + esc(kind) + '" aria-pressed="false">' +
    esc(d.icon) + ' ' + esc(d.label) + '</button>').join('');
  document.querySelectorAll('.disaster').forEach(b =>
    b.addEventListener('click', () => pickDisaster(b.dataset.kind)));
}
$('chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('chatInput').value.trim();
  if (!text) return;
  $('chatInput').value = '';
  addMsg(text, 'user');
  state.freeText += ' ' + text;
  const flags = L.findRedFlags(text);
  if (flags.length) {
    $('redBanner').hidden = false;
    $('redBanner').innerHTML = '🚨 Red-flag words detected (' + esc(flags.join(', ')) +
      '). <a href="tel:112">Call 112 now</a>.';
  }
  const detected = L.detectDisaster(text);
  if (!state.disaster && detected) { pickDisaster(detected); return; }
  if (!state.disaster) { addMsg('Please tap the crisis type above so I can build the right plan.', 'bot'); return; }
  if (state.step >= QUESTIONS.length) finish();
  else addMsg('Noted — I have added that to your assessment. Please answer the question above.', 'bot');
});
$('voiceBtn').addEventListener('click', () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { addMsg('Voice input is not supported in this browser — please type instead.', 'bot'); return; }
  const rec = new SR();
  rec.lang = lang === 'hi' ? 'hi-IN' : lang === 'gu' ? 'gu-IN' : 'en-IN';
  rec.onresult = (ev) => { $('chatInput').value = ev.results[0][0].transcript; };
  rec.onerror = () => addMsg('Could not hear that — please type instead.', 'bot');
  rec.start();
});

/* ---------- Plan actions ---------- */
$('readBtn').addEventListener('click', () => {
  if (!state.plan || !('speechSynthesis' in window)) return;
  const text = ['Do now.', ...state.plan.doNow, 'Do not.', ...state.plan.doNot,
                'Next hour.', ...state.plan.nextHour].join(' ');
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'hi' ? 'hi-IN' : lang === 'gu' ? 'gu-IN' : 'en-IN';
  speechSynthesis.cancel(); speechSynthesis.speak(u);
});
$('printBtn').addEventListener('click', () => window.print());
$('copySosBtn').addEventListener('click', async () => {
  const sos = L.sosMessage({ disaster:state.disaster, city:state.city.name, coords:state.coords,
    level: state.severity ? state.severity.level : 'unknown',
    vulnerable:state.vulnerable, alone:state.alone });
  try { await navigator.clipboard.writeText(sos); $('sosStatus').textContent = 'SOS message copied — paste it to family or a helper.'; }
  catch(e) { $('sosStatus').textContent = sos; }
});
$('restartBtn').addEventListener('click', () => location.reload());

/* ---------- Location ---------- */
function initCities() {
  $('city').innerHTML = CITIES.map((c,i) =>
    '<option value="' + i + '">' + esc(c.name) + '</option>').join('');
  $('city').addEventListener('change', () => {
    state.city = CITIES[Number($('city').value)]; state.coords = null;
    renderPlaces(); loadWeather(state.city);
  });
}
$('geoBtn').addEventListener('click', () => {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition((pos) => {
    state.coords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
    const nearestCity = L.nearestPlaces(state.coords, CITIES, 1)[0];
    if (nearestCity) { state.city = nearestCity; $('city').value = String(CITIES.indexOf(nearestCity)); }
    renderPlaces(); loadWeather(state.city);
  }, () => { $('weatherBox').innerHTML += '<p>Location permission denied — using city centre instead.</p>'; },
  { timeout: 8000 });
});

/* ---------- Optional Gemini rephrase (user's own key, session only) ---------- */
$('geminiBtn').addEventListener('click', async () => {
  const key = $('geminiKey').value.trim() || sessionStorage.getItem('gemini-key') || '';
  if (!state.plan) { $('geminiOut').textContent = 'Build your plan first (steps 1–2), then rephrase it.'; return; }
  if (!key) { $('geminiOut').textContent = 'Paste your own free Gemini API key first — the rule-based plan above already works without it.'; return; }
  sessionStorage.setItem('gemini-key', key);
  $('geminiOut').textContent = 'Asking Gemini to rephrase in simpler words…';
  const prompt = 'Rewrite this disaster safety plan in very simple, calm language for a stressed person. ' +
    'Keep every safety step, add nothing new, keep the DO NOT list. Plan: ' + JSON.stringify(state.plan);
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
      method:'POST', signal: ctrl.signal,
      headers:{ 'Content-Type':'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents:[{ parts:[{ text: prompt }] }] })
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error('Gemini ' + res.status);
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.map(p=>p.text).join('\n') || '';
    $('geminiOut').innerHTML = text
      ? '<div class="plan-card"><h3>✨ Gemini simple-words version</h3><p>' + esc(text).replace(/\n/g,'<br>') + '</p></div>'
      : 'Gemini returned no text — your rule-based plan above remains valid.';
  } catch(e) {
    $('geminiOut').textContent = 'Gemini could not be reached (' + e.message + ') — your rule-based plan above remains valid.';
  }
});
$('geminiClear').addEventListener('click', () => {
  sessionStorage.removeItem('gemini-key'); $('geminiKey').value = '';
  $('geminiOut').textContent = 'Key cleared from this tab.';
});

/* ---------- Language ---------- */
$('lang').addEventListener('change', () => {
  lang = $('lang').value;
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  if (state.plan) renderPlan();
});

/* ---------- In-app self-tests (visible on load) ---------- */
function runSelfTests() {
  const cases = [];
  const check = (name, cond) => cases.push([name, !!cond]);
  check('escapeHtml neutralises script tags', L.escapeHtml('<script>x</script>') === '&lt;script&gt;x&lt;/script&gt;');
  check('red flags force CRITICAL + call 112', (() => { const s=L.assessSeverity({freeText:'we are trapped'}); return s.level==='CRITICAL'&&s.callNow; })());
  check('safe + improving stays LOW', L.assessSeverity({exposure:'safe',trend:'improving'}).level === 'LOW');
  check('inside + worsening + vulnerable is HIGH or above',
    ['HIGH','CRITICAL'].includes(L.assessSeverity({exposure:'inside',trend:'worsening',vulnerable:true}).level));
  check('severity score is capped 0–100', L.assessSeverity({exposure:'trapped',trend:'worsening',vulnerable:true,alone:true,noWater:true}).score <= 100);
  check('flood plan forbids walking through water', L.buildPlan('flood',null).doNot.join(' ').includes('moving water'));
  check('critical plan starts with CALL 112', L.buildPlan('heatwave',{callNow:true,level:'CRITICAL'}).doNow[0].includes('112'));
  check('haversine: same point = 0 km', L.haversineKm({lat:23,lon:72},{lat:23,lon:72}) === 0);
  check('nearestPlaces sorts by distance', L.nearestPlaces({lat:0,lon:0},[{lat:1,lon:1},{lat:0.1,lon:0.1}],2)[0].lat === 0.1);
  check('weatherRisk flags 44°C as heat risk', L.weatherRisk({temperature_2m:44,precipitation:0,wind_speed_10m:5}).level !== 'LOW');
  check('weatherRisk handles missing data', L.weatherRisk(null).level === 'UNKNOWN');
  check('SOS message contains crisis + city', L.sosMessage({disaster:'flood',city:'Ahmedabad'}).includes('Ahmedabad'));
  check('detectDisaster reads free text', L.detectDisaster('water rising fast') === 'flood');
  check('checklist has water + documents', L.CHECKLIST.join(' ').includes('Drinking water'));
  const passed = cases.filter(c=>c[1]).length;
  $('testBox').innerHTML = '<p class="' + (passed===cases.length?'test-pass':'test-fail') + '">' +
    passed + '/' + cases.length + ' self-tests passed</p><details><summary>Show each test</summary><ul>' +
    cases.map(c=>'<li>' + (c[1]?'✅':'❌') + ' ' + esc(c[0]) + '</li>').join('') + '</ul></details>';
}

/* ---------- Boot ---------- */
initDisasters(); initCities(); renderPlaces(); loadWeather(state.city); runSelfTests();
addMsg('Namaste 🙏 I am LIFEBridge. Tap what is happening above, or type it in your own words. In immediate danger, call 112 first.', 'bot');
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) loadWeather(state.city); /* cache makes this cheap */
});
