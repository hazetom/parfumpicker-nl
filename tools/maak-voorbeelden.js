// Schrijft per scenario van engine v2 een voorbeeldbestand voor de Vormgever:
// prototypes/voorbeeld/scenario-<n>.json met de volledige uitvoer van explain()
// en per genoemd parfum de gegevens die de interface erbij nodig heeft.
// Gebruik: node tools/maak-voorbeelden.js
const fs = require('fs');
const path = require('path');
const E = require('../src/assets/js/engine.js');
const SCENARIOS = require('../tests/fixtures/scenarios-v2.js');

const root = path.join(__dirname, '..');
const json = (f) => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));
const parfums = fs.readFileSync(path.join(root, 'data', 'parfums.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const aanbod = json('aanbod.json');
const bronnen = { parfums, aanbod, accordMap: json('accord-map.json'), kloonmerken: json('kloonmerken.json'), top10: require('./bekende-namen.js').leesBekendeNamen(), wetenTegen: json('weten-tegen.json'), standaardkeuzes: json('standaardkeuzes.json') };
const perId = Object.fromEntries(parfums.map(p => [p.id, p]));

const uitmap = path.join(root, 'prototypes', 'voorbeeld');
fs.mkdirSync(uitmap, { recursive: true });
for (const sc of SCENARIOS) {
  const uitvoer = E.explain(bronnen, sc.a, { leden: true });
  const ids = new Set(uitvoer.referenties.map(r => r.id));
  for (const lijst of [uitvoer.top, uitvoer.zonderPrijs, uitvoer.tips, uitvoer.zelfdeGeur, uitvoer.bekend]) for (const x of lijst) ids.add(x.id);
  if (uitvoer.tipBovenBudget) ids.add(uitvoer.tipBovenBudget.id);
  const parfumsInfo = {};
  for (const id of ids) {
    const p = perId[id];
    parfumsInfo[id] = {
      naam: p.naam, merk: p.merk, concentratie: p.concentratie, beschrijving: p.beschrijving,
      familie_hoofd: p.familie_hoofd, foto: (aanbod.parfums[id] && aanbod.parfums[id].foto) || null
    };
  }
  const bestand = path.join(uitmap, 'scenario-' + sc.id + '.json');
  // families: voor elk parfum de hoofdfamilie, zodat een beeld met 752 punten elk punt echt kan kleuren
  const families = Object.fromEntries(parfums.map(p => [p.id, p.familie_hoofd]));
  fs.writeFileSync(bestand, JSON.stringify({ scenario: { id: sc.id, naam: sc.naam, antwoorden: sc.a }, uitvoer, parfums: parfumsInfo, families }, null, 1) + '\n');
}
console.log(SCENARIOS.length + ' bestanden geschreven in ' + uitmap);
