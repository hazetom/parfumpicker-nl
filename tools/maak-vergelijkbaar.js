// Schrijft data/vergelijkbaar.json: per parfum de 4 meest gelijkende parfums die nu te koop zijn (voor "Vergelijkbare geuren" op de
// parfumpagina's). Met de engine: dezelfde gelijkenis als in de uitslag. Zelfde geslacht of unisex, en niet dezelfde geur in een
// andere concentratie. Draai opnieuw na een nieuwe feed of een wijziging in parfums of engine. Gebruik: node tools/maak-vergelijkbaar.js
const fs = require('fs');
const path = require('path');
const E = require('../src/assets/js/engine.js');
const root = path.join(__dirname, '..');
const AANTAL = 4;

function maak() {
  const accordMap = JSON.parse(fs.readFileSync(path.join(root, 'data', 'accord-map.json'), 'utf8'));
  const aanbod = JSON.parse(fs.readFileSync(path.join(root, 'data', 'aanbod.json'), 'utf8'));
  const parfums = fs.readFileSync(path.join(root, 'data', 'parfums.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  const index = E.maakIndex({ parfums, aanbod, accordMap, kloonmerken: { merken: [] } });
  const koop = parfums.filter(p => index.teKoop[p.id]);
  const uit = {};
  for (const p of parfums) {
    const basis = E.basisNaam(p.naam);
    const kandidaten = [];
    for (const q of koop) {
      if (q.id === p.id) continue;
      if (p.geslacht !== 'unisex' && q.geslacht !== 'unisex' && q.geslacht !== p.geslacht) continue;
      if (q.merk === p.merk && E.basisNaam(q.naam) === basis) continue;
      kandidaten.push({ id: q.id, ruw: E.ruweGelijkenis(index.profielen[p.id], index.profielen[q.id]) });
    }
    kandidaten.sort((a, b) => b.ruw - a.ruw || (a.id < b.id ? -1 : 1));
    uit[p.id] = kandidaten.slice(0, AANTAL).map(k => k.id);
  }
  return uit;
}

const uit = maak();
fs.writeFileSync(path.join(root, 'data', 'vergelijkbaar.json'), JSON.stringify(uit, null, 0).replace(/],"/g, '],\n"') + '\n');
console.log('data/vergelijkbaar.json geschreven voor ' + Object.keys(uit).length + ' parfums');
