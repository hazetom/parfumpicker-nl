// Tegenspraak in de uitslag (audit 20 december 2026, bevinding 2.2): zinnen die tegen een antwoord ingaan, verdwijnen.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const T = require('../src/assets/js/tegenspraak.js');
const E = require('../src/assets/js/engine.js');

const D = (f) => path.join(__dirname, '..', 'data', f);
const J = (f) => JSON.parse(fs.readFileSync(D(f), 'utf8'));
const REGELS = (f) => fs.readFileSync(D(f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const PARFUMS = REGELS('parfums.jsonl');
const PER_ID = Object.fromEntries(PARFUMS.map((p) => [p.id, p]));
const CADEAU = Object.fromEntries(REGELS('cadeau.jsonl').map((r) => [r.id, r.als_cadeau || '']));
const VERHAAL = Object.fromEntries(REGELS('verhalen.jsonl').map((r) => [r.id, r]));
const NAMEN = T.maakNamen(PARFUMS);
const opties = (id, refs, seizoen = true) => ({ namen: NAMEN, refs: refs || [], eigen: PER_ID[id].naam, seizoen });

test("'s avonds: \"licht genoeg voor overdag\" verdwijnt, de rest van de zin blijft", () => {
  const z = VERHAAL['cacharel-amor-amor'].zo_ruikt_het;
  assert.ok(/licht genoeg voor overdag/.test(z), 'het voorbeeld staat nog in het verhaal');
  const r = T.zuiver(z, { moment: ['avond'] }, opties('cacharel-amor-amor', [], false));
  assert.ok(!/overdag/.test(r.tekst), r.tekst);
  assert.ok(/Na een tijdje wordt het zachter door jasmijn en wat vanille\./.test(r.tekst), 'het begin van de zin blijft: ' + r.tekst);
  // Overdag gekozen: dan klopt de zin juist en blijft hij staan.
  assert.strictEqual(T.zuiver(z, { moment: ['dagelijks'] }, opties('cacharel-amor-amor', [], false)).tekst.replace(/\s+/g, ' '), z.trim().replace(/\s+/g, ' '));
});

test('kantoor: "meer iets voor de avond dan voor overdag" en "niet voor kantoor" verdwijnen', () => {
  for (const id of ['versace-eros-edt', 'jean-paul-gaultier-le-male-le-parfum', 'dolce-gabbana-the-one']) {
    const r = T.zuiver(CADEAU[id], { moment: ['kantoor'] }, opties(id));
    assert.ok(!/(dan voor (overdag|kantoor)|niet voor kantoor)/.test(r.tekst), id + ': ' + r.tekst);
    assert.ok(r.weg.some((w) => w.labels.includes('moment:kantoor')), id);
  }
});

test('Weet ik niet: "Als ze La Vie Est Belle draagt" verdwijnt; wie La Vie Est Belle noemde, houdt de zin', () => {
  const id = 'elie-saab-le-parfum';
  assert.ok(/Als ze La Vie Est Belle draagt/.test(CADEAU[id]));
  const weet = T.zuiver(CADEAU[id], {}, opties(id, []));
  assert.ok(!/La Vie Est Belle/.test(weet.tekst), weet.tekst);
  assert.deepStrictEqual(weet.weg.map((w) => w.labels), [['geur']]);
  const lveb = T.zuiver(CADEAU[id], {}, opties(id, ['La Vie Est Belle']));
  assert.ok(/La Vie Est Belle/.test(lveb.tekst));
  // Een andere geur genoemd (Sauvage): dan past de aanname ook niet.
  assert.ok(!/Si van Armani/.test(T.zuiver(CADEAU['dolce-gabbana-the-one'], {}, opties('dolce-gabbana-the-one', ['Sauvage'])).tekst));
});

test('zinnen die bij het antwoord passen, blijven staan (ook met "niet te" of "nooit")', () => {
  const blijft = [
    ['Ze kan het op kantoor en \'s avonds dragen.', { moment: ['kantoor', 'avond'] }],
    ['Het is fruitig en warm, en niet zo sterk dat het op kantoor te veel wordt.', { moment: ['kantoor'] }],
    ['Ze kan het elke dag dragen, en op kantoor is het nooit te veel.', { moment: ['kantoor', 'dagelijks'] }],
    ['Het is niet te sterk voor kantoor en valt bij de meeste mannen goed.', { moment: ['kantoor'] }],
    ['Met Miss Dior doe je weinig fout als ze van rozen houdt.', {}],
    ['Kent ze Flowerbomb nog niet, geef dan eerst de gewone: deze is zwaarder en heel sterk.', {}]
  ];
  for (const [zin, a] of blijft) assert.strictEqual(T.zuiver(zin, a, { namen: NAMEN, refs: [], eigen: 'Miss Dior Eau de Parfum', seizoen: true }).tekst, zin);
});

test('seizoen: alleen bij één gekozen groep, en alleen de zin die er tegenin gaat', () => {
  const id = 'dior-fahrenheit';
  const zomer = T.zuiver(CADEAU[id], { seizoen: ['lente_zomer'] }, opties(id));
  assert.ok(!/voor de winter/.test(zomer.tekst), zomer.tekst);
  assert.ok(zomer.tekst.length > 20, 'de rest van de tekst blijft');
  assert.ok(/voor de winter/.test(T.zuiver(CADEAU[id], { seizoen: ['herfst_winter'] }, opties(id)).tekst));
  assert.ok(/voor de winter/.test(T.zuiver(CADEAU[id], { seizoen: ['lente_zomer', 'herfst_winter'] }, opties(id)).tekst));
});

test('alle cadeauteksten en verhalen: de gezuiverde tekst is een stuk van het origineel, met nette zinnen', () => {
  const sets = [{}, { moment: ['kantoor'] }, { moment: ['avond'] }, { moment: ['dagelijks', 'uitgaan'] }, { seizoen: ['lente_zomer'] }, { seizoen: ['herfst_winter'] }];
  for (const id of Object.keys(CADEAU)) {
    if (!PER_ID[id]) continue;
    const teksten = [[CADEAU[id], true], [(VERHAAL[id] || {}).zo_ruikt_het || '', false], [(VERHAAL[id] || {}).past_bij || '', true]];
    for (const [tekst, seizoen] of teksten) {
      for (const a of sets) {
        const r = T.zuiver(tekst, a, opties(id, [], seizoen));
        assert.ok(r.tekst.length <= tekst.length + 1, id);
        if (r.tekst) assert.ok(/[.!?]$/.test(r.tekst), id + ': ' + r.tekst);
        assert.ok(!/[–—]|\s,|\.\./.test(r.tekst), id + ': ' + r.tekst);
      }
    }
  }
});

test('richting half raak: de reden zegt wat de geur vooral is, niet "het houtige dat je zocht, zit erin"', () => {
  const BRONNEN = { parfums: PARFUMS, aanbod: J('aanbod.json'), accordMap: J('accord-map.json'), kloonmerken: J('kloonmerken.json') };
  const WOORD = { Fris: 'fris', Bloemig: 'bloemig', Amber: 'warm', Houtachtig: 'houtig' };
  let gezien = 0;
  for (const richting of ['fris', 'bloemig', 'warm', 'houtig']) {
    for (const voorWie of ['dames', 'heren']) {
      const u = E.explain(BRONNEN, { voorWie, bekendeGeurIds: [], richting, karakter: [], sterkte: null, moment: [], seizoen: [], budgetMax: null, cadeau: true });
      for (const it of u.top) {
        for (const z of it.redenen) assert.ok(!/dat je zocht, zit erin/.test(z), z);
        const c = it.criteria.find((x) => x.sleutel === 'richting');
        if (!c || c.score !== 0.5) continue;
        const eigen = WOORD[PER_ID[it.id].familie_hoofd];
        const zin = it.redenen.find((z) => z.includes(richting === 'warm' ? 'warm' : richting));
        if (!zin) continue;
        gezien++;
        assert.ok(zin.includes(eigen), it.id + ' (' + PER_ID[it.id].familie_hoofd + '): ' + zin);
      }
    }
  }
  assert.ok(gezien > 0, 'er is minstens een half rake richting bekeken');
});
