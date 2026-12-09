// Legt het huidige gedrag van de engine vast. De gouden uitvoer is in fase 3a bewust bijgewerkt:
// de referentiegeur komt nu alleen uit bekendeGeurId (scenario 7 en 9 veranderden daardoor).
// Bekende fouten (ondergrens 6, percentagevloer 45, bestandsvolgorde bij gelijke score) staan er nog in.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const E = require('../src/assets/js/engine.js');
const SCENARIOS = require('./fixtures/scenarios.js');
const GOLDEN = require('./fixtures/golden.json');

const DATA = fs.readFileSync(path.join(__dirname, '..', 'data', 'parfums.jsonl'), 'utf8')
  .split('\n').filter(Boolean).map(l => JSON.parse(l));

test('dataset heeft 752 parfums', () => assert.strictEqual(DATA.length, 752));

for (const sc of SCENARIOS) {
  const g = GOLDEN[sc.id];
  test('scenario ' + sc.id + ': ' + sc.naam, () => {
    const a = sc.a;
    const ref = E.findRef(DATA, a);
    assert.strictEqual(ref ? ref.id : null, g.ref, 'referentiegeur');
    assert.strictEqual(E.liveMatchCount(DATA, a), g.teller, 'tellerwaarde');
    const all = E.rankedList(DATA, a);
    assert.strictEqual(all.length, g.poolGrootte, 'poolgrootte');
    const pcts = E.percentages(a, all.slice(0, 10), ref);
    // percentages zijn t.o.v. all[0], dus ook bij het afgeknipte deel gelijk
    assert.deepStrictEqual(pcts.map(x => ({ id: x.id, score: x.score, pct: x.pct })), g.top10);
    assert.deepStrictEqual(all.slice(0, 3).map(p => E.matchChecklist(a, p)), g.checklistTop3);
  });
}

test('pctFor: vloer 45, plafond 100, geen topscore geeft 60', () => {
  assert.strictEqual(E.pctFor(1, 10), 45);
  assert.strictEqual(E.pctFor(10, 10), 100);
  assert.strictEqual(E.pctFor(0, 0), 60);
});

test('findMatches: lege zoekterm en limiet', () => {
  assert.deepStrictEqual(E.findMatches('  ', 5, DATA), []);
  assert.ok(E.findMatches('chanel', 3, DATA).length <= 3);
});

test('genderPool en autocompletePool', () => {
  assert.strictEqual(E.genderPool(DATA, {}).length, DATA.length);
  assert.ok(E.genderPool(DATA, { geslacht: 'heren' }).every(p => p.geslacht === 'heren'));
  assert.ok(E.autocompletePool(DATA, { geslacht: 'heren' }).every(p => p.geslacht === 'heren' || p.geslacht === 'unisex'));
});

test('findMatches: vergevingsgezind zoeken', () => {
  const eerste = (q) => { const m = E.findMatches(q, 1, DATA)[0]; return m ? m.id : null; };
  assert.strictEqual(eerste('hermes'), 'hermes-terre-dhermes');
  assert.strictEqual(eerste('Hermès'), 'hermes-terre-dhermes');
  assert.strictEqual(eerste('lancome'), 'lancome-tresor');
  assert.strictEqual(eerste('tresor'), 'lancome-tresor');
  assert.strictEqual(eerste('terre d hermes'), 'hermes-terre-dhermes');
  assert.strictEqual(eerste('terre d’hermes'), 'hermes-terre-dhermes');
  assert.strictEqual(eerste('n°5'), 'chanel-no5-edp');
  assert.strictEqual(eerste('N° 5'), 'chanel-no5-edp');
  assert.strictEqual(eerste('nr 5'), 'chanel-no5-edp');
  assert.strictEqual(eerste('chanel no. 5'), 'chanel-no5-edp');
  assert.strictEqual(eerste('chanel no 5'), 'chanel-no5-edp');
  assert.strictEqual(eerste('jadore'), 'dior-jadore-edp');
  assert.strictEqual(eerste("J'adore"), 'dior-jadore-edp');
  assert.strictEqual(eerste('  coco   mademoiselle '), 'chanel-coco-mademoiselle-edp');
  assert.strictEqual(eerste('zzzzqqq'), null);
});

test('normalize', () => {
  assert.strictEqual(E.normalize("  Terre d’Hermès "), 'terre d hermes');
  assert.strictEqual(E.normalize('N°5'), 'no 5');
  assert.strictEqual(E.normalize('No. 5'), 'no 5');
  assert.strictEqual(E.normalize('L-Eau'), 'l eau');
});

test('findRef gebruikt alleen bekendeGeurId, geen substring-gok', () => {
  assert.strictEqual(E.findRef(DATA, { bekendeGeur: 'Chanel' }), null);
  assert.strictEqual(E.findRef(DATA, { bekendeGeurId: 'onbekend' }), null);
  assert.strictEqual(E.findRef(DATA, { bekendeGeurId: 'chanel-no5-edp', geslacht: 'dames' }).id, 'chanel-no5-edp');
  // een dames-geur is geen geldige referentie bij een herenwizard
  assert.strictEqual(E.findRef(DATA, { bekendeGeurId: 'chanel-no5-edp', geslacht: 'heren' }), null);
});

test('exactMatch: exacte genormaliseerde naam of merk plus naam', () => {
  assert.strictEqual(E.exactMatch(DATA, { geslacht: 'heren' }, "terre d'hermes").id, 'hermes-terre-dhermes');
  assert.strictEqual(E.exactMatch(DATA, { geslacht: 'dames' }, 'Chanel No 5 Eau de Parfum').id, 'chanel-no5-edp');
  assert.strictEqual(E.exactMatch(DATA, {}, 'Chanel'), null);
  assert.strictEqual(E.exactMatch(DATA, {}, ''), null);
});
