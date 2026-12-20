'use strict';
// A/B-mechanisme: data/tests.json, src/ab/kop.js (het scriptje in de kop) en wat meet.js ermee doet. Uitleg: docs/tests.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const tests = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'tests.json'), 'utf8')).tests;
const dist = path.join(ROOT, 'dist');
const heeftDist = fs.existsSync(path.join(dist, 'index.html'));

function htmlBestanden(map, uit = []) {
  for (const f of fs.readdirSync(map, { withFileTypes: true })) {
    const p = path.join(map, f.name);
    if (f.isDirectory()) { if (f.name !== 'assets') htmlBestanden(p, uit); } else if (f.name.endsWith('.html')) uit.push(p);
  }
  return uit;
}

test('data/tests.json: namen, varianten en de schakelaar kloppen', () => {
  const namen = new Set();
  for (const t of tests) {
    assert.match(t.naam, /^[a-z][a-z0-9-]{0,29}$/, t.naam);
    assert.ok(!namen.has(t.naam), 'dubbele naam ' + t.naam); namen.add(t.naam);
    assert.ok(Array.isArray(t.varianten) && t.varianten.length >= 2 && t.varianten.length <= 5, t.naam);
    assert.ok(t.varianten.every(v => /^[a-z0-9]{1,12}$/.test(v)), t.naam);
    assert.equal(new Set(t.varianten).size, t.varianten.length, t.naam);
    assert.equal(typeof t.aan, 'boolean', t.naam);
    assert.ok(String(t.omschrijving || '').trim(), 'omschrijving ontbreekt bij ' + t.naam);
    if (t.gewichten) assert.equal(t.gewichten.length, t.varianten.length, t.naam);
  }
});

test('standaard staat elke test uit, en het voorbeeld bestaat', () => {
  assert.ok(tests.length >= 1);
  assert.ok(tests.some(t => t.naam === 'voorbeeld-knoptekst' && t.aan === false));
});

test('een test die uit staat laat niets achter in de HTML: geen script, geen attribuut', { skip: !heeftDist && 'dist/ ontbreekt (draai eerst python build.py)' }, () => {
  const bestanden = htmlBestanden(dist);
  assert.ok(bestanden.length > 100);
  const uit = tests.filter(t => !t.aan);
  const aan = tests.filter(t => t.aan);
  for (const f of bestanden) {
    const h = fs.readFileSync(f, 'utf8');
    for (const t of uit) {
      assert.ok(!h.includes('data-ab-' + t.naam), `${path.relative(dist, f)}: data-ab-${t.naam}`);
      assert.ok(!h.includes('pp-ab-' + t.naam), `${path.relative(dist, f)}: pp-ab-${t.naam}`);
    }
    if (!aan.length) {
      assert.ok(!/PPAB|pp-ab-|data-ab-/.test(h), `${path.relative(dist, f)}: iets van A/B terwijl alles uit staat`);
    } else {
      // staat er een test aan: het scriptje komt vóór de CSS, zodat de pagina niet verspringt
      if (/<link rel="stylesheet"/.test(h)) {
        assert.ok(h.indexOf('pp-ab-') > -1 && h.indexOf('pp-ab-') < h.indexOf('<link rel="stylesheet"'), `${path.relative(dist, f)}: scriptje na de CSS`);
      }
    }
  }
});

/* ---------- het scriptje zelf, in Node met een nagemaakte browser ---------- */
const bron = fs.readFileSync(path.join(ROOT, 'src', 'ab', 'kop.js'), 'utf8');
// zoals build.py het inline zet: zonder de uitleg bovenaan, met de tests erin
const kopCode = lijst => bron.replace(/^\/\*[\s\S]*?\*\/\s*/, '').replace('__AB_TESTS__', JSON.stringify(lijst));
function draai(testLijst, { opslag = {}, kapotOpslag = false, schrijfKapot = false, random = 0.1 } = {}) {
  const attrs = {};
  const w = {
    document: { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } } },
    get localStorage() {
      if (kapotOpslag) throw new Error('geblokkeerd');
      return { getItem: k => (k in opslag ? opslag[k] : null), setItem: (k, v) => { if (schrijfKapot) throw new Error('vol'); opslag[k] = v; } };
    }
  };
  const oud = Math.random; Math.random = () => random;
  try { new Function('window', kopCode(testLijst))(w); }
  finally { Math.random = oud; }
  return { w, attrs, opslag };
}

test('kop.js: een nieuwe bezoeker krijgt een variant, die blijft staan', () => {
  const lijst = [['knop', ['a', 'b'], null]];
  const eerste = draai(lijst, { random: 0.9 });
  assert.equal(eerste.attrs['data-ab-knop'], 'b');
  assert.deepEqual(eerste.w.PPAB, { knop: 'b' });
  assert.equal(eerste.opslag['pp-ab-knop'], 'b');
  // een volgend bezoek, andere dobbelsteen: nog steeds b
  const tweede = draai(lijst, { opslag: eerste.opslag, random: 0.0 });
  assert.equal(tweede.attrs['data-ab-knop'], 'b');
  assert.equal(draai(lijst, { random: 0.1 }).attrs['data-ab-knop'], 'a');
});

test('kop.js: kan er niets bewaard worden, dan altijd variant a', () => {
  const lijst = [['knop', ['a', 'b'], null]];
  assert.equal(draai(lijst, { kapotOpslag: true, random: 0.99 }).attrs['data-ab-knop'], 'a');
  assert.equal(draai(lijst, { schrijfKapot: true, random: 0.99 }).attrs['data-ab-knop'], 'a');
});

test('kop.js: een opgeslagen waarde die niet meer bestaat wordt opnieuw gekozen', () => {
  const r = draai([['knop', ['a', 'b'], null]], { opslag: { 'pp-ab-knop': 'c' }, random: 0.9 });
  assert.equal(r.attrs['data-ab-knop'], 'b');
  assert.equal(r.opslag['pp-ab-knop'], 'b');
});

test('kop.js: gewichten en meerdere tests', () => {
  const lijst = [['een', ['a', 'b'], [9, 1]], ['twee', ['a', 'b', 'c'], null]];
  assert.equal(draai(lijst, { random: 0.85 }).attrs['data-ab-een'], 'a', '9 van 10 is a');
  assert.equal(draai(lijst, { random: 0.95 }).attrs['data-ab-een'], 'b');
  assert.equal(draai(lijst, { random: 0.5 }).attrs['data-ab-twee'], 'b');
  assert.equal(draai(lijst, { random: 0.99 }).attrs['data-ab-twee'], 'c');
  assert.deepEqual(Object.keys(draai(lijst).w.PPAB), ['een', 'twee']);
});

test('kop.js: bewaart niets persoonlijks, alleen de variant onder pp-ab-<naam>', () => {
  const r = draai([['knop', ['a', 'b'], null]], { random: 0.9 });
  assert.deepEqual(Object.keys(r.opslag), ['pp-ab-knop']);
  assert.ok(!/document\.cookie|navigator|screen|userAgent|fetch\(|XMLHttpRequest/.test(kopCode([])));
});

test('kop.js: zonder tests of bij een fout gebeurt er niets ergs', () => {
  const leeg = draai([]);
  assert.deepEqual(leeg.w.PPAB, {});
  assert.deepEqual(leeg.attrs, {});
  const stuk = { };
  assert.doesNotThrow(() => new Function('window', kopCode([['x', ['a', 'b'], null]]))(stuk));
});

/* ---------- meet.js: variant mee naar Umami ---------- */
function metMeet(ab, extra = {}) {
  const getelde = [], luisteraars = {};
  global.window = { PPAB: ab, umami: { track: (n, e) => getelde.push([n, e]) }, addEventListener: (t, f) => { (luisteraars[t] = luisteraars[t] || []).push(f); }, ...extra };
  delete require.cache[require.resolve('../src/assets/js/meet.js')];
  const M = require('../src/assets/js/meet.js');
  return { M, getelde, luisteraars };
}
test.afterEach(() => { delete global.window; });

test('meet.js: met een test aan krijgt elke gebeurtenis de variant mee, de eigen eigenschappen gaan voor', () => {
  const { M, getelde } = metMeet({ knop: 'b', kleur: 'a' });
  M.event('koopknop', { plek: 'parfum' });
  M.event('link-gekopieerd');
  assert.deepEqual(getelde[0], ['koopknop', { 'ab-knop': 'b', 'ab-kleur': 'a', plek: 'parfum' }]);
  assert.deepEqual(getelde[1], ['link-gekopieerd', { 'ab-knop': 'b', 'ab-kleur': 'a' }]);
});

test('meet.js: zonder test blijft alles zoals het was (geen extra eigenschappen)', () => {
  const { M, getelde } = metMeet(undefined);
  M.event('koopknop', { plek: 'parfum' });
  M.event('link-gekopieerd');
  assert.deepEqual(getelde, [['koopknop', { plek: 'parfum' }], ['link-gekopieerd', undefined]]);
  const leeg = metMeet({});
  leeg.M.event('x');
  assert.deepEqual(leeg.getelde, [['x', undefined]]);
});

test('meet.js: ab-weergave één keer per test, en een luisteraar die Umami-klikken van de variant voorziet', () => {
  const { M, getelde, luisteraars } = metMeet({ knop: 'b' }, { document: {} });
  assert.deepEqual(getelde, [['ab-weergave', { test: 'knop', variant: 'b' }]]);
  (luisteraars.load || []).forEach(f => f());
  assert.equal(getelde.length, 1, 'niet nog een keer bij load');
  assert.equal(luisteraars.click.length, 1);
  const attrs = {};
  const el = { setAttribute: (k, v) => { attrs[k] = v; } };
  luisteraars.click[0]({ target: { closest: s => (s === '[data-umami-event]' ? el : null) } });
  assert.deepEqual(attrs, { 'data-umami-event-ab-knop': 'b' });
  assert.doesNotThrow(() => luisteraars.click[0]({ target: { closest: () => null } }));
  assert.doesNotThrow(() => luisteraars.click[0]({}));
});

test('meet.js: zonder test geen luisteraar en geen weergave', () => {
  const { getelde, luisteraars } = metMeet(undefined, { document: {} });
  assert.deepEqual(getelde, []);
  assert.deepEqual(luisteraars, {});
});

test('meet.js: is de teller er nog niet bij het laden, dan volgt ab-weergave bij window load', () => {
  const getelde = [], luisteraars = {};
  global.window = { PPAB: { knop: 'a' }, document: {}, addEventListener: (t, f) => { (luisteraars[t] = luisteraars[t] || []).push(f); } };
  delete require.cache[require.resolve('../src/assets/js/meet.js')];
  require('../src/assets/js/meet.js');
  assert.deepEqual(getelde, []);
  global.window.umami = { track: (n, e) => getelde.push([n, e]) };
  luisteraars.load.forEach(f => f());
  assert.deepEqual(getelde, [['ab-weergave', { test: 'knop', variant: 'a' }]]);
});
