// Verdeling van de ruwe gelijkenis (`ruw`) over alle paren parfums van hetzelfde geslacht,
// en hoeveel paren per niveau vallen bij de drempels in engine.js.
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
const metLijktOp = { sterk: 0, verwant: 0, overlap: 0, geen: 0 };
let paren = 0, gekoppeld = 0;
for (const geslacht of ['dames', 'heren']) {
  const lijst = parfums.filter(p => p.geslacht === geslacht);
  for (let i = 0; i < lijst.length; i++) {
    for (let j = i + 1; j < lijst.length; j++) {
      const a = lijst[i], b = lijst[j];
      const ruw = E.ruweGelijkenis(idx.profielen[a.id], idx.profielen[b.id]);
      const niveau = E.niveauVoorRuw(ruw);
      const via = !!((idx.lijktOp[a.id] && idx.lijktOp[a.id][b.id]) || (idx.lijktOp[b.id] && idx.lijktOp[b.id][a.id]));
      ruwWaarden.push(ruw); paren++; niveaus[niveau]++;
      if (via) gekoppeld++;
      metLijktOp[via ? 'sterk' : niveau]++;
    }
  }
}
ruwWaarden.sort((x, y) => x - y);
const pct = (q) => ruwWaarden[Math.min(ruwWaarden.length - 1, Math.ceil(q / 100 * ruwWaarden.length) - 1)];
console.log('paren van hetzelfde geslacht:', paren);
console.log('percentiel 50, 90, 95, 99, max:', [50, 90, 95, 99].map(q => pct(q).toFixed(4)).join(', '), ruwWaarden[ruwWaarden.length - 1].toFixed(4));
console.log('drempels sterk/verwant/overlap:', E.DREMPEL_STERK, E.DREMPEL_VERWANT, E.DREMPEL_OVERLAP);
console.log('paren per niveau op ruw alleen:', JSON.stringify(niveaus));
console.log('paren die via lijkt_op gekoppeld zijn:', gekoppeld);
console.log('paren per niveau na lijkt_op (minstens sterk):', JSON.stringify(metLijktOp));
