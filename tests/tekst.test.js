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

test('getallen tot en met twaalf voluit, daarboven cijfers', () => {
  assert.equal(T.getalWoord(1), 'één');
  assert.equal(T.getalWoord(6), 'zes');
  assert.equal(T.getalWoord(12), 'twaalf');
  assert.equal(T.getalWoord(13), '13');
  assert.equal(T.geurenTelling(1), 'één geur');
  assert.equal(T.geurenTelling(6), 'zes geuren');
  assert.equal(T.geurenTelling(14), '14 geuren');
});

test('weinig te koop onder het budget: eerlijk over wat je ziet', () => {
  assert.equal(T.tekortZin(40, 6, ' voor haar'), 'Tot €' + NB + '40 hebben we nu zes geuren voor haar.');
  assert.equal(T.tekortZin(40, 1, ' voor hem'), 'Tot €' + NB + '40 hebben we nu één geur voor hem.');
  assert.equal(T.tekortZin(50, 3, ''), 'Tot €' + NB + '50 hebben we nu drie geuren.');
  assert.equal(T.besteZin(3), 'Op deze pagina staan de drie die het best bij je antwoorden passen.');
  assert.equal(T.besteZin(1), 'Op deze pagina staat de geur die het best bij je antwoorden past.');
  assert.equal(T.alleLink(6), 'Bekijk alle zes');
});

test('de zinnen noemen nergens "6" of "1" als cijfer, en hebben geen gedachtestreepjes', () => {
  const alles = [T.tekortZin(40, 6, ' voor haar'), T.tekortZin(40, 1, ''), T.besteZin(3), T.alleLink(6),
    T.oudBudgetZin(30, 1, 40, true), T.oudBudgetZin(30, 0, 40, true), T.oudBudgetZin(75, 0, 80, false), T.oudBudgetZin(75, 0, null, false)].join(' ');
  assert.doesNotMatch(alles, /(^|\s)(1|6)(\s|\.)/);
  assert.doesNotMatch(alles, /[\u2013\u2014]/);
});

test('een oude link met een budget dat niet meer bestaat', () => {
  assert.equal(T.oudBudgetZin(30, 1, 40, true), 'Je link had een budget tot €' + NB + '30. Daar hebben we nu één geur voor, dus we kijken naar geuren tot €' + NB + '40.');
  assert.equal(T.oudBudgetZin(30, 0, 40, true), 'Je link had een budget tot €' + NB + '30. Daar hebben we nu niets voor, dus we kijken naar geuren tot €' + NB + '40.');
  assert.equal(T.oudBudgetZin(75, 0, 80, false), 'Je link had een budget tot €' + NB + '75. Dat is geen vaste stap meer, dus we kijken naar geuren tot €' + NB + '80.');
});
