/* Leest inhoud/bekende-namen.md: twee lijsten ids (## Voor haar, ## Voor hem), één per regel met een streepje ervoor.
   Geeft { ids, ids_dames }: dezelfde vorm als het oude data/top10.json, zodat de engine (bronnen.top10) niets merkt.
   build.py leest hetzelfde bestand met lees_bekende_namen(). Alleen voor Node (tests en tools). */
'use strict';
const fs = require('fs');
const path = require('path');

function leesBekendeNamen(bestand) {
  const pad = bestand || path.join(__dirname, '..', 'inhoud', 'bekende-namen.md');
  const tekst = fs.readFileSync(pad, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const lijsten = { haar: [], hem: [] };
  let huidig = null;
  for (const regel of tekst.split(/\r?\n/)) {
    const kop = regel.match(/^##\s+Voor\s+(haar|hem)\s*$/i);
    if (kop) { huidig = kop[1].toLowerCase(); continue; }
    if (/^##\s/.test(regel)) { huidig = null; continue; }
    const id = regel.match(/^\s*[-*]\s+([a-z0-9-]+)\s*$/);
    if (huidig && id && !lijsten[huidig].includes(id[1])) lijsten[huidig].push(id[1]);
  }
  return { ids: lijsten.hem, ids_dames: lijsten.haar };
}

module.exports = { leesBekendeNamen };
