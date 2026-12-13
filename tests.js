/* Full test suite for LIFEBridge AI decision logic.
   Run: node tests.js   (exit code 0 = all pass)
   The same logic.js powers the in-app self-test panel in index.html. */
'use strict';
const assert = require('node:assert');
const L = require('./logic.js');

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✅ ' + name); }
  catch (e) { failed++; console.log('  ❌ ' + name + ' — ' + e.message); }
}

console.log('Security / escaping');
test('escapeHtml neutralises tags and quotes', () =>
  assert.strictEqual(L.escapeHtml('<a href="x">\'&</a>'),
    '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&lt;/a&gt;'));
test('escapeHtml handles null/undefined', () => {
  assert.strictEqual(L.escapeHtml(null), ''); assert.strictEqual(L.escapeHtml(undefined), ''); });

console.log('Severity engine');
test('red-flag words force CRITICAL + callNow', () => {
  const s = L.assessSeverity({ freeText: 'we are trapped upstairs' });
  assert.strictEqual(s.level, 'CRITICAL'); assert.strictEqual(s.callNow, true); });
test('chest pain is a red flag', () =>
  assert.ok(L.findRedFlags('he has chest pain').length > 0));
test('safe + improving stays LOW, no call', () => {
  const s = L.assessSeverity({ exposure: 'safe', trend: 'improving' });
  assert.strictEqual(s.level, 'LOW'); assert.strictEqual(s.callNow, false); });
test('inside + worsening + vulnerable >= HIGH', () =>
  assert.ok(['HIGH', 'CRITICAL'].includes(
    L.assessSeverity({ exposure: 'inside', trend: 'worsening', vulnerable: true }).level)));
test('score capped at 100 and floored at 0', () => {
  assert.ok(L.assessSeverity({ exposure: 'trapped', trend: 'worsening', vulnerable: true,
    alone: true, noWater: true, noPower: true, night: true }).score <= 100);
  assert.ok(L.assessSeverity({ trend: 'improving' }).score >= 0); });
test('every point is explained in reasons', () =>
  assert.ok(L.assessSeverity({ exposure: 'inside' }).reasons.length > 0));
test('empty input does not crash', () =>
  assert.strictEqual(L.assessSeverity().level, 'LOW'));

console.log('Plans');
test('each disaster has doNow/doNot/nextHour/tonight', () => {
  for (const d of Object.keys(L.DISASTERS)) {
    const p = L.buildPlan(d, null);
    for (const k of ['doNow', 'doNot', 'nextHour', 'tonight'])
      assert.ok(p[k].length >= 3, d + '.' + k); } });
test('critical plan starts with CALL 112', () =>
  assert.ok(L.buildPlan('flood', { callNow: true, level: 'CRITICAL' }).doNow[0].includes('112')));
test('high plan registers with helpline', () =>
  assert.ok(L.buildPlan('flood', { callNow: false, level: 'HIGH' }).doNow[0].includes('112')));
test('unknown disaster falls back safely', () =>
  assert.ok(L.buildPlan('volcano', null).doNow.length > 0));
test('plan copies do not mutate the template', () => {
  L.buildPlan('flood', { callNow: true, level: 'CRITICAL' });
  assert.ok(!L.buildPlan('flood', null).doNow[0].includes('CALL 112 NOW')); });

console.log('Location');
test('haversine same point = 0', () =>
  assert.strictEqual(L.haversineKm({ lat: 23, lon: 72 }, { lat: 23, lon: 72 }), 0));
test('haversine Ahmedabad–Hyderabad ≈ 800–900 km', () => {
  const km = L.haversineKm({ lat: 23.0225, lon: 72.5714 }, { lat: 17.385, lon: 78.4867 });
  assert.ok(km > 800 && km < 900, String(km)); });
test('nearestPlaces sorts and limits', () => {
  const r = L.nearestPlaces({ lat: 0, lon: 0 },
    [{ lat: 2, lon: 2 }, { lat: 0.1, lon: 0.1 }, { lat: 1, lon: 1 }], 2);
  assert.strictEqual(r.length, 2); assert.strictEqual(r[0].lat, 0.1); });
test('nearestPlaces guards bad input', () => {
  assert.deepStrictEqual(L.nearestPlaces(null, []), []);
  assert.deepStrictEqual(L.nearestPlaces({ lat: 0, lon: 0 }, null), []); });

console.log('Weather risk');
test('44°C is not LOW risk', () =>
  assert.notStrictEqual(L.weatherRisk({ temperature_2m: 44, precipitation: 0, wind_speed_10m: 5 }).level, 'LOW'));
test('heavy rain + strong wind escalates', () =>
  assert.ok(['HIGH', 'CRITICAL'].includes(
    L.weatherRisk({ temperature_2m: 28, precipitation: 20, wind_speed_10m: 50 }).level)));
test('calm weather is LOW', () =>
  assert.strictEqual(L.weatherRisk({ temperature_2m: 28, precipitation: 0, wind_speed_10m: 8 }).level, 'LOW'));
test('missing weather is UNKNOWN with labelled fallback', () => {
  const r = L.weatherRisk(null);
  assert.strictEqual(r.level, 'UNKNOWN'); assert.ok(r.notes[0].includes('unavailable')); });

console.log('SOS + detection + checklist');
test('SOS contains crisis, city, severity', () => {
  const m = L.sosMessage({ disaster: 'flood', city: 'Ahmedabad', level: 'HIGH' });
  assert.ok(m.includes('Flood') && m.includes('Ahmedabad') && m.includes('HIGH')); });
test('SOS includes coordinates when shared', () =>
  assert.ok(L.sosMessage({ coords: { lat: 23.0225, lon: 72.5714 } }).includes('23.0225')));
test('detectDisaster from free text', () => {
  assert.strictEqual(L.detectDisaster('water rising in our street'), 'flood');
  assert.strictEqual(L.detectDisaster('extreme heat today'), 'heatwave');
  assert.strictEqual(L.detectDisaster('earthquake tremor felt'), 'earthquake');
  assert.strictEqual(L.detectDisaster('hello there'), null); });
test('checklist covers water, documents, medicines', () => {
  const c = L.CHECKLIST.join(' ');
  assert.ok(c.includes('Drinking water') && c.includes('documents') && c.includes('Medicines')); });

console.log('\n' + passed + '/' + (passed + failed) + ' tests passed');
process.exit(failed ? 1 : 0);
