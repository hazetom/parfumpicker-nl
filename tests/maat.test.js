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
  assert.strictEqual(M.tip(m, 30), 'Voor €\u00a01,59 meer krijg je de dubbele hoeveelheid: 200 ml in plaats van 100 ml.');
  assert.strictEqual(M.tip(m, 100), 'Voor €\u00a01,59 meer krijg je de dubbele hoeveelheid: 200 ml in plaats van 100 ml.');
});

test('de tip gaat eerst over de gekozen maat', () => {
  const m = maten([[30, 56], [50, 72.8], [100, 58.99], [200, 130.4]]);
  assert.strictEqual(M.tip(m, 30), 'Voor €\u00a02,99 meer krijg je 100 ml in plaats van 30 ml.');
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

test('een klein verschil: hoeveel meer, en wat je ervoor krijgt', () => {
  // La Vie Est Belle: 150 ml € 149,99 tegen 75 ml € 136,80
  const m = maten([[30, 99], [50, 115], [75, 136.8], [150, 149.99]]);
  assert.strictEqual(M.tip(m, 75), 'Voor €\u00a013,19 meer krijg je de dubbele hoeveelheid: 150 ml in plaats van 75 ml.');
  // geen dubbele hoeveelheid: alleen de maten
  assert.strictEqual(M.tip(maten([[50, 80], [75, 86]]), 50), 'Voor €\u00a06,00 meer krijg je 75 ml in plaats van 50 ml.');
  // minder dan een euro, en een halve milliliter
  assert.strictEqual(M.tip(maten([[7.5, 30], [15, 30.5]]), 7.5), 'Voor €\u00a00,50 meer krijg je de dubbele hoeveelheid: 15 ml in plaats van 7,5 ml.');
});
