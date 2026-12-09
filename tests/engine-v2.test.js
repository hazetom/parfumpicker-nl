// Tests voor engine v2: de invarianten 1 tot en met 6 uit docs/engine-contract.md.
// Invariant 7 (scenario-verwachtingen) volgt als de dirigent die aanlevert.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const E = require('../src/assets/js/engine.js');
const SCENARIOS = require('./fixtures/scenarios-v2.js');

const D = (f) => path.join(__dirname, '..', 'data', f);
const JSONBESTAND = (f) => JSON.parse(fs.readFileSync(D(f), 'utf8'));
const PARFUMS = fs.readFileSync(D('parfums.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const bronnen = (extra) => Object.assign({ parfums: PARFUMS, aanbod: JSONBESTAND('aanbod.json'), accordMap: JSONBESTAND('accord-map.json'), kloonmerken: JSONBESTAND('kloonmerken.json') }, extra);
const klaar = (u) => JSON.stringify(u);
const alleItems = (u) => u.top.concat(u.zonderPrijs, u.tips);

test('invariant 1: percentage tussen 0 en 100, punten is de som van de criteria', () => {
  for (const sc of SCENARIOS) {
    const u = E.explain(bronnen(), sc.a);
    for (const item of alleItems(u)) {
      const som = item.criteria.reduce((s, c) => s + c.punten, 0);
      assert.ok(Math.abs(item.punten - som) < 1e-9, sc.id + ' ' + item.id + ': punten ' + item.punten + ' tegen som ' + som);
      for (const c of item.criteria) assert.ok(Math.abs(c.punten - c.gewicht * c.score) < 1e-9);
      if (u.maximum > 0) {
        assert.ok(item.percentage >= 0 && item.percentage <= 100, sc.id + ' ' + item.id + ' ' + item.percentage);
        assert.ok(item.punten <= u.maximum + 1e-9);
        // het percentage is na te rekenen uit het getoonde puntental (een decimaal, naar beneden afgerond)
        assert.ok(item.puntenTonen <= item.punten + 1e-9 && item.punten - item.puntenTonen < 0.1 + 1e-9, sc.id + ' ' + item.id + ' puntenTonen ' + item.puntenTonen);
        assert.strictEqual(Math.round(item.puntenTonen * 10), item.puntenTonen * 10 > 0 ? Math.round(item.puntenTonen * 10) : 0);
        assert.strictEqual(item.percentage, Math.floor(item.puntenTonen / u.maximum * 100 + 1e-9), sc.id + ' ' + item.id);
        if (item.percentage === 100) assert.ok(Math.abs(item.punten - u.maximum) < 1e-9, sc.id + ' ' + item.id + ': 100% zonder alle punten');
      } else {
        assert.strictEqual(item.percentage, null);
      }
    }
    assert.strictEqual(u.maximum, alleItems(u).length ? alleItems(u)[0].criteria.reduce((s, c) => s + c.gewicht, 0) : u.maximum);
  }
});

test('invariant 2: zelfde invoer geeft zelfde uitvoer, ook als de data omgekeerd staat', () => {
  const omgekeerdAanbod = JSONBESTAND('aanbod.json');
  omgekeerdAanbod.parfums = Object.fromEntries(Object.entries(omgekeerdAanbod.parfums).reverse());
  const omgekeerd = bronnen({ parfums: PARFUMS.slice().reverse(), aanbod: omgekeerdAanbod });
  for (const sc of SCENARIOS) {
    const normaal = klaar(E.explain(bronnen(), sc.a));
    assert.strictEqual(klaar(E.explain(bronnen(), sc.a)), normaal, 'herhaling scenario ' + sc.id);
    assert.strictEqual(klaar(E.explain(omgekeerd, sc.a)), normaal, 'omgekeerde data scenario ' + sc.id);
  }
});

test('invariant 3: prijzen en links in het aanbod veranderen de volgorde van top niet', () => {
  const aanbod = JSONBESTAND('aanbod.json');
  for (const item of Object.values(aanbod.parfums)) {
    item.maten.forEach((m, i) => { m.prijs = Math.round((m.prijs * (1.3 - 0.1 * (i % 3))) * 100) / 100; m.url = 'https://voorbeeld.test/' + m.ean; });
    item.vanaf = Math.min(...item.maten.map(m => m.prijs));
  }
  for (const sc of SCENARIOS) {
    // zonder budget blijft het stel parfums dat te koop is gelijk; met budget alleen als de prijzen hetzelfde stel over houden
    const antwoorden = Object.assign({}, sc.a, { budgetMax: null });
    const voor = E.explain(bronnen(), antwoorden);
    const na = E.explain(bronnen({ aanbod }), antwoorden);
    assert.deepStrictEqual(na.top.map(x => x.id), voor.top.map(x => x.id), 'scenario ' + sc.id);
    assert.deepStrictEqual(na.top.map(x => x.punten), voor.top.map(x => x.punten));
  }
});

test('invariant 4: volledig daalt of blijft gelijk bij elk extra antwoord', () => {
  const volgorde = ['karakter', 'sterkte', 'moment', 'seizoen', 'bekendeGeurIds', 'budgetMax'];
  for (const sc of SCENARIOS) {
    const aanwezig = volgorde.filter(k => { const v = sc.a[k]; return Array.isArray(v) ? v.length : v != null; });
    if (!aanwezig.length) continue;
    for (const start of [aanwezig, aanwezig.slice().reverse()]) {
      let antwoorden = { voorWie: sc.a.voorWie, bekendeGeurIds: [], richting: null, karakter: [], sterkte: null, moment: [], seizoen: [], budgetMax: null, cadeau: sc.a.cadeau };
      let vorige = Infinity, eerste = true;
      for (const k of start) {
        antwoorden = Object.assign({}, antwoorden, { [k]: sc.a[k] });
        // het eerste criterium kan niet verglijken met "geen criteria": dan is er geen percentage, dus 0 volledig
        const hoeveel = E.explain(bronnen(), antwoorden).trechter.volledig;
        const heeftCriterium = ['karakter', 'sterkte', 'moment', 'seizoen', 'bekendeGeurIds'].some(x => { const v = antwoorden[x]; return Array.isArray(v) ? v.length : v != null; });
        if (heeftCriterium) {
          if (!eerste) assert.ok(hoeveel <= vorige, 'scenario ' + sc.id + ' stap ' + k + ': ' + hoeveel + ' na ' + vorige);
          vorige = hoeveel; eerste = false;
        }
      }
    }
  }
});

test('invariant 5: elk accord in parfums.jsonl staat in accord-map.json', () => {
  const kaart = JSONBESTAND('accord-map.json').accords;
  const onbekend = new Set();
  for (const p of PARFUMS) for (const a of p.accords) if (!kaart[a.toLowerCase()] && !kaart[a]) onbekend.add(a);
  assert.deepStrictEqual([...onbekend], []);
  for (const v of Object.values(kaart)) assert.ok(v.kern && v.groep);
});

// Kleine, handgemaakte bronnen voor de rekenregels.
function klein() {
  const p = (id, merk, naam, extra) => Object.assign({ id, merk, naam, geslacht: 'dames', concentratie: 'EDP', familie_hoofd: 'Bloemig', accords: ['roos'], noten_top: [], noten_hart: [], noten_basis: [], sillage: 'gemiddeld', seizoen: ['lente'], moment: ['dagelijks'], prijsklasse: '€€', persoonlijkheid: ['elegant'], lijkt_op: [] }, extra);
  const parfums = [
    p('a-edp', 'A', 'Alfa'),
    p('a-edt', 'A', 'Alfa', { concentratie: 'EDT' }),
    p('b', 'B', 'Beta'),
    p('c', 'C', 'Gamma', { persoonlijkheid: ['stoer'], prijsklasse: '€€€' }),
    p('kloon', 'Armaf', 'Kloon', { lijkt_op: ['Alfa EDP'], prijsklasse: '€' }),
    p('man', 'D', 'Delta', { geslacht: 'heren' })
  ];
  const aanbod = { bijgewerkt: '2026-01-01', winkel: 'Winkel', parfums: {
    b: { maten: [{ ml: 30, prijs: 30, url: 'u30', ean: '1', voorraad: 5 }, { ml: 100, prijs: 90, url: 'u100', ean: '2', voorraad: 5 }], vanaf: 30, levertijd: '1 tot 2 werkdagen' },
    c: { maten: [{ ml: 50, prijs: 120, url: 'u', ean: '3', voorraad: 0 }], vanaf: 120 },
    kloon: { maten: [{ ml: 100, prijs: 25, url: 'k', ean: '4', voorraad: 3 }], vanaf: 25 } } };
  return { parfums, aanbod, accordMap: { accords: { roos: { kern: 'roos', groep: 'bloemig' } } }, kloonmerken: { merken: ['Armaf'] } };
}

test('pool: voorWie, bekende geur en zijn andere concentratie vallen af', () => {
  const u = E.explain(klein(), { voorWie: 'dames', bekendeGeurIds: ['a-edp'], cadeau: false });
  const ids = alleItems(u).map(x => x.id);
  assert.ok(!ids.includes('a-edp') && !ids.includes('a-edt') && !ids.includes('man'));
  assert.deepStrictEqual(u.referenties, [{ id: 'a-edp', naam: 'Alfa', merk: 'A' }]);
  assert.deepStrictEqual(u.zelfdeGeur.map(x => [x.id, x.concentratie, x.koop]), [['a-edt', 'EDT', null]]);
  assert.strictEqual(u.trechter.apartGezet.zelfdeGeur, 1);
});

test('basisnaam: concentratiewoorden aan het eind vallen weg, flankers blijven', () => {
  assert.strictEqual(E.basisNaam('Sauvage'), 'sauvage');
  assert.strictEqual(E.basisNaam('Sauvage Eau de Parfum'), 'sauvage');
  assert.strictEqual(E.basisNaam('Sauvage Parfum'), 'sauvage');
  assert.strictEqual(E.basisNaam('Coco Mademoiselle Eau de Toilette'), 'coco mademoiselle');
  assert.strictEqual(E.basisNaam('Sauvage Elixir'), 'sauvage elixir');
  assert.notStrictEqual(E.basisNaam('Le Male Le Parfum'), E.basisNaam('Le Male'));
});

test('groepen: te koop in top, de rest zonder prijs, een kloon bij een cadeau als tip', () => {
  const k = klein();
  const cadeau = E.explain(k, { voorWie: 'dames', bekendeGeurIds: ['a-edp'], cadeau: true });
  assert.deepStrictEqual(cadeau.top.map(x => x.id), ['b']);
  assert.deepStrictEqual(cadeau.zonderPrijs.map(x => x.id), ['c']);
  assert.deepStrictEqual(cadeau.tips.map(x => [x.id, x.alternatiefVoor]), [['kloon', 'a-edp']]);
  assert.deepStrictEqual(cadeau.trechter.apartGezet, { zelfdeGeur: 1, alternatieven: 1 });
  assert.deepStrictEqual(cadeau.zelfdeGeur.map(x => x.id), ['a-edt']);
  const gewoon = E.explain(k, { voorWie: 'dames', bekendeGeurIds: ['a-edp'], cadeau: false });
  assert.deepStrictEqual(gewoon.top.map(x => x.id).sort(), ['b', 'kloon']);
  assert.strictEqual(gewoon.tips.length, 0);
  assert.strictEqual(cadeau.zonderPrijs[0].koop, null);
  assert.strictEqual(cadeau.zonderPrijs[0].prijsklasse, '€€€');
});

test('budget: te koop naar goedkoopste maat, anders naar prijsklasse; koop.maat is de grootste die past', () => {
  const k = klein();
  const u = E.explain(k, { voorWie: 'dames', budgetMax: 40 });
  assert.deepStrictEqual(u.top.map(x => x.id).sort(), ['b', 'kloon']);
  assert.strictEqual(u.zonderPrijs.length, 0, 'prijsklasse €€ en €€€ vallen buiten 40');
  assert.strictEqual(u.top.find(x => x.id === 'b').koop.maat.ml, 30);
  const ruim = E.explain(k, { voorWie: 'dames', budgetMax: 100 });
  assert.strictEqual(ruim.top.find(x => x.id === 'b').koop.maat.ml, 100);
  assert.strictEqual(ruim.top.find(x => x.id === 'b').koop.vanaf, 30);
  const zonder = E.explain(k, { voorWie: 'dames' });
  assert.strictEqual(zonder.top.find(x => x.id === 'b').koop.maat.ml, 30);
});

test('zonder antwoorden: geen percentage, maximum 0, weinigInfo, alfabetisch en gelijk met de vorige', () => {
  const u = E.explain(klein(), { voorWie: 'dames' });
  assert.strictEqual(u.maximum, 0);
  assert.strictEqual(u.weinigInfo, true);
  assert.ok(u.top.every(x => x.percentage === null && x.punten === 0));
  assert.deepStrictEqual(u.top.map(x => x.gelijkMetVorige), [false, true]);
  assert.deepStrictEqual(u.trechter, { totaal: 6, voorWie: 5, kandidaten: 5, binnenBudget: 5, teKoop: 2, volledig: 0, goed: 0, apartGezet: { zelfdeGeur: 0, alternatieven: 0 } });
});

test('percentage is punten gedeeld door het maximum van de beantwoorde criteria', () => {
  const u = E.explain(klein(), { voorWie: 'dames', karakter: ['elegant', 'stoer'], sterkte: 'opvallend' });
  const b = u.top.find(x => x.id === 'b');
  // karakter 1 van 2: 1,5 punt; sterkte gemiddeld bij gekozen opvallend: 0,5 maal 2 = 1 punt; maximum 5
  assert.strictEqual(b.punten, 2.5);
  assert.strictEqual(b.percentage, 50);
  assert.strictEqual(u.maximum, 5);
});

test('gelijkenis is glijdend: score uit ruw, gewicht 5, lijkt_op telt niet mee', () => {
  assert.strictEqual(E.gelijkenisScore(0.20), 0);
  assert.strictEqual(E.gelijkenisScore(0.10), 0);
  assert.strictEqual(E.gelijkenisScore(0.55), 1);
  assert.strictEqual(E.gelijkenisScore(0.90), 1);
  assert.ok(Math.abs(E.gelijkenisScore(0.375) - 0.5) < 1e-12);
  assert.deepStrictEqual(['sterk', 'verwant', 'overlap', 'geen'], [0.75, 0.45, 0.15, 0.14].map(E.niveauVoorScore));
  const k = klein();
  const u = E.explain(k, { voorWie: 'dames', bekendeGeurIds: ['a-edp'], cadeau: false });
  const kloon = u.top.find(x => x.id === 'kloon').criteria[0];
  assert.strictEqual(kloon.gewicht, 5);
  assert.ok(Math.abs(kloon.ruw - 0.65) < 1e-9, 'zelfde accords en groep en familie: 0,35 + 0,20 + 0,10');
  assert.strictEqual(kloon.score, 1);
  assert.strictEqual(kloon.niveau, 'sterk');
  assert.strictEqual(kloon.met, 'a-edp');
  assert.deepStrictEqual(kloon.gedeeld, ['roos']);
  assert.ok(/^Sterk verwant aan Alfa/.test(kloon.tekst) && kloon.tekst.indexOf(String.fromCharCode(8212)) === -1);
  // een parfum dat in lijkt_op staat maar niets deelt, krijgt geen punten voor gelijkenis
  const k2 = klein();
  k2.parfums[2].accords = []; k2.parfums[2].familie_hoofd = 'Fris'; k2.parfums[2].lijkt_op = ['Alfa EDP'];
  const b = E.explain(k2, { voorWie: 'dames', bekendeGeurIds: ['a-edp'], cadeau: false }).top.find(x => x.id === 'b').criteria[0];
  assert.strictEqual(b.score, 0);
  assert.strictEqual(b.niveau, 'geen');
});

test('tips: alleen met eigen lijkt_op naar de bekende geur en genoeg gemeten gelijkenis', () => {
  const k = klein();
  k.parfums[4].accords = []; k.parfums[4].familie_hoofd = 'Fris'; // kloon deelt niets meer met Alfa
  const u = E.explain(k, { voorWie: 'dames', bekendeGeurIds: ['a-edp'], cadeau: true });
  assert.deepStrictEqual(u.tips, []);
  assert.ok(![...u.top, ...u.zonderPrijs].some(x => x.id === 'kloon'), 'een alternatief staat nooit in top of zonderPrijs');
  assert.strictEqual(u.trechter.apartGezet.alternatieven, 1);
  // zonder bekende geur: wel apart gezet, geen tips
  const z = E.explain(klein(), { voorWie: 'dames', cadeau: true });
  assert.deepStrictEqual(z.tips, []);
  assert.strictEqual(z.trechter.apartGezet.alternatieven, 1);
});

test('invariant 6: bij een cadeau geen alternatief in top of zonderPrijs, en nooit de bekende geur of dezelfde geur', () => {
  const parfumsPerId = Object.fromEntries(PARFUMS.map(p => [p.id, p]));
  const kloon = new Set(JSONBESTAND('kloonmerken.json').merken);
  for (const sc of SCENARIOS) {
    const u = E.explain(bronnen(), sc.a);
    const bekend = sc.a.bekendeGeurIds.map(id => parfumsPerId[id]);
    for (const item of [...u.top, ...u.zonderPrijs, ...u.tips]) {
      const p = parfumsPerId[item.id];
      assert.ok(!bekend.some(r => r.id === p.id), sc.id + ': bekende geur zelf in de lijst');
      assert.ok(!bekend.some(r => r.merk === p.merk && E.basisNaam(r.naam) === E.basisNaam(p.naam)), sc.id + ': ' + p.id + ' is dezelfde geur');
    }
    for (const item of [...u.top, ...u.zonderPrijs]) {
      const p = parfumsPerId[item.id];
      assert.ok(!(kloon.has(p.merk) && p.lijkt_op.length), sc.id + ': ' + p.id + ' is een voordelig alternatief');
    }
    for (const t of u.tips) {
      const p = parfumsPerId[t.id];
      assert.ok(kloon.has(p.merk) && sc.a.bekendeGeurIds.includes(t.alternatiefVoor));
      assert.ok(t.criteria.find(c => c.sleutel === 'gelijkenis') && E.gelijkenisScore(E.ruweGelijkenis(E.maakIndex(bronnen()).profielen[p.id], E.maakIndex(bronnen()).profielen[t.alternatiefVoor])) >= E.TIP_MIN_SCORE);
    }
    assert.ok(u.tips.length <= 3);
    assert.strictEqual(u.zelfdeGeur.length, u.trechter.apartGezet.zelfdeGeur);
  }
});

test('richting: hoofdfamilie 1, geurgroep in de accords 0,5, anders 0', () => {
  const k = klein();
  k.parfums[2].familie_hoofd = 'Amber';
  k.parfums[2].accords = ['roos'];
  const r = (id, richting) => E.explain(k, { voorWie: 'dames', richting }).top.concat(E.explain(k, { voorWie: 'dames', richting }).zonderPrijs).find(x => x.id === id).criteria[0].score;
  assert.strictEqual(r('kloon', 'bloemig'), 1);
  assert.strictEqual(r('b', 'bloemig'), 0.5);
  assert.strictEqual(r('b', 'warm'), 1);
  assert.strictEqual(r('kloon', 'houtig'), 0);
});

test('trechterLeden: met de optie leden kloppen de lijsten met de aantallen in de trechter', () => {
  for (const sc of SCENARIOS) {
    const u = E.explain(bronnen(), sc.a, { leden: true });
    const t = u.trechter, l = u.trechterLeden;
    assert.strictEqual(l.voorWie.length, t.voorWie, 'voorWie scenario ' + sc.id);
    assert.strictEqual(l.kandidaten.length, t.kandidaten, 'kandidaten scenario ' + sc.id);
    assert.strictEqual(l.binnenBudget.length, t.binnenBudget, 'binnenBudget scenario ' + sc.id);
    assert.strictEqual(l.teKoop.length, t.teKoop, 'teKoop scenario ' + sc.id);
    assert.strictEqual(l.goed.length, t.goed, 'goed scenario ' + sc.id);
    const inKand = new Set(l.kandidaten);
    assert.ok(l.kandidaten.every((id) => l.voorWie.includes(id)), 'kandidaten valt binnen voorWie');
    assert.ok(l.binnenBudget.every((id) => inKand.has(id)), 'binnenBudget valt binnen kandidaten');
    const inVoorWie = new Set(l.voorWie), inBudget = new Set(l.binnenBudget), teKoop = new Set(l.teKoop);
    assert.ok(l.binnenBudget.every((id) => inVoorWie.has(id)), 'binnenBudget valt binnen voorWie');
    assert.ok(l.teKoop.every((id) => inBudget.has(id)), 'teKoop valt binnen binnenBudget');
    assert.ok(l.goed.every((id) => teKoop.has(id)), 'goed valt binnen teKoop');
    assert.ok(u.top.every((x) => teKoop.has(x.id)), 'top valt binnen teKoop');
    assert.strictEqual(E.explain(bronnen(), sc.a).trechterLeden, undefined, 'zonder optie geen leden');
  }
});

test('trechter telt op: voorWie min wat apart staat is kandidaten, en gelijkeStand staat op de hele groep', () => {
  for (const sc of SCENARIOS) {
    const u = E.explain(bronnen(), sc.a);
    const t = u.trechter;
    const voorWie = sc.a.voorWie || 'alle';
    const refs = u.referenties.filter((r) => voorWie === 'alle' || PARFUMS.find((p) => p.id === r.id).geslacht === voorWie).length;
    assert.strictEqual(t.kandidaten, t.voorWie - refs - t.apartGezet.zelfdeGeur - t.apartGezet.alternatieven, 'kandidaten scenario ' + sc.id);
    assert.ok(t.binnenBudget <= t.kandidaten && t.teKoop <= t.binnenBudget, 'trechter loopt af, scenario ' + sc.id);
    for (const lijst of [u.top, u.zonderPrijs]) {
      lijst.forEach((x, i) => {
        if (x.gelijkMetVorige) assert.ok(x.gelijkeStand && lijst[i - 1].gelijkeStand, 'gelijkeStand op beide, scenario ' + sc.id);
      });
    }
    for (const x of u.top) {
      assert.strictEqual(x.koop.vanaf, Math.min(...x.koop.maten.map((m) => m.prijs)), 'vanaf is de goedkoopste maat');
      assert.ok(x.koop.maten.some((m) => m.ml === x.koop.vanafMl && m.prijs === x.koop.vanaf), 'vanafMl hoort bij vanaf');
    }
  }
});
