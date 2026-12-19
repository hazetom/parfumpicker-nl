'use strict';
// Vaste spaties in tekst die de browser zelf maakt (src/assets/js/tekst.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../src/assets/js/tekst.js');
const NB = '\u00a0';

test('euro: euroteken, vaste spatie, komma', () => {
  assert.equal(T.euro(29.99), '€' + NB + '29,99');
  assert.equal(T.euro(40), '€' + NB + '40,00');
  assert.equal(T.euroHeel(40), '€' + NB + '40');
  assert.equal(T.euroHeel(29.5), '€' + NB + '29,50');
});

test('vast: dagdelen met gewone en typografische apostrof', () => {
  for (const w of ['avonds', 'ochtends', 'middags', 'nachts', 'winters', 'zomers', 'morgens']) {
    assert.equal(T.vast(`Mooi 's ${w} en meer`), `Mooi 's${NB}${w} en meer`);
    assert.equal(T.vast(`Mooi \u2019s ${w}`), `Mooi \u2019s${NB}${w}`);
  }
  assert.equal(T.vast("'s Avonds"), "'s" + NB + 'Avonds');
});

test('vast: bedragen, en niets stuk maken', () => {
  assert.equal(T.vast('tot € 150 of € 29,99'), 'tot €' + NB + '150 of €' + NB + '29,99');
  assert.equal(T.vast('€ zonder bedrag'), '€ zonder bedrag');
  assert.equal(T.vast("Rob's avonds"), "Rob's avonds");          // geen dagdeel maar een bezit
  assert.equal(T.vast("'s avondsdienst"), "'s avondsdienst");     // geen heel woord
  assert.equal(T.vast(null), '');
  assert.equal(T.vast(T.vast("'s avonds € 5")), T.vast("'s avonds € 5"));   // twee keer geeft hetzelfde
});
