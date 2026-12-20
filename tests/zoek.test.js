/* Tests voor het zoeken op de hele site (src/assets/js/zoek.js). Draai met npm test.
   Eerst op een klein vast bestand, dan op de echte parfums uit data/parfums.jsonl. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Z = require('../src/assets/js/zoek.js');
const Engine = require('../src/assets/js/engine.js');

const klein = Z.bouwIndex({
  v: 1, f: 'https://winkel.test/m/',
  p: [
    ['dior-sauvage-edt', 'Sauvage', 'Dior', 'h', 6495, 'a.jpg'],
    ['dior-sauvage-elixir', 'Sauvage Elixir', 'Dior', 'h', 0, ''],
    ['dior-jadore', "J'adore", 'Dior', 'd', 8900, 'b.jpg'],
    ['dior-homme', 'Dior Homme', 'Dior', 'h', 0, ''],
    ['armani-adg', 'Acqua di Giò', 'Giorgio Armani', 'h', 3495, 'c.jpg'],
    ['armani-adg-profumo', 'Acqua di Giò Profumo', 'Giorgio Armani', 'h', 0, ''],
    ['armani-gioia', 'Acqua di Gioia', 'Giorgio Armani', 'd', 0, ''],
    ['hermes-terre', "Terre d'Hermès", 'Hermès', 'h', 7000, 'd.jpg'],
    ['chanel-5', 'N°5', 'Chanel', 'd', 11000, ''],
    ['chanel-coco', 'Coco Mademoiselle', 'Chanel', 'd', 0, ''],
    ['dg-light', 'Light Blue', 'Dolce & Gabbana', 'u', 5000, ''],
    ['jpg-lm', 'Le Mâle', 'Jean-Paul Gaultier', 'h', 6000, ''],
    ['armaf-cdn', 'Club de Nuit Intense Man', 'Armaf', 'h', 2500, '']
  ],
  g: [['Wat is het verschil tussen EDT en EDP?', 'cadeau-inspiratie/edt-edp/', 'g'], ['Warme geuren voor de winter', 'lijstjes/warm/', 'l'], ['Parfum tot 50 euro', 'lijstjes/50/', 'l']]
});
const ids = r => r.parfums.map(p => p.id);

test('hoofdletters en accenten tellen niet mee', () => {
  assert.deepEqual(ids(Z.zoek(klein, 'ACQUA DI GIO')).slice(0, 2), ['armani-adg', 'armani-gioia']);
  assert.equal(Z.zoek(klein, 'hermes').parfums[0].id, 'hermes-terre');
  assert.equal(Z.zoek(klein, 'HERMÈS').parfums[0].id, 'hermes-terre');
});

test('acqua di gio vindt Acqua di Giò, de kortste naam eerst (te koop gaat voor)', () => {
  const r = Z.zoek(klein, 'acqua di gio');
  assert.deepEqual(ids(r), ['armani-adg', 'armani-gioia', 'armani-adg-profumo']);
});

test('apostrof en koppelteken: terre dhermes en terre d hermes en terre d\'hermès', () => {
  for (const q of ['terre dhermes', 'terre d hermes', "terre d'hermès", 'terre d’hermes', 'Terre D\'Hermes'])
    assert.equal(Z.zoek(klein, q).parfums[0] && Z.zoek(klein, q).parfums[0].id, 'hermes-terre', q);
  assert.equal(Z.zoek(klein, 'jeanpaul').merken.length + Z.zoek(klein, 'jeanpaul').parfums.length > 0, true);
  assert.equal(Z.zoek(klein, 'jean-paul gaultier').parfums[0].id, 'jpg-lm');
  assert.equal(Z.zoek(klein, 'jadore').parfums[0].id, 'dior-jadore');
  assert.equal(Z.zoek(klein, "j'adore").parfums[0].id, 'dior-jadore');
});

test('elk woord moet het begin zijn van een woord, in elke volgorde', () => {
  assert.deepEqual(ids(Z.zoek(klein, 'sau')), ['dior-sauvage-edt', 'dior-sauvage-elixir']);
  assert.deepEqual(ids(Z.zoek(klein, 'dior sauv')), ['dior-sauvage-edt', 'dior-sauvage-elixir']);
  assert.deepEqual(ids(Z.zoek(klein, 'sauvage dior')), ['dior-sauvage-edt', 'dior-sauvage-elixir']);
  assert.equal(Z.zoek(klein, 'auvage').parfums.length, 0, 'midden in een woord telt niet');
  assert.equal(Z.zoek(klein, 'sauvage xyz').parfums.length, 0, 'elk woord moet passen');
});

test('& en nummers', () => {
  assert.equal(Z.zoek(klein, 'dolce gabbana').parfums[0].id, 'dg-light');
  assert.equal(Z.zoek(klein, 'dolce & gabbana light').parfums[0].id, 'dg-light');
  assert.equal(Z.zoek(klein, 'chanel no 5').parfums[0].id, 'chanel-5');
  assert.equal(Z.zoek(klein, 'n°5').parfums[0].id, 'chanel-5');
});

test('volgorde: naam begint met de term, dan merk, dan de rest; te koop eerst per groep', () => {
  // "dior": Dior Homme (naam begint ermee, niet te koop) komt voor de merkgenoten, die verder te koop eerst staan
  assert.deepEqual(ids(Z.zoek(klein, 'dior')), ['dior-homme', 'dior-jadore', 'dior-sauvage-edt', 'dior-sauvage-elixir']);
  // "ar": Armaf en Giorgio Armani (woord-begin), geen naam of merk-begin eerst... Armaf en Armani beginnen niet allebei met "ar" als merk
  const r = Z.zoek(klein, 'club');
  assert.deepEqual(ids(r), ['armaf-cdn']);
  // binnen groep 2 (alleen een woord ergens in naam of merk): te koop eerst
  const g2 = Z.zoek(klein, 'gio');
  assert.deepEqual(ids(g2).slice(0, 3), ['armani-adg', 'armani-gioia', 'armani-adg-profumo']);
});

test('te koop eerst binnen dezelfde groep', () => {
  const ix = Z.bouwIndex({ p: [['a', 'Rose Bleu', 'X', 'u', 0, ''], ['b', 'Rose Noir', 'X', 'u', 1500, ''], ['c', 'Rose Doré', 'X', 'u', 0, '']] });
  assert.deepEqual(ids(Z.zoek(ix, 'rose')), ['b', 'a', 'c']);
});

test('hooguit zes parfums, het totaal blijft bekend', () => {
  const p = [];
  for (let i = 0; i < 20; i++) p.push(['id' + i, 'Geur ' + i, 'Merk', 'u', i % 2 ? 1000 : 0, '']);
  const r = Z.zoek(Z.bouwIndex({ p }), 'geur');
  assert.equal(r.parfums.length, 6);
  assert.equal(r.totaal, 20);
  assert.ok(r.parfums.every(x => x.teKoop), 'de zes zijn allemaal te koop');
});

test('merk: alleen als het merk meer geuren heeft dan er in de lijst staan', () => {
  const p = [];
  for (let i = 0; i < 9; i++) p.push(['d' + i, 'Geur ' + i, 'Dior', 'u', 1000, '']);
  p.push(['x', 'Iets', 'Dolce & Gabbana', 'u', 1000, '']);
  const ix = Z.bouwIndex({ p });
  const r = Z.zoek(ix, 'dior');
  assert.equal(r.merken.length, 1);
  assert.equal(r.merken[0].naam, 'Dior');
  assert.equal(r.merken[0].aantal, 9);
  assert.equal(Z.zoek(ix, 'dolce').merken.length, 0, 'één geur, die staat al in de lijst');
  assert.equal(Z.zoek(klein, 'armani').merken.length, 0, 'drie geuren, alle drie al zichtbaar');
});

test('gidsen en lijstjes: hooguit drie, op titel', () => {
  const r = Z.zoek(klein, 'warme');
  assert.deepEqual(r.gidsen.map(g => g.pad), ['lijstjes/warm/']);
  assert.equal(r.gidsen[0].soort, 'lijstje');
  assert.equal(Z.zoek(klein, 'edt').gidsen[0].soort, 'gids');
  assert.equal(Z.zoek(klein, 'euro').gidsen[0].pad, 'lijstjes/50/');
  const veel = Z.bouwIndex({ p: [], g: [1, 2, 3, 4, 5].map(i => ['Cadeau tip ' + i, 'g/' + i + '/', 'g']) });
  assert.equal(Z.zoek(veel, 'cadeau').gidsen.length, 3);
});

test('niets gevonden en een tikfout: Bedoel je Chanel?', () => {
  const r = Z.zoek(klein, 'xyz');
  assert.equal(r.leeg, true);
  assert.equal(r.bedoelJe, null);
  assert.equal(Z.zoek(klein, 'chanle').bedoelJe, 'Chanel');
  assert.equal(Z.zoek(klein, 'chanle').leeg, true);
  assert.equal(Z.zoek(klein, 'diro').bedoelJe, 'Dior');
  assert.equal(Z.zoek(klein, 'hermmes').bedoelJe, 'Hermès');
  assert.equal(Z.zoek(klein, 'chanllee').bedoelJe, null, 'drie fouten is te veel');
  assert.equal(Z.zoek(klein, 'abc').bedoelJe, null, 'te kort om te raden');
  assert.equal(Z.zoek(klein, 'sauvage xyz').bedoelJe, null);
});

test('een term van één teken of leeg geeft niets', () => {
  assert.equal(Z.zoek(klein, '').leeg, true);
  assert.equal(Z.zoek(klein, ' ').leeg, true);
  assert.equal(Z.zoek(klein, 'd').leeg, true);
  assert.equal(Z.zoek(klein, '   ').parfums.length, 0);
  assert.equal(Z.zoek(klein, null).leeg, true);
  assert.equal(Z.zoek(klein, '%$#@!').leeg, true);
});

test('vreemde invoer breekt niets', () => {
  for (const q of ['(((', '\\', '.*', '[a-z', '<script>', '🙂', 'a'.repeat(5000), '\u0000'])
    assert.doesNotThrow(() => Z.zoek(klein, q));
});

test('de gegevens: prijs, foto met voorvoegsel, adres', () => {
  const p = Z.zoek(klein, 'sauvage').parfums[0];
  assert.equal(p.teKoop, true);
  assert.equal(p.prijs, 6495);
  assert.equal(p.foto, 'https://winkel.test/m/a.jpg');
  assert.equal(p.pad, 'parfums/dior-sauvage-edt/');
  assert.equal(Z.zoek(klein, 'sauvage elixir').parfums[0].teKoop, false);
  assert.equal(Z.zoek(klein, 'sauvage elixir').parfums[0].foto, '');
});

test('alle geuren van een merk, te koop eerst', () => {
  const l = Z.parfumsVanMerk(klein, 'Dior');
  assert.equal(l.length, 4);
  assert.deepEqual(l.map(p => p.id), ['dior-jadore', 'dior-sauvage-edt', 'dior-homme', 'dior-sauvage-elixir'], 'te koop eerst, dan alfabet');
  assert.equal(Z.parfumsVanMerk(klein, 'bestaatniet').length, 0);
});

test('zacht zoeken voor de 404: de woorden uit een kapot adres', () => {
  assert.equal(Z.zoek(klein, 'dior sauvage edp').leeg, true);
  const z = Z.zoekZacht(klein, 'dior sauvage edp');
  assert.equal(z.leeg, false);
  assert.equal(z.parfums[0].id, 'dior-sauvage-edt');
  assert.equal(Z.zoekZacht(klein, 'qqq www').leeg, true);
});

test('levenshtein', () => {
  assert.equal(Z.levenshtein('chanel', 'chanle'), 2);
  assert.equal(Z.levenshtein('dior', 'dior'), 0);
  assert.equal(Z.levenshtein('', 'abc'), 3);
  assert.equal(Z.levenshtein('kitten', 'sitting'), 3);
});

test('normaliseren geeft hetzelfde als de keuzehulp (engine.js)', () => {
  const voorbeelden = ['Acqua di Giò', "Terre d'Hermès", 'N°5', 'Nr. 5', 'Jean-Paul Gaultier', 'Hermès', 'Lancôme', 'J’adore', 'Chloé  Eau', 'L’Homme Idéal', 'Y.S.L', "Bleu de Chanel", '  spaties  '];
  for (const v of voorbeelden) assert.equal(Z.normaliseer(v), Engine.normalize(v), v);
});

/* ---------- de echte parfums ---------- */
const echt = fs.readFileSync(path.join(__dirname, '..', 'data', 'parfums.jsonl'), 'utf8').split('\n').filter(Boolean).map(JSON.parse);
const aanbod = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'aanbod.json'), 'utf8')).parfums;
const prijsVan = id => {
  const m = ((aanbod[id] || {}).maten || []).filter(x => x.voorraad > 0 && x.prijs > 0);
  return m.length ? Math.round(Math.min(...m.map(x => x.prijs)) * 100) : 0;
};
const echtIx = Z.bouwIndex({ p: echt.map(p => [p.id, p.naam, p.merk, p.geslacht === 'dames' ? 'd' : p.geslacht === 'heren' ? 'h' : 'u', prijsVan(p.id), '']) });

test('echte data: acqua di gio, terre dhermes, sauvage, dior', () => {
  assert.equal(Z.zoek(echtIx, 'acqua di gio').parfums[0].naam, 'Acqua di Giò');
  assert.equal(Z.zoek(echtIx, 'acqua di gio').parfums[0].merk, 'Giorgio Armani');
  assert.equal(Z.zoek(echtIx, 'terre dhermes').parfums[0].naam, "Terre d'Hermès");
  assert.equal(Z.zoek(echtIx, 'terre d hermes').parfums[0].naam, "Terre d'Hermès");
  const s = Z.zoek(echtIx, 'sauvage');
  assert.equal(s.parfums.length, 6);
  assert.ok(s.parfums.every(p => p.naam.toLowerCase().includes('sauvage')));
  const d = Z.zoek(echtIx, 'dior');
  assert.equal(d.parfums.length, 6);
  assert.equal(d.merken.length, 1);
  assert.equal(d.merken[0].naam, 'Dior');
  assert.ok(d.merken[0].aantal > 6);
  assert.equal(Z.zoek(echtIx, 'xyz').leeg, true);
  assert.equal(Z.zoek(echtIx, 'chanle').bedoelJe, 'Chanel');
  assert.equal(Z.zoek(echtIx, 'dolce gabbana').parfums.length > 0, true);
  assert.equal(Z.zoek(echtIx, 'chloe').parfums.length > 0, true);
});

test('echte data: elke naam is te vinden met zijn eigen naam', () => {
  let mis = [];
  for (const p of echt) {
    const r = Z.zoek(echtIx, p.merk + ' ' + p.naam);
    if (!r.parfums.length || (p.naam.length > 1 && !Z.zoek(echtIx, p.naam).parfums.length)) mis.push(p.id);
  }
  assert.deepEqual(mis, []);
});
