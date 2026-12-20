// De maat die vooraf klaarstaat en de maattip (src/assets/js/maat.js). Dezelfde regels staan in build.py (maat_voorkeur, maat_tip).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const M = require('../src/assets/js/maat.js');

const maten = l => l.map(([ml, prijs]) => ({ ml, prijs }));

test('grotere fles goedkoper dan een kleinere: zin, maar de standaard blijft staan als de grote duurder is dan die', () => {
  const m = maten([[30, 67.2], [50, 80], [100, 79.99]]);
  assert.strictEqual(M.voorkeur(m, 30, null), 30);
  assert.strictEqual(M.voorkeur(m, 50, null), 100);
  assert.strictEqual(M.tip(m, 100), 'De 100 ml is nu goedkoper dan de 50 ml.');
  assert.strictEqual(M.tip(m, 50), 'De 100 ml is nu goedkoper dan de 50 ml.');
});

test('even duur: "even veel", en de grotere staat klaar', () => {
  const m = maten([[50, 93.6], [100, 130.4], [150, 155.2], [200, 155.2]]);
  assert.strictEqual(M.voorkeur(m, 50, null), 50);
  assert.strictEqual(M.voorkeur(m, 150, null), 200);
  assert.strictEqual(M.tip(m, 200), 'De 200 ml kost nu even veel als de 150 ml.');
});

test('hooguit 10 procent duurder: alleen de zin, geen voorkeur', () => {
  const m = maten([[30, 53.07], [50, 74.04], [100, 98.4], [200, 99.99]]);
  assert.strictEqual(M.voorkeur(m, 30, null), 30);
  assert.strictEqual(M.tip(m, 30), 'De 200 ml kost nu bijna hetzelfde als de 100 ml.');
  assert.strictEqual(M.tip(m, 100), 'De 200 ml kost nu bijna hetzelfde als de 100 ml.');
});

test('de tip gaat eerst over de gekozen maat', () => {
  const m = maten([[30, 56], [50, 72.8], [100, 58.99], [200, 130.4]]);
  assert.strictEqual(M.tip(m, 30), 'De 100 ml kost nu bijna hetzelfde als de 30 ml.');
  assert.strictEqual(M.tip(m, 50), 'De 100 ml is nu goedkoper dan de 50 ml.');
});

test('nooit boven het budget, en nooit kleiner dan wat de engine koos', () => {
  const m = maten([[30, 52], [50, 68], [100, 88], [200, 83.99]]);
  assert.strictEqual(M.voorkeur(m, 30, null), 30);
  assert.strictEqual(M.voorkeur(m, 100, null), 200);
  assert.strictEqual(M.voorkeur(m, 100, 80), 100);
  assert.strictEqual(M.voorkeur(maten([[50, 40], [100, 40]]), 50, null), 100);
  assert.strictEqual(M.voorkeur(maten([[50, 40], [100, 40]]), 100, null), 100);
});

test('gewone prijzen of één maat: geen tip', () => {
  assert.strictEqual(M.tip(maten([[30, 40], [50, 60], [100, 90]]), 30), '');
  assert.strictEqual(M.tip(maten([[100, 69.6]]), 100), '');
  assert.strictEqual(M.voorkeur(maten([[100, 69.6]]), 100, null), 100);
});

test('halve milliliters met een komma', () => {
  assert.strictEqual(M.tip(maten([[7.5, 30], [15, 30]]), 7.5), 'De 15 ml kost nu even veel als de 7,5 ml.');
});
