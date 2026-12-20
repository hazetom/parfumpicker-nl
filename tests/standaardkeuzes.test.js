// Niets of bijna niets ingevuld: de eerste keuze komt uit data/standaardkeuzes.json (E7, 20 december 2026).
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
const LIJSTEN = J('standaardkeuzes.json');
const KLOON = new Set(J('kloonmerken.json').merken);
const BRONNEN = { parfums: PARFUMS, aanbod: AANBOD, accordMap: J('accord-map.json'), kloonmerken: J('kloonmerken.json'), top10: require('../tools/bekende-namen.js').leesBekendeNamen(), wetenTegen: J('weten-tegen.json'), standaardkeuzes: LIJSTEN };
const maten = (aanbod, id) => ((aanbod.parfums[id] || {}).maten || []).filter((m) => m.voorraad > 0 && m.prijs > 0);
const binnen = (aanbod, id, budget) => maten(aanbod, id).some((m) => budget == null || m.prijs <= budget);
const WIE = { haar: 'dames', hem: 'heren', mezelf: 'alle' };
const STAPPEN = { 60: 60, 80: 80, 100: 100, geen: null };
const GROEP = { lente_zomer: ['lente', 'zomer'], herfst_winter: ['herfst', 'winter'] };

test('standaardkeuzes.json: per voor wie en budgetstap 5 tot 8 parfums die bestaan, te koop zijn, binnen budget vallen en bij voor wie horen', () => {
  for (const lijst of ['haar', 'hem', 'mezelf']) {
    for (const stap of Object.keys(STAPPEN)) {
      const ids = LIJSTEN[lijst][stap];
      assert.ok(Array.isArray(ids) && ids.length >= 5 && ids.length <= 8, lijst + ' ' + stap + ': ' + (ids || []).length);
      assert.strictEqual(new Set(ids).size, ids.length, lijst + ' ' + stap + ' dubbel');
      for (const id of ids) {
        const p = PER_ID[id];
        assert.ok(p, id + ' bestaat niet');
        assert.ok(binnen(AANBOD, id, STAPPEN[stap]), id + ' is niet te koop binnen ' + stap);
        assert.ok(WIE[lijst] === 'alle' || p.geslacht === WIE[lijst] || p.geslacht === 'unisex', id + ' hoort niet bij ' + lijst);
        assert.ok(!(KLOON.has(p.merk) && (p.lijkt_op || []).length), id + ' is een voordelig alternatief');
      }
      // Elk seizoen heeft minstens een parfum dat er helemaal bij past, zodat wie alleen een seizoen kiest goed uitkomt.
      for (const g of Object.values(GROEP)) {
        assert.ok(ids.some((id) => { const s = PER_ID[id].seizoen.filter((x) => ['lente', 'zomer', 'herfst', 'winter'].includes(x)); return s.length && s.every((x) => g.includes(x)); }), lijst + ' ' + stap + ' mist ' + g.join(' en '));
      }
    }
  }
});

test('overal "weet ik niet": eerste keuze is de eerste uit de lijst, de andere keuzes komen uit dezelfde lijst, met uitleg', () => {
  for (const [lijst, voorWie] of Object.entries(WIE)) {
    for (const [stap, budgetMax] of Object.entries(STAPPEN)) {
      for (const cadeau of [true, false]) {
        const u = E.explain(BRONNEN, { voorWie, bekendeGeurIds: [], richting: null, karakter: [], sterkte: null, moment: [], seizoen: [], budgetMax, cadeau });
        assert.ok(u.standaard, lijst + ' ' + stap);
        assert.strictEqual(u.standaard.lijst, lijst);
        assert.strictEqual(u.standaard.stap, stap);
        assert.ok(/Je liet de vragen open/.test(u.standaard.tekst));
        const ids = LIJSTEN[lijst][stap];
        assert.strictEqual(u.keuzes.eerste, ids[0], lijst + ' ' + stap);
        assert.strictEqual(u.top[0].id, ids[0]);
        assert.ok(u.keuzes.anderen.length >= 2 && u.keuzes.anderen.length <= 3);
        for (const k of u.keuzes.anderen) assert.ok(ids.includes(k.id), k.id + ' komt niet uit de lijst ' + lijst + ' ' + stap);
        assert.ok(u.top[0].redenen.length >= 1 && u.top[0].redenen.length <= 3);
        assert.strictEqual(u.top[0].redenen.some((z) => /bekende naam/.test(z)), cadeau);
        assert.ok(u.bekend.length >= 4, 'bekend blijft er voor de lege toestand');
      }
    }
  }
});

test('valt een parfum weg uit het aanbod of past het niet in het budget, dan schuift de lijst door', () => {
  const ids = LIJSTEN.hem['80'];
  const aanbod = JSON.parse(JSON.stringify(AANBOD));
  delete aanbod.parfums[ids[0]];
  aanbod.parfums[ids[1]].maten.forEach((m) => { m.prijs = 95; });
  const u = E.explain(Object.assign({}, BRONNEN, { aanbod }), { voorWie: 'heren', budgetMax: 80, cadeau: true });
  assert.strictEqual(u.keuzes.eerste, ids[2]);
  assert.ok(!u.keuzes.anderen.some((k) => k.id === ids[0] || k.id === ids[1]));
});

test('blijft er uit de lijst niets over, dan het oude gedrag; zonder het bestand ook', () => {
  const ids = new Set(Object.values(LIJSTEN.haar).flat());
  const aanbod = JSON.parse(JSON.stringify(AANBOD));
  for (const id of ids) delete aanbod.parfums[id];
  const a = { voorWie: 'dames', budgetMax: 60, cadeau: true };
  const leeg = E.explain(Object.assign({}, BRONNEN, { aanbod }), a);
  assert.strictEqual(leeg.standaard, null);
  const oud = E.explain(Object.assign({}, BRONNEN, { aanbod, standaardkeuzes: undefined }), a);
  assert.deepStrictEqual(leeg.top.map((x) => x.id), oud.top.map((x) => x.id));
  assert.strictEqual(leeg.keuzes.eerste, oud.keuzes.eerste);
  const zonder = E.explain(Object.assign({}, BRONNEN, { standaardkeuzes: undefined }), a);
  assert.strictEqual(zonder.standaard, null);
});

test('bijna niets: alleen een seizoen of moment ingevuld kiest uit de lijst wat daarbij past, en niet buiten het seizoen', () => {
  for (const [lijst, voorWie] of Object.entries(WIE)) {
    for (const [stap, budgetMax] of Object.entries(STAPPEN)) {
      for (const s of Object.keys(GROEP)) {
        const u = E.explain(BRONNEN, { voorWie, seizoen: [s], moment: ['avond'], budgetMax, cadeau: true });
        assert.ok(u.standaard && /Je vertelde nog weinig/.test(u.standaard.tekst));
        assert.ok(LIJSTEN[lijst][stap].includes(u.keuzes.eerste) || Object.values(LIJSTEN[lijst]).flat().includes(u.keuzes.eerste));
        assert.ok(PER_ID[u.keuzes.eerste].seizoen.some((x) => GROEP[s].includes(x)), lijst + ' ' + stap + ' ' + s + ': ' + u.keuzes.eerste);
      }
    }
  }
});

test('wie iets wezenlijks invult (bekende geur, richting, karakter of sterkte), krijgt de gewone ranking', () => {
  const basis = { voorWie: 'heren', budgetMax: 80, cadeau: true };
  for (const extra of [{ bekendeGeurIds: ['dior-sauvage-edt'] }, { richting: 'houtig' }, { karakter: ['stoer'] }, { sterkte: 'subtiel' }]) {
    const u = E.explain(BRONNEN, Object.assign({}, basis, extra));
    assert.strictEqual(u.standaard, null, JSON.stringify(extra));
  }
});

test('teksten bij de vaste lijst: geen verboden woorden, geen cijfers of streepjes', () => {
  const VERBODEN = ['veilige keuze', 'iconisch', 'tijdloos', 'perfecte match', 'must-have', 'ultiem', 'onweerstaanbaar', 'snel', 'past niet'];
  for (const voorWie of ['heren', 'dames', 'alle']) {
    for (const seizoen of [[], ['lente_zomer']]) {
      const u = E.explain(BRONNEN, { voorWie, seizoen, budgetMax: 60, cadeau: true });
      for (const z of u.top.slice(0, 8).flatMap((x) => x.redenen).concat([u.standaard.tekst])) {
        assert.ok(!/\d|[–—]| - /.test(z), z);
        for (const w of VERBODEN) assert.ok(!z.toLowerCase().includes(w), w + ' in ' + z);
      }
    }
  }
});
