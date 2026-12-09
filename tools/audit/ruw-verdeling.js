// Verdeling van de ruwe gelijkenis (`ruw`) over alle paren parfums van hetzelfde geslacht,
// en hoeveel paren per niveau vallen bij de drempels in engine.js (score = glijdend uit ruw).
// Gebruik: node tools/audit/ruw-verdeling.js
const fs = require('fs');
const path = require('path');
const E = require('../../src/assets/js/engine.js');
const data = (f) => path.join(__dirname, '..', '..', 'data', f);
const json = (f) => JSON.parse(fs.readFileSync(data(f), 'utf8'));
const parfums = fs.readFileSync(data('parfums.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const idx = E.maakIndex({ parfums, aanbod: json('aanbod.json'), accordMap: json('accord-map.json'), kloonmerken: json('kloonmerken.json') });

const ruwWaarden = [];
const niveaus = { sterk: 0, verwant: 0, overlap: 0, geen: 0 };
let paren = 0;
for (const geslacht of ['dames', 'heren']) {
  const lijst = parfums.filter(p => p.geslacht === geslacht);
  for (let i = 0; i < lijst.length; i++) {
    for (let j = i + 1; j < lijst.length; j++) {
      const ruw = E.ruweGelijkenis(idx.profielen[lijst[i].id], idx.profielen[lijst[j].id]);
      ruwWaarden.push(ruw); paren++;
      niveaus[E.niveauVoorScore(E.gelijkenisScore(ruw))]++;
    }
  }
}
ruwWaarden.sort((x, y) => x - y);
const pct = (q) => ruwWaarden[Math.min(ruwWaarden.length - 1, Math.ceil(q / 100 * ruwWaarden.length) - 1)];
console.log('paren van hetzelfde geslacht:', paren);
console.log('percentiel 50, 90, 95, 99, max:', [50, 90, 95, 99].map(q => pct(q).toFixed(4)).join(', '), ruwWaarden[ruwWaarden.length - 1].toFixed(4));
console.log('ruw onder/boven:', E.RUW_ONDER, E.RUW_BOVEN, '; score-niveaus vanaf', E.NIVEAU_STERK, E.NIVEAU_VERWANT, E.NIVEAU_OVERLAP);
console.log('paren per niveau:', JSON.stringify(niveaus));
