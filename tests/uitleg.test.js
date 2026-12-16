const test = require('node:test');
const assert = require('node:assert');
const { maak } = require('../tools/maak-uitleg.js');

test('data/uitleg.json klopt met de engine en de gegevens (anders: node tools/maak-uitleg.js)', () => {
  assert.deepStrictEqual(require('../data/uitleg.json'), JSON.parse(JSON.stringify(maak())));
});
