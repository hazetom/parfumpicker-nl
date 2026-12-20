// Seizoen weegt zwaarder en de eerste keuze gaat niet tegen een antwoord in (20 december 2026, docs/nacht/seizoen-meting.md).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const E = require('../src/assets/js/engine.js');

const D = (f) => path.join(__dirname, '..', 'data', f);
const J = (f) => JSON.parse(fs.readFileSync(D(f), 'utf8'));
const PARFUMS = fs.readFileSync(D('parfums.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const PER_ID = Object.fromEntries(PARFUMS.map((p) => [p.id, p]));
const AANBOD = J('aanbod.json');
const WETEN = J('weten-tegen.json');
const BRONNEN = { parfums: PARFUMS, aanbod: AANBOD, accordMap: J('accord-map.json'), kloonmerken: J('kloonmerken.json'), top10: require('../tools/bekende-namen.js').leesBekendeNamen(), wetenTegen: WETEN };
const VERHALEN = fs.readFileSync(D('verhalen.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const teKoop = (id) => !!AANBOD.parfums[id] && AANBOD.parfums[id].maten.some((m) => m.voorraad > 0 && m.prijs > 0);

function rng(seed) { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
function willekeurig(n, seed) {
  const R = rng(seed), kies = (l) => l[Math.floor(R() * l.length)];
  const deel = (l, max) => { const c = l.slice(), uit = []; const k = Math.floor(R() * (max + 1)); while (uit.length < k && c.length) uit.push(c.splice(Math.floor(R() * c.length), 1)[0]); return uit; };
  const lijst = [];
  for (let i = 0; i < n; i++) {
    const voorWie = kies(['heren', 'dames', 'alle']);
    const pool = PARFUMS.filter((p) => teKoop(p.id) && (voorWie === 'alle' || p.geslacht === voorWie || p.geslacht === 'unisex'));
    lijst.push({
      voorWie, bekendeGeurIds: R() < 0.6 ? [kies(pool).id] : [], richting: R() < 0.4 ? kies(['fris', 'bloemig', 'warm', 'houtig']) : null,
      karakter: deel(['gedurfd', 'zelfverzekerd', 'stoer', 'warm', 'fris', 'klassiek', 'modern', 'elegant', 'verfijnd', 'mysterieus', 'sportief', 'speels'], 3),
      sterkte: R() < 0.75 ? kies(['subtiel', 'gemiddeld', 'opvallend']) : null,
      moment: deel(['dagelijks', 'kantoor', 'avond', 'uitgaan'], 2), seizoen: [kies(['lente_zomer', 'herfst_winter'])],
      budgetMax: kies([60, 80, 100, null]), cadeau: R() < 0.7
    });
  }
  return lijst;
}
const GROEP = { lente_zomer: ['lente', 'zomer'], herfst_winter: ['herfst', 'winter'] };

test('weten-tegen.json hoort bij de verhalen: elke zin met de hand gelezen, en de tekst is nog dezelfde', () => {
  const metZin = VERHALEN.filter((v) => v.goed_om_te_weten);
  for (const v of metZin) {
    const r = WETEN.parfums[v.id];
    assert.ok(r, v.id + ' staat niet in data/weten-tegen.json: lees de zin en zet erbij waar hij tegen ingaat');
    assert.strictEqual(r.tekst, v.goed_om_te_weten, v.id + ': het verhaal is veranderd, lees de zin opnieuw en werk weten-tegen.json bij');
  }
  const geldig = /^(sterkte:(subtiel|gemiddeld|opvallend)|moment:(dagelijks|kantoor|avond|uitgaan)|seizoen:(lente_zomer|herfst_winter))$/;
  for (const [id, r] of Object.entries(WETEN.parfums)) {
    assert.ok(metZin.some((v) => v.id === id), id + ' heeft geen goed_om_te_weten meer');
    for (const t of r.tegen) assert.ok(geldig.test(t), id + ': onbekend label ' + t);
  }
});

test('seizoen: gewicht 3 en glijdend bij één gekozen groep', () => {
  assert.strictEqual(E.GEWICHT.seizoen, 3);
  const score = (seizoen, gekozen) => {
    const p = Object.assign({}, PER_ID['dior-sauvage-edt'], { id: 'x', seizoen });
    const u = E.explain({ parfums: [p], aanbod: { parfums: {} }, accordMap: BRONNEN.accordMap }, { voorWie: 'alle', seizoen: gekozen });
    return u.zonderPrijs[0].criteria.find((c) => c.sleutel === 'seizoen').score;
  };
  assert.strictEqual(score(['lente', 'zomer'], ['lente_zomer']), 1);
  assert.strictEqual(score(['herfst', 'lente'], ['lente_zomer']), 0.5);
  assert.strictEqual(score(['herfst', 'winter'], ['lente_zomer']), 0);
  assert.ok(Math.abs(score(['herfst', 'lente', 'zomer'], ['herfst_winter']) - 1 / 3) < 1e-9);
  assert.strictEqual(score(['herfst', 'winter'], ['lente_zomer', 'herfst_winter']), 1);
});

test('eerste keuze: nooit buiten het gekozen seizoen, nooit twee stappen naast de sterkte, geen zin die tegen een antwoord ingaat', () => {
  let verschoven = 0, getoetst = 0;
  for (const a of willekeurig(250, 4242)) {
    const u = E.explain(BRONNEN, a);
    if (!u.top.length) continue;
    getoetst++;
    const e = u.top[0], p = PER_ID[e.id];
    assert.strictEqual(u.keuzes.eerste, e.id);
    assert.ok((p.seizoen || []).some((s) => GROEP[a.seizoen[0]].includes(s)), e.id + ' valt buiten ' + a.seizoen[0]);
    const st = e.criteria.find((c) => c.sleutel === 'sterkte');
    if (st) assert.ok(st.score > 0, e.id + ' zit twee stappen naast ' + a.sterkte);
    assert.ok(e.wetenSoort !== 'sterkte' && e.wetenSoort !== 'seizoen', e.id + ': ' + e.goedOmTeWeten);
    if (e.goedOmTeWeten) assert.ok(!/dan je vroeg/.test(e.goedOmTeWeten), e.goedOmTeWeten);
    if (!e.goedOmTeWeten && WETEN.parfums[e.id]) {
      const labels = new Set([a.sterkte && 'sterkte:' + a.sterkte, 'seizoen:' + a.seizoen[0]].concat(a.moment.map((m) => 'moment:' + m)));
      for (const t of WETEN.parfums[e.id].tegen) assert.ok(!labels.has(t), e.id + ': verhaal gaat in tegen ' + t);
    }
    if (u.eersteVerschoven) {
      verschoven++;
      assert.strictEqual(u.eersteVerschoven.id, e.id);
      assert.ok(u.eersteVerschoven.minder >= 0, JSON.stringify(u.eersteVerschoven));
    }
  }
  assert.ok(getoetst > 200 && verschoven > 0, getoetst + ' getoetst, ' + verschoven + ' verschoven');
});

test('een stap naast de sterkte bij de eerste keuze: een spuittip, geen "dan je vroeg"; bij de andere items blijft de zin', () => {
  let tips = 0;
  for (const a of willekeurig(200, 77)) {
    const u = E.explain(BRONNEN, a);
    if (!u.top.length) continue;
    if (u.top[0].wetenSoort === 'sterktetip') { tips++; assert.ok(/spuit/i.test(u.top[0].goedOmTeWeten)); }
    for (const it of u.top.slice(1)) if (it.wetenSoort === 'sterkte') assert.ok(/dan je vroeg/.test(it.goedOmTeWeten));
  }
  assert.ok(tips > 0);
});

test('zonder weten-tegen.json werkt de engine gewoon (de verhalen tellen dan niet mee)', () => {
  const zonder = Object.assign({}, BRONNEN, { wetenTegen: undefined });
  const u = E.explain(zonder, { voorWie: 'dames', sterkte: 'subtiel', seizoen: ['lente_zomer'], budgetMax: 80, cadeau: true });
  assert.ok(u.top.length > 0 && u.keuzes.eerste === u.top[0].id);
});

test('andere keuzes: eerst wie niet zwaar botst', () => {
  let n = 0, buiten = 0;
  for (const a of willekeurig(200, 5)) {
    const u = E.explain(BRONNEN, a);
    for (const k of u.keuzes.anderen) { n++; if (!(PER_ID[k.id].seizoen || []).some((s) => GROEP[a.seizoen[0]].includes(s))) buiten++; }
  }
  assert.ok(buiten / n < 0.15, 'andere keuzes buiten het seizoen: ' + buiten + ' van ' + n);
});
