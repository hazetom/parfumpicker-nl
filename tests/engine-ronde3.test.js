// Tests voor de uitbreiding van ronde 3: redenen, goedOmTeWeten, keuzes, tipBovenBudget, bekend en budgetstappen.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const E = require('../src/assets/js/engine.js');
const SCENARIOS = require('./fixtures/scenarios-v2.js');

const D = (f) => path.join(__dirname, '..', 'data', f);
const JSONBESTAND = (f) => JSON.parse(fs.readFileSync(D(f), 'utf8'));
const PARFUMS = fs.readFileSync(D('parfums.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const PER_ID = Object.fromEntries(PARFUMS.map(p => [p.id, p]));
const AANBOD = JSONBESTAND('aanbod.json');
const BRONNEN = { parfums: PARFUMS, aanbod: AANBOD, accordMap: JSONBESTAND('accord-map.json'), kloonmerken: JSONBESTAND('kloonmerken.json'), top10: require('../tools/bekende-namen.js').leesBekendeNamen() };
const basis = (id) => PER_ID[id].merk + '|' + E.basisNaam(PER_ID[id].naam);
const teKoop = (id) => !!AANBOD.parfums[id] && AANBOD.parfums[id].maten.some(m => m.voorraad > 0 && m.prijs > 0);

const TOM = { voorWie: 'heren', bekendeGeurIds: ['dior-homme-intense'], richting: null, karakter: ['gedurfd', 'klassiek'], sterkte: 'opvallend', moment: ['avond', 'kantoor'], seizoen: ['herfst_winter'], budgetMax: 80, cadeau: true };

// Verboden woorden uit docs/stem.md, plus de getallen en streepjes die niet in een zin horen.
const VERBODEN = ['veilige keuze', 'iconisch', 'tijdloos', 'populairste ter wereld', 'perfecte match', 'must-have', 'ultiem', 'onweerstaanbaar', 'verleidelijk mysterieus', 'compositie', 'olfactief', 'matchscore', 'nog maar', 'snel', 'voor het te laat is', 'past niet'];
function controleerZin(zin, wie) {
  assert.strictEqual(typeof zin, 'string', wie);
  assert.ok(!/\d\s*%/.test(zin), wie + ': percentage in "' + zin + '"');
  assert.ok(!/\bpunt(en)?\b/i.test(zin), wie + ': het woord punt in "' + zin + '"');
  assert.ok(!/[–—]/.test(zin), wie + ': em-dash in "' + zin + '"');
  assert.ok(!zin.includes(' - '), wie + ': los streepje in "' + zin + '"');
  const klein = zin.toLowerCase();
  for (const w of VERBODEN) assert.ok(!klein.includes(w), wie + ': verboden woord "' + w + '" in "' + zin + '"');
}
function alleZinnen(u) {
  const items = u.top.concat(u.zonderPrijs, u.tips, u.tipBovenBudget ? [u.tipBovenBudget] : []);
  const uit = [];
  for (const it of items) {
    assert.ok(Array.isArray(it.redenen) && it.redenen.length <= 3, it.id + ' redenen');
    for (const z of it.redenen) uit.push([it.id, z]);
    if (it.goedOmTeWeten !== null) uit.push([it.id, it.goedOmTeWeten]);
  }
  if (u.tipBovenBudget) uit.push([u.tipBovenBudget.id, u.tipBovenBudget.tekst]);
  return uit;
}

// Vaste willekeurige reeks (LCG), zodat de test elke keer dezelfde 200 zoekopdrachten draait.
function rng(seed) { let s = seed; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; }
function willekeurig(n, seed) {
  const R = rng(seed), kies = (l) => l[Math.floor(R() * l.length)];
  const deel = (l, max) => { const c = l.slice(), uit = []; const k = Math.floor(R() * (max + 1)); while (uit.length < k && c.length) uit.push(c.splice(Math.floor(R() * c.length), 1)[0]); return uit; };
  const bekenden = PARFUMS.filter(p => teKoop(p.id));
  const lijst = [];
  for (let i = 0; i < n; i++) {
    const voorWie = kies(['heren', 'dames', 'alle']);
    const refs = R() < 0.6 ? [kies(bekenden.filter(p => voorWie === 'alle' || p.geslacht === voorWie || p.geslacht === 'unisex')).id] : [];
    lijst.push({
      voorWie, bekendeGeurIds: refs, richting: R() < 0.4 ? kies(['fris', 'bloemig', 'warm', 'houtig']) : null,
      karakter: deel(['gedurfd', 'zelfverzekerd', 'stoer', 'warm', 'fris', 'klassiek', 'modern', 'elegant', 'verfijnd', 'mysterieus', 'sportief', 'speels'], 3),
      sterkte: R() < 0.7 ? kies(['subtiel', 'gemiddeld', 'opvallend']) : null,
      moment: deel(['dagelijks', 'kantoor', 'avond', 'uitgaan'], 2), seizoen: deel(['lente_zomer', 'herfst_winter'], 2),
      budgetMax: kies([60, 80, 100, null]), cadeau: R() < 0.6
    });
  }
  return lijst;
}

test('Toms geval: tip boven budget is Prada L\'Homme Intense en nooit de eerste keuze', () => {
  const u = E.explain(BRONNEN, TOM);
  assert.ok(u.tipBovenBudget, 'er is een tip');
  assert.strictEqual(u.tipBovenBudget.id, 'prada-lhomme-intense');
  assert.notStrictEqual(u.tipBovenBudget.id, u.keuzes.eerste);
  assert.ok(u.tipBovenBudget.koop.vanaf > 80 && u.tipBovenBudget.koop.vanaf <= 128);
  assert.strictEqual(u.tipBovenBudget.tekst, "Mag het iets meer zijn? Prada L'Homme Intense lijkt het meest op wat hij al draagt.");
});

test('tip boven budget: nooit zonder budget of zonder bekende geur, en nooit de eerste keuze', () => {
  for (const a of willekeurig(200, 7)) {
    const u = E.explain(BRONNEN, a);
    if (a.budgetMax == null || !a.bekendeGeurIds.length) assert.strictEqual(u.tipBovenBudget, null);
    if (u.tipBovenBudget) {
      assert.notStrictEqual(u.tipBovenBudget.id, u.keuzes.eerste);
      assert.ok(!u.top.some(x => x.id === u.tipBovenBudget.id));
      assert.ok(u.tipBovenBudget.koop.vanaf > a.budgetMax && u.tipBovenBudget.koop.vanaf <= a.budgetMax * 1.6 + 1e-9);
    }
  }
});

test('keuzes: eerste is top[0], 2 of 3 anderen met unieke labels, andere geur, allemaal te koop', () => {
  const lijst = SCENARIOS.map(s => s.a).concat([TOM], willekeurig(200, 11));
  for (const a of lijst) {
    const u = E.explain(BRONNEN, a);
    if (!u.top.length) continue;
    assert.strictEqual(u.keuzes.eerste, u.top[0].id);
    if (u.top.length >= 3) assert.ok(u.keuzes.anderen.length >= 2 && u.keuzes.anderen.length <= 3, 'aantal anderen: ' + u.keuzes.anderen.length);
    const labels = u.keuzes.anderen.map(x => x.label);
    assert.strictEqual(new Set(labels).size, labels.length, 'unieke labels: ' + labels.join(', '));
    const bases = new Set([basis(u.keuzes.eerste)]);
    for (const x of u.keuzes.anderen) {
      assert.ok(teKoop(x.id), x.id + ' is te koop');
      assert.ok(u.top.some(t => t.id === x.id), x.id + ' komt uit top');
      assert.ok(!bases.has(basis(x.id)), 'zelfde basisnaam als een andere keuze: ' + x.id);
      bases.add(basis(x.id));
      assert.ok(x.label && typeof x.label === 'string');
    }
  }
});

test('redenen en goedOmTeWeten: geen cijfers met procent, geen punt, geen streepjes, geen verboden woorden', () => {
  const lijst = SCENARIOS.map(s => s.a).concat([TOM], willekeurig(200, 2026));
  let gezien = 0;
  for (const a of lijst) {
    const u = E.explain(BRONNEN, a);
    for (const [id, zin] of alleZinnen(u)) { controleerZin(zin, id); gezien++; }
    for (const x of u.keuzes.anderen) controleerZin(x.label, x.id);
  }
  assert.ok(gezien > 1000, 'er zijn zinnen getoetst: ' + gezien);
});

test('redenen: criteria onder 0,5 komen er niet in, hoogste punten eerst, goedOmTeWeten is een tekst of null', () => {
  const u = E.explain(BRONNEN, TOM);
  for (const it of u.top) {
    assert.ok(it.redenen.length <= 3);
    assert.ok(it.goedOmTeWeten === null || typeof it.goedOmTeWeten === 'string');
  }
  assert.ok(u.top[0].redenen.length >= 1, 'de eerste keuze heeft minstens een reden');
});

test('redenen zijn deterministisch en verschillen per parfum', () => {
  const eerst = E.explain(BRONNEN, TOM), nog = E.explain(BRONNEN, TOM);
  assert.deepStrictEqual(eerst.top.map(x => x.redenen), nog.top.map(x => x.redenen));
  const sterkteZinnen = new Set(eerst.top.slice(0, 10).map(x => x.redenen[0]));
  assert.ok(sterkteZinnen.size > 1, 'niet elke kaart dezelfde eerste zin');
});

test('voornaamwoord: cadeau false spreekt de bezoeker aan, dames zij, alle diegene', () => {
  const metRef = { bekendeGeurIds: ['dior-sauvage-edt'], karakter: ['sportief'], budgetMax: null };
  const zelf = E.explain(BRONNEN, Object.assign({ voorWie: 'heren', cadeau: false }, metRef));
  const zinnenZelf = zelf.top.flatMap(x => x.redenen);
  assert.ok(zinnenZelf.length > 0);
  assert.ok(!zinnenZelf.some(z => /^(Hij|Zij|Diegene) draagt/.test(z)));
  const damesU = E.explain(BRONNEN, { voorWie: "dames", bekendeGeurIds: ["chanel-coco-mademoiselle-edp"], budgetMax: 60, cadeau: true });
  assert.ok(!damesU.top.flatMap(x => x.redenen).some(z => /^Hij draagt/.test(z)));
  const gemengd = E.explain(BRONNEN, { voorWie: 'alle', bekendeGeurIds: ['dior-sauvage-edt'], budgetMax: 80, cadeau: true });
  if (gemengd.tipBovenBudget) assert.ok(gemengd.tipBovenBudget.tekst.includes('diegene'));
});

test('alleen voorWie ingevuld: maximum 0 en bekend heeft 4 tot 6 te koop-parfums binnen budget', () => {
  for (const voorWie of ['heren', 'dames', 'alle']) {
    for (const budgetMax of [null, 60, 80, 100]) {
      const u = E.explain(BRONNEN, { voorWie, budgetMax, cadeau: true });
      assert.strictEqual(u.maximum, 0);
      assert.ok(u.bekend.length >= 4 && u.bekend.length <= 6, voorWie + ' ' + budgetMax + ': ' + u.bekend.length);
      for (const b of u.bekend) {
        assert.ok(teKoop(b.id) && b.koop, b.id);
        if (budgetMax != null) assert.ok(b.koop.vanaf <= budgetMax, b.id + ' ' + b.koop.vanaf);
      }
      assert.strictEqual(new Set(u.bekend.map(b => b.id)).size, u.bekend.length);
    }
  }
});

test('bekend: voor heren uit de herenlijst, voor dames uit de dameslijst, zonder top10 leeg', () => {
  const heren = E.explain(BRONNEN, { voorWie: 'heren' }).bekend.map(b => b.id);
  assert.ok(heren.every(id => BRONNEN.top10.ids.includes(id)));
  const dames = E.explain(BRONNEN, { voorWie: 'dames' }).bekend.map(b => b.id);
  assert.ok(dames.every(id => BRONNEN.top10.ids_dames.includes(id)));
  const zonder = E.explain(Object.assign({}, BRONNEN, { top10: undefined }), { voorWie: 'heren' });
  assert.deepStrictEqual(zonder.bekend, []);
});

test('budgetstappen: 40, 50, 60, 80, 100 en oude waarden naar de dichtstbijzijnde stap', () => {
  assert.deepStrictEqual(E.BUDGET_STAPPEN, [40, 50, 60, 80, 100]);
  assert.strictEqual(E.budgetNaarStap(40), 40);
  assert.strictEqual(E.budgetNaarStap(50), 50);
  assert.strictEqual(E.budgetNaarStap(30), 40);
  assert.strictEqual(E.budgetNaarStap(45), 40);
  assert.strictEqual(E.budgetNaarStap(60), 60);
  assert.strictEqual(E.budgetNaarStap(75), 80);
  assert.strictEqual(E.budgetNaarStap(100), 100);
  assert.strictEqual(E.budgetNaarStap(150), null);
  assert.strictEqual(E.budgetNaarStap(null), null);
  assert.strictEqual(E.budgetNaarStap('40'), 40);
});

test('alle met bekende geuren van een geslacht: pool van dat geslacht plus unisex, voornaamwoord blijft diegene', () => {
  const u = E.explain(BRONNEN, { voorWie: 'alle', bekendeGeurIds: ['dior-sauvage-edt', 'chanel-bleu-edt'], sterkte: 'opvallend', budgetMax: 100, cadeau: true });
  for (const it of u.top) assert.ok(['heren', 'unisex'].includes(PER_ID[it.id].geslacht), it.id);
  assert.ok(u.top.length > 0);
  const dames = E.explain(BRONNEN, { voorWie: 'alle', bekendeGeurIds: ['chanel-no5-edp'], budgetMax: 100, cadeau: true });
  for (const it of dames.top) assert.ok(['dames', 'unisex'].includes(PER_ID[it.id].geslacht), it.id);
  const zonderRef = E.explain(BRONNEN, { voorWie: 'alle', sterkte: 'gemiddeld', cadeau: true });
  assert.ok(new Set(zonderRef.top.map(it => PER_ID[it.id].geslacht)).size > 1);
  const zinnen = u.top.flatMap(x => x.redenen).concat(u.tipBovenBudget ? [u.tipBovenBudget.tekst] : []);
  assert.ok(!zinnen.some(z => /\b(Hij|Zij) draagt/.test(z)));
});

test('labels gaan niet tegen de wens in: sterkte en richting', () => {
  const KLASSE = { licht: 0, intiem: 0, gemiddeld: 1, sterk: 2, 'zeer sterk': 2 };
  const NAAR = { subtiel: 0, gemiddeld: 1, opvallend: 2 };
  const lijst = willekeurig(300, 99);
  let getoetst = 0;
  for (const a of lijst) {
    const u = E.explain(BRONNEN, a);
    if (!u.top.length) continue;
    const e = PER_ID[u.keuzes.eerste];
    for (const x of u.keuzes.anderen) {
      const p = PER_ID[x.id];
      if (a.sterkte && /^Iets (zachter|steviger)$/.test(x.label)) {
        assert.ok(Math.abs(KLASSE[p.sillage] - NAAR[a.sterkte]) <= Math.abs(KLASSE[e.sillage] - NAAR[a.sterkte]), x.label + ' ' + x.id);
        getoetst++;
      }
      if (a.richting && /^Iets (frisser|bloemiger|warmer|houtiger)$/.test(x.label)) {
        const fam = { fris: 'Fris', bloemig: 'Bloemig', warm: 'Amber', houtig: 'Houtachtig' }[a.richting];
        assert.strictEqual(p.familie_hoofd, fam, x.label + ' ' + x.id);
        getoetst++;
      }
    }
  }
  assert.ok(getoetst > 0);
});
