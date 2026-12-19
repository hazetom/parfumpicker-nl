'use strict';
// Meten en de plek op winkellinks (src/assets/js/meet.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/assets/js/meet.js');

const BASIS = 'https://www.awin1.com/pclick.php?p=43218874851&a=879793&m=16319';

test('winkelLink: clickref erbij, de rest blijft staan', () => {
  assert.equal(M.winkelLink(BASIS, 'uitslag-1'), BASIS + '&clickref=uitslag-1');
  assert.equal(M.winkelLink('https://www.awin1.com/cread.php', 'parfum'), 'https://www.awin1.com/cread.php?clickref=parfum');
});

test('winkelLink: een bestaande clickref wordt vervangen, nergens dubbel', () => {
  assert.equal(M.winkelLink(BASIS + '&clickref=oud', 'parfum'), BASIS + '&clickref=parfum');
  assert.equal(M.winkelLink('https://x.nl/a?clickref=oud&p=1', 'parfum'), 'https://x.nl/a?p=1&clickref=parfum');
  assert.equal(M.winkelLink(M.winkelLink(BASIS, 'a'), 'b'), BASIS + '&clickref=b');
});

test('winkelLink: de plek is veilig (kleine letters, geen vreemde tekens, hooguit 50 tekens)', () => {
  assert.equal(M.winkelLink(BASIS, 'Uitslag 1&x=2#'), BASIS + '&clickref=uitslag1x2');
  assert.equal(M.winkelLink(BASIS, 'a'.repeat(80)).split('clickref=')[1].length, 50);
  assert.equal(M.winkelLink(BASIS, ''), BASIS);
});

test('event: zonder teller gebeurt er niets, met teller wordt er geteld, een kapotte teller breekt niets', () => {
  assert.equal(M.event('x'), false);
  const getelde = [];
  global.window = { umami: { track: (n, e) => getelde.push([n, e]) } };
  assert.equal(M.event('link-gekopieerd'), true);
  assert.equal(M.event('wizard-verder', { vraag: 2 }), true);
  assert.deepEqual(getelde, [['link-gekopieerd', undefined], ['wizard-verder', { vraag: 2 }]]);
  global.window = { umami: { track: () => { throw new Error('stuk'); } } };
  assert.equal(M.event('x'), false);
  delete global.window;
});

test('eenmaal: één keer per naam', () => {
  const getelde = [];
  global.window = { umami: { track: n => getelde.push(n) } };
  M.eenmaal('video-afgespeeld'); M.eenmaal('video-afgespeeld'); M.eenmaal('wizard-gestart');
  assert.deepEqual(getelde, ['video-afgespeeld', 'wizard-gestart']);
  delete global.window;
});
