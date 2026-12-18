// Hulpfuncties van de engine: zoeken, normaliseren en de pools. De matching zelf staat in engine-v2.test.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const E = require('../src/assets/js/engine.js');

const DATA = fs.readFileSync(path.join(__dirname, '..', 'data', 'parfums.jsonl'), 'utf8')
  .split('\n').filter(Boolean).map(l => JSON.parse(l));

test('dataset heeft 752 parfums', () => assert.strictEqual(DATA.length, 752));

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
