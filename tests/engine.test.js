// Hulpfuncties van de engine: het normaliseren van zoektermen (de wizard zoekt ermee). De matching zelf staat in engine-v2.test.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const E = require('../src/assets/js/engine.js');

const DATA = fs.readFileSync(path.join(__dirname, '..', 'data', 'parfums.jsonl'), 'utf8')
  .split('\n').filter(Boolean).map(l => JSON.parse(l));

test('dataset heeft 738 parfums (dertien niet-bestaande weggehaald op 20 december 2026)', () => assert.strictEqual(DATA.length, 738));

test('normalize', () => {
  assert.strictEqual(E.normalize("  Terre d’Hermès "), 'terre d hermes');
  assert.strictEqual(E.normalize('N°5'), 'no 5');
  assert.strictEqual(E.normalize('No. 5'), 'no 5');
  assert.strictEqual(E.normalize('L-Eau'), 'l eau');
});

test('normalize: de zoektermen waar de wizard mee zoekt', () => {
  const n = E.normalize;
  assert.strictEqual(n('Hermès'), 'hermes');
  assert.strictEqual(n('terre d’hermes'), 'terre d hermes');
  assert.strictEqual(n("J'adore"), 'j adore');
  assert.strictEqual(n('n°5'), 'no 5');
  assert.strictEqual(n('nr 5'), 'no 5');
  assert.strictEqual(n('chanel no. 5'), 'chanel no 5');
  assert.strictEqual(n('  coco   mademoiselle '), 'coco mademoiselle');
  assert.strictEqual(n(null), '');
});
