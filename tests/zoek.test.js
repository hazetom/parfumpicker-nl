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
  g: [['Wat is het verschil tussen EDT en EDP?', 'gidsen/edt-edp/', 'g'], ['Warme geuren voor de winter', 'lijstjes/warm/', 'l'], ['Parfum tot 50 euro', 'lijstjes/50/', 'l']]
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

/* ---------- woorden en noten ---------- */
const metWoorden = Z.bouwIndex({
  v: 1, f: '',
  p: [
    ['a-vanille-nu', 'Vanille Nu', 'Lab', 'u', 4000, '', [1, 0, 1]],              // kenmerk vanille, noot cederhout
    ['b-oud-eau', 'Oud Eau', 'Lab', 'u', 0, '', [0, 2]],                           // niet te koop: noten tellen niet (build.py geeft ze niet mee)
    ['c-zacht', 'Zacht', 'Lab', 'd', 3000, '', [1, 1, 0]],                         // kenmerk houtig, noot vanille
    ['d-oud', 'Donker', 'Lab', 'h', 5000, '', [0, 2]],                             // noot oud
    ['e-man', 'Club de Nuit Intense Man', 'Armaf', 'h', 2500, ''],
    ['f-chanel', 'Cocoon', 'Chanel', 'd', 9000, '']
  ],
  n: ['vanille', 'houtig', 'oud', 'witte muskus'],
  w: [
    [['moeder', 'schoonmoeder', 'oma'], [['Een parfum voor je moeder', 'Voor haar', 'voor-haar/#sit-moeder']], 1],
    [['vriend', 'man'], [['Een parfum voor je vriend', 'Voor hem', 'voor-hem/#sit-partner']], 1],
    [['valentijn', '14 februari'], [['Voor haar met Valentijn', 'Lijstje', 'lijstjes/v-haar/'], ['Voor hem met Valentijn', 'Lijstje', 'lijstjes/v-hem/'], ['Gids', 'Gids', 'gidsen/v/']], 2],
    [['tot 50', 'goedkoop', '50'], [['Parfum tot € 50', 'Lijstje', 'lijstjes/50/']], 2],
    [['vanille', 'zoet'], [['Warme geuren voor haar', 'Filter', 'voor-haar/?richting=warm#alle'], ['Warme geuren voor hem', 'Filter', 'voor-hem/?richting=warm#alle']], 3],
    [['belgie'], [['Woon je in België?', 'Vraag', 'faq/#belgie']], 1]
  ]
});
const titels = r => r.tips.map(t => t.titel);

test('een woord wijst naar een bestemming, bovenaan', () => {
  const r = Z.zoek(metWoorden, 'moeder');
  assert.deepEqual(titels(r), ['Een parfum voor je moeder']);
  assert.equal(r.tips[0].pad, 'voor-haar/#sit-moeder');
  assert.equal(r.leeg, false, 'een woord met een bestemming is nooit "niets gevonden"');
  assert.equal(r.bedoelJe, null);
  assert.deepEqual(titels(Z.zoek(metWoorden, 'Schoonmoeder')), ['Een parfum voor je moeder']);
  assert.deepEqual(titels(Z.zoek(metWoorden, 'BELGIË')), ['Woon je in België?']);
  assert.deepEqual(titels(Z.zoek(metWoorden, 'vlaanderen')), [], 'alleen wat in de lijst staat');
});

test('een woord telt als hele term: een begin ("moed") of een stuk ("oeder") geeft geen regel', () => {
  assert.deepEqual(titels(Z.zoek(metWoorden, 'moed')), []);
  assert.deepEqual(titels(Z.zoek(metWoorden, 'oeder')), []);
});

test('woordjes als "voor mijn" tellen niet mee, en een bedrag mag met euro of euroteken', () => {
  assert.deepEqual(titels(Z.zoek(metWoorden, 'voor mijn moeder')), ['Een parfum voor je moeder']);
  for (const q of ['tot 50', 'tot 50 euro', 'tot € 50', 'tot €50', 'goedkoop'])
    assert.deepEqual(titels(Z.zoek(metWoorden, q)), ['Parfum tot € 50'], q);
  assert.deepEqual(titels(Z.zoek(metWoorden, '14 februari')).length, 3);
});

test('losse woorden uit een zin tellen alleen als er geen parfum op naam past', () => {
  assert.deepEqual(titels(Z.zoek(metWoorden, 'cadeau voor mijn moeder')), ['Een parfum voor je moeder']);
  // "man" in de naam van een parfum: geen regel "voor je vriend" boven Club de Nuit Intense Man
  const r = Z.zoek(metWoorden, 'club de nuit intense man');
  assert.equal(r.parfums[0].id, 'e-man');
  assert.deepEqual(titels(r), []);
  // maar het woord zelf, helemaal, wijst wel
  assert.deepEqual(titels(Z.zoek(metWoorden, 'man')), ['Een parfum voor je vriend']);
});

test('twee woorden: de beste groep helemaal, van de volgende de eerste regel; hooguit vier', () => {
  const r = Z.zoek(metWoorden, 'valentijn en moeder');
  assert.deepEqual(titels(r), ['Een parfum voor je moeder', 'Voor haar met Valentijn']);
  assert.ok(titels(Z.zoek(metWoorden, 'valentijn')).length <= 3);
  assert.ok(Z.zoek(metWoorden, 'moeder oma vriend valentijn').tips.length <= 4);
});

test('noten en kenmerken: alleen parfums die te koop zijn, een kenmerk gaat voor een noot', () => {
  const r = Z.zoek(metWoorden, 'vanille');
  assert.deepEqual(r.noten.map(p => p.id), ['c-zacht'], 'Vanille Nu staat al in de lijst op naam');
  assert.deepEqual(r.parfums.map(p => p.id), ['a-vanille-nu']);
  const houtig = Z.zoek(metWoorden, 'houtig');
  assert.deepEqual(houtig.noten.map(p => p.id), ['c-zacht', 'a-vanille-nu']);
  assert.equal(houtig.noten[0].id, 'c-zacht', 'kenmerk houtig gaat voor de noot houtig');
  const oud = Z.zoek(metWoorden, 'oud');
  assert.deepEqual(oud.noten.map(p => p.id), ['d-oud'], 'Oud Eau is niet te koop en staat dus alleen op naam');
  assert.equal(oud.parfums[0].id, 'b-oud-eau');
});

test('noten: drie tekens is een heel woord, en een woord in een noot telt ("muskus" in "witte muskus")', () => {
  assert.equal(Z.zoek(metWoorden, 'ou').noten.length, 0);
  assert.equal(Z.zoek(metWoorden, 'oud').noten.length, 1);
  const ix = Z.bouwIndex({ p: [['m', 'Muskus Zacht', 'X', 'u', 1000, '', [0, 3]], ['n', 'Nacht', 'X', 'u', 1000, '', [0, 3]]], n: ['vanille', 'houtig', 'oud', 'witte muskus'] });
  assert.deepEqual(Z.zoek(ix, 'muskus').noten.map(p => p.id), ['n']);
  assert.deepEqual(Z.zoek(ix, 'witte').noten.map(p => p.id), ['n', 'm'], 'beide hebben de noot, kortste naam eerst');
});

test('"Bedoel je" alleen als het echt op een merk lijkt', () => {
  const merken = Z.bouwIndex({ p: [['a', 'Alien', 'Mugler', 'd', 1, ''], ['b', 'Boss', 'Hugo Boss', 'h', 1, ''], ['c', 'Si', 'Giorgio Armani', 'd', 1, ''], ['d', 'Zara', 'Zara', 'd', 1, '']] });
  for (const woord of ['moeder', 'baas', 'zoete', 'mama', 'koud', 'lief', 'neef', 'kado'])
    assert.equal(Z.zoek(merken, woord).bedoelJe, null, woord);
  assert.equal(Z.zoek(merken, 'muglr').bedoelJe, 'Mugler');
  assert.equal(Z.zoek(merken, 'gorgio armani').bedoelJe, 'Giorgio Armani');
  assert.equal(Z.zoek(klein, 'diro').bedoelJe, 'Dior', 'twee omgewisselde letters');
});

test('zonder woorden of noten in het bestand werkt alles zoals eerst', () => {
  const r = Z.zoek(klein, 'moeder');
  assert.deepEqual(r.tips, []);
  assert.deepEqual(r.noten, []);
  assert.equal(r.leeg, true);
});

/* ---------- de woordenlijst zelf (data/zoekwoorden.json) ---------- */
const zoekwoorden = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'zoekwoorden.json'), 'utf8'));
const echtMetWoorden = Z.bouwIndex({
  p: echt.map(p => [p.id, p.naam, p.merk, 'u', prijsVan(p.id), '']),
  w: zoekwoorden.groepen.map(g => [g.woorden, g.regels.map(r => [r.titel, r.sub || '', r.pad]), g.voorrang || 3])
});
const dieWoorden = ['zoet', 'vanille', 'fris', 'bloemig', 'houtig', 'citrus', 'musk', 'moeder', 'vader', 'vriendin', 'vriend', 'collega', 'schoonmoeder', 'oma',
  'valentijn', 'kerst', 'kantoor', 'winter', 'zomer', 'belgie', 'belgië', 'vlaanderen', 'goedkoop', 'tot 50', 'onder 50'];

test('de woordenlijst: elk woord uit de opdracht geeft een regel met een bestemming', () => {
  for (const w of dieWoorden) {
    const r = Z.zoek(echtMetWoorden, w);
    assert.ok(r.tips.length > 0, w);
    assert.ok(r.tips.every(t => t.titel && t.pad && !/^\//.test(t.pad)), w);
  }
});

test('de woordenlijst: belgie naar de vraag, valentijn naar de lijstjes en de gids, tot 50 naar het lijstje', () => {
  assert.equal(Z.zoek(echtMetWoorden, 'belgië').tips[0].pad, 'faq/#belgie');
  assert.deepEqual(Z.zoek(echtMetWoorden, 'valentijn').tips.map(t => t.pad),
    ['lijstjes/valentijn-voor-haar/', 'lijstjes/valentijn-voor-hem/', 'gidsen/parfum-voor-valentijnsdag/']);
  assert.equal(Z.zoek(echtMetWoorden, 'onder 50 euro').tips[0].pad, 'lijstjes/parfum-tot-50-euro/');
  assert.equal(Z.zoek(echtMetWoorden, 'moeder').tips[0].pad, 'voor-haar/#sit-moeder');
  assert.equal(Z.zoek(echtMetWoorden, 'vader').tips[0].pad, 'voor-hem/#sit-vader');
});

test('de woordenlijst: geen dubbele woorden, geen gedachtestreepjes, elke bestemming bestaat', () => {
  const gezien = {};
  for (const g of zoekwoorden.groepen) {
    assert.ok(g.woorden.length && g.regels.length, g.naam);
    for (const w of g.woorden) {
      const k = Z.normaliseer(w);
      assert.ok(!gezien[k] || gezien[k] === g.naam, `${w} staat in ${g.naam} en in ${gezien[k]}`);
      gezien[k] = g.naam;
    }
    for (const r of g.regels) {
      assert.ok(!/[\u2012-\u2015]| - /.test(r.titel + (r.sub || '')), 'geen gedachtestreepje: ' + r.titel);
      assert.ok(/^(voor-(haar|hem)\/|lijstjes\/[a-z0-9-]+\/$|gidsen\/[a-z0-9-]+\/$|faq\/#[a-z0-9-]+$)/.test(r.pad), r.pad);
    }
  }
  // lijstjes en gidsen: de bestanden in inhoud/ (build.py controleert dit ook nog eens op wat echt gebouwd wordt)
  const slugs = { lijstjes: fs.readdirSync(path.join(__dirname, '..', 'inhoud', 'lijstjes')).map(f => f.replace(/\.md$/, '')),
                  gidsen: fs.readdirSync(path.join(__dirname, '..', 'inhoud', 'artikelen')).map(f => f.replace(/\.md$/, '')) };
  for (const g of zoekwoorden.groepen) for (const r of g.regels) {
    const m = /^(lijstjes|gidsen)\/([a-z0-9-]+)\/$/.exec(r.pad);
    if (m) assert.ok(slugs[m[1]].includes(m[2]), `${r.pad} bestaat niet in inhoud/`);
  }
});

const zoekJson = path.join(__dirname, '..', 'dist', 'assets', 'data', 'zoek.json');
test('het gebouwde zoek.json: noten alleen bij parfums die te koop zijn, woorden mee', { skip: !fs.existsSync(zoekJson) && 'dist/ ontbreekt (draai eerst python build.py)' }, () => {
  const d = JSON.parse(fs.readFileSync(zoekJson, 'utf8'));
  assert.ok(Array.isArray(d.w) && d.w.length > 10);
  assert.ok(Array.isArray(d.n) && d.n.length > 50);
  assert.ok(d.p.every(r => r.length === 6 || (r.length === 7 && r[4] > 0)), 'noten alleen bij wat te koop is');
  const ix = Z.bouwIndex(d);
  const v = Z.zoek(ix, 'vanille');
  assert.ok(v.noten.length > 0 && v.noten.every(p => p.teKoop));
  assert.equal(v.tips.length, 2);
  assert.equal(Z.zoek(ix, 'moeder').leeg, false);
  assert.equal(Z.zoek(ix, 'moeder').bedoelJe, null);
});

test('een lijstje dat al als regel bovenaan staat komt niet nog eens onder Gidsen en lijstjes', () => {
  const ix = Z.bouwIndex({ p: [], g: [['Parfum voor haar met Valentijn', 'lijstjes/v-haar/', 'l'], ['Valentijn tips', 'gidsen/tips/', 'g']],
    w: [[['valentijn'], [['Voor haar met Valentijn', 'Lijstje', 'lijstjes/v-haar/']], 2]] });
  const r = Z.zoek(ix, 'valentijn');
  assert.deepEqual(r.tips.map(t => t.pad), ['lijstjes/v-haar/']);
  assert.deepEqual(r.gidsen.map(g => g.pad), ['gidsen/tips/']);
});

/* Op Voor haar en Voor hem staat de regel voor die kant eerst (opties.voor), en bij de geuren met het woord wat voor de ander is achteraan.
   Elders (zonder opties.voor) blijft de volgorde zoals hij was. */
test('opties.voor: de regel voor haar eerst op Voor haar, voor hem eerst op Voor hem, zonder opties zoals eerder', () => {
  const ix = Z.bouwIndex({ p: [], g: [], w: [[['zoet'], [['Warme geuren voor haar', 'x', 'voor-haar/?richting=warm#alle'], ['Warme geuren voor hem', 'x', 'voor-hem/?richting=warm#alle']], 3]] });
  assert.deepEqual(Z.zoek(ix, 'zoet').tips.map(t => t.pad), ['voor-haar/?richting=warm#alle', 'voor-hem/?richting=warm#alle']);
  assert.deepEqual(Z.zoek(ix, 'zoet', { voor: 'd' }).tips.map(t => t.pad), ['voor-haar/?richting=warm#alle', 'voor-hem/?richting=warm#alle']);
  assert.deepEqual(Z.zoek(ix, 'zoet', { voor: 'h' }).tips.map(t => t.pad), ['voor-hem/?richting=warm#alle', 'voor-haar/?richting=warm#alle']);
});

test('opties.voor: een lijstje of gids blijft tussen de eigen regel en die van de ander', () => {
  const ix = Z.bouwIndex({ p: [], g: [['Zachte geuren voor kantoor', 'lijstjes/kantoor/', 'l']],
    w: [[['zacht'], [['Zachte geuren voor kantoor', 'Lijstje', 'lijstjes/kantoor/'], ['Zachte geuren voor haar', 'x', 'voor-haar/?sterkte=subtiel#alle'], ['Zachte geuren voor hem', 'x', 'voor-hem/?sterkte=subtiel#alle']], 3]] });
  assert.deepEqual(Z.zoek(ix, 'zacht', { voor: 'd' }).tips.map(t => t.pad), ['voor-haar/?sterkte=subtiel#alle', 'lijstjes/kantoor/', 'voor-hem/?sterkte=subtiel#alle']);
  assert.deepEqual(Z.zoek(ix, 'zacht', { voor: 'h' }).tips.map(t => t.pad), ['voor-hem/?sterkte=subtiel#alle', 'lijstjes/kantoor/', 'voor-haar/?sterkte=subtiel#alle']);
});

test('opties.voor: bij de geuren met het woord staan eerst die voor die kant (en unisex), dan die voor de ander', () => {
  const ix = Z.bouwIndex({
    n: ['zoet', 'vanille'],
    p: [['h1', 'Heer Een', 'Merk', 'h', 5000, '', [1, 0]], ['h2', 'Heer Twee', 'Merk', 'h', 5000, '', [1, 0]], ['d1', 'Dame Een', 'Merk', 'd', 5000, '', [1, 0]],
        ['u1', 'Unisex Een', 'Merk', 'u', 5000, '', [1, 0]]],
    g: [], w: []
  });
  const namen = o => Z.zoek(ix, 'zoet', o).noten.map(p => p.id);
  assert.deepEqual(namen({ voor: 'd' }).slice(-2), ['h2', 'h1'].sort());   // wat voor hem is, achteraan
  assert.ok(namen({ voor: 'd' }).indexOf('d1') < namen({ voor: 'd' }).indexOf('h1'));
  assert.ok(namen({ voor: 'h' }).indexOf('h1') < namen({ voor: 'h' }).indexOf('d1'));
  assert.deepEqual(namen().length, 4);
});
