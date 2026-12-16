// Schrijft data/uitleg.json: de getallen voor het uitlegblok op de homepage en "Hoe het werkt".
// Alles komt uit de engine en de gegevens, niets is met de hand ingevuld. tests/uitleg.test.js
// controleert dat het bestand nog klopt. Gebruik: node tools/maak-uitleg.js
const fs = require('fs');
const path = require('path');
const E = require('../src/assets/js/engine.js');
const root = path.join(__dirname, '..');
const VOORBEELD = { bekend: 'lancome-la-vie-est-belle', gevonden: 'ysl-cinema' };
const DELEN = [
  { sleutel: 'accords', gewicht: 35 },
  { sleutel: 'noten', gewicht: 35 },
  { sleutel: 'groepen', gewicht: 20 },
];

function maak() {
  const accordMap = JSON.parse(fs.readFileSync(path.join(root, 'data', 'accord-map.json'), 'utf8'));
  const parfums = fs.readFileSync(path.join(root, 'data', 'parfums.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  const p = id => parfums.find(x => x.id === id);
  const profiel = id => E.maakProfiel(p(id), accordMap);
  const noten = new Set(); let kenmerken = 0;
  for (const x of parfums) {
    const q = E.maakProfiel(x, accordMap);
    q.noten.forEach(n => noten.add(n));
    kenmerken += new Set([...q.noten, ...q.accords]).size;
  }
  const a = profiel(VOORBEELD.bekend), b = profiel(VOORBEELD.gevonden);
  const delen = DELEN.map(d => {
    const gedeeld = a[d.sleutel].filter(x => b[d.sleutel].includes(x));
    const samen = new Set([...a[d.sleutel], ...b[d.sleutel]]).size;
    const naam = x => d.sleutel === 'groepen' ? accordMap.groepen[x] : x;
    return { ...d, gedeeld: gedeeld.map(naam), samen };
  });
  const zelfdeFamilie = a.familie === b.familie;
  // Controle: de losse delen moeten samen precies de uitkomst van de engine geven.
  const ruw = E.ruweGelijkenis(a, b);
  const som = delen.reduce((s, d) => s + d.gewicht / 100 * (d.samen ? d.gedeeld.length / d.samen : 0), 0) + (zelfdeFamilie ? 0.10 : 0);
  if (Math.abs(som - ruw) > 1e-9) throw new Error('De uitleg klopt niet met de engine: ' + som + ' en ' + ruw);
  // Hoe zeldzaam is volle overlap? Het aantal paren boven de bovengrens, op alle paren in de lijst.
  const alle = parfums.map(x => E.maakProfiel(x, accordMap));
  let paren = 0, vol = 0;
  for (let i = 0; i < alle.length; i++) for (let j = i + 1; j < alle.length; j++) {
    paren++; if (E.ruweGelijkenis(alle[i], alle[j]) >= E.RUW_BOVEN) vol++;
  }
  const score = E.gelijkenisScore(ruw);
  return {
    aantallen: { parfums: parfums.length, merken: new Set(parfums.map(x => x.merk)).size, noten: noten.size, groepen: Object.keys(accordMap.groepen).length, kenmerken },
    gewicht: E.GEWICHT,
    grenzen: { onder: Math.round(E.RUW_ONDER * 100), boven: Math.round(E.RUW_BOVEN * 100), zeldzaam: Math.floor(paren / vol / 50) * 50 },
    voorbeeld: {
      bekend: { id: VOORBEELD.bekend, naam: p(VOORBEELD.bekend).naam, merk: p(VOORBEELD.bekend).merk, familie: a.familie },
      gevonden: { id: VOORBEELD.gevonden, naam: p(VOORBEELD.gevonden).naam, merk: p(VOORBEELD.gevonden).merk, familie: b.familie },
      delen, zelfdeFamilie,
      overlap: Math.round(ruw * 100),
      punten: Math.floor(score * E.GEWICHT.gelijkenis * 10 + 1e-6) / 10,
    },
  };
}
module.exports = { maak };
if (require.main === module) {
  fs.writeFileSync(path.join(root, 'data', 'uitleg.json'), JSON.stringify(maak(), null, 1) + '\n');
  console.log('data/uitleg.json geschreven');
}
