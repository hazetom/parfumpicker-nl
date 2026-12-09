// Tests voor engine v2: de invarianten 1 tot en met 5 uit docs/engine-contract.md.
// Invariant 6 (scenario-verwachtingen) volgt als de dirigent die aanlevert.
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
});

test('groepen: te koop in top, de rest zonder prijs, een kloon bij een cadeau als tip', () => {
  const k = klein();
  const cadeau = E.explain(k, { voorWie: 'dames', bekendeGeurIds: ['a-edp'], cadeau: true });
  assert.deepStrictEqual(cadeau.top.map(x => x.id), ['b']);
  assert.deepStrictEqual(cadeau.zonderPrijs.map(x => x.id), ['c']);
  assert.deepStrictEqual(cadeau.tips.map(x => [x.id, x.alternatiefVoor]), [['kloon', 'a-edp']]);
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
  assert.deepStrictEqual(u.trechter, { totaal: 6, voorWie: 5, binnenBudget: 5, teKoop: 2, volledig: 0, goed: 0 });
});

test('percentage is punten gedeeld door het maximum van de beantwoorde criteria', () => {
  const u = E.explain(klein(), { voorWie: 'dames', karakter: ['elegant', 'stoer'], sterkte: 'opvallend' });
  const b = u.top.find(x => x.id === 'b');
  // karakter 1 van 2: 1,5 punt; sterkte gemiddeld bij gekozen opvallend: 0,5 maal 2 = 1 punt; maximum 5
  assert.strictEqual(b.punten, 2.5);
  assert.strictEqual(b.percentage, 50);
  assert.strictEqual(u.maximum, 5);
});

test('gelijkenis: via lijkt_op minstens sterk, en de uitleg noemt wat gedeeld is', () => {
  const k = klein();
  k.parfums[2].accords = ['roos']; // b lijkt inhoudelijk al op a
  const u = E.explain(k, { voorWie: 'dames', bekendeGeurIds: ['a-edp'], cadeau: false });
  const kloon = u.top.find(x => x.id === 'kloon').criteria[0];
  assert.strictEqual(kloon.niveau, 'sterk');
  assert.strictEqual(kloon.score, 1);
  assert.strictEqual(kloon.met, 'a-edp');
  assert.ok(/^Lijkt sterk op Alfa/.test(kloon.tekst) && kloon.tekst.indexOf(String.fromCharCode(8212)) === -1);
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
