// Gevoeligheidsanalyse: hoeveel verandert de top 3 als je één antwoord weglaat?
const fs = require('fs');
const path = require('path');
const Engine = require('../../src/assets/js/engine.js');
const DATA = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', '..', 'data', 'parfums.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
// Vertaalt het korte profielformaat van dit script (pers, ref) naar de antwoorden van de echte engine.
const toA = s => ({ geslacht: s.geslacht, bekendeGeur: s.ref, persoonlijkheid: s.pers, sillage: s.sillage, moment: s.moment, seizoen: s.seizoen, budget: s.budget });
const E = {
  ranked(s) {
    const a = toA(s);
    const ref = Engine.findRef(DATA, a);
    const refZonderAccords = ref ? { id: ref.id, naam: ref.naam, accords: [] } : null;
    const pool = Engine.rankedList(DATA, a).map(p => ({
      p,
      o: {
        total: Engine.scoreItem(a, p, ref),
        seizoen: Engine.seizoenOverlapCount(a, p),
        // lijkt_op-bonus = verschil dat overblijft als de accords van de referentie wegvallen
        lijkt: refZonderAccords ? Engine.scoreItem(a, p, refZonderAccords) - Engine.scoreItem(a, p, null) : 0
      }
    }));
    return { pool, ref };
  }
};
function rng(seed) { let s = seed; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; }
const R = rng(42);
const pick = (arr) => arr[Math.floor(R() * arr.length)];
const sample = (arr, n) => { const a = arr.slice(); const o = []; while (o.length < n && a.length) o.push(a.splice(Math.floor(R() * a.length), 1)[0]); return o; };
const PERS = ["gedurfd", "zelfverzekerd", "stoer", "warm", "fris", "klassiek", "modern", "elegant", "verfijnd", "mysterieus", "sportief", "speels"];
const AANBOD = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'aanbod.json'), 'utf8')).parfums;
DATA.forEach(p => { if (AANBOD[p.id]) p.affiliate_url = AANBOD[p.id].maten[0].url; }); // kooplink komt sinds fase 3b uit aanbod.json
const known = DATA.filter(p => p.affiliate_url); // bekende, verkrijgbare geuren als referentie

function profile(withRef) {
  const g = pick(['heren', 'dames']);
  const refP = pick(known.filter(p => p.geslacht === g));
  return {
    geslacht: g, ref: withRef ? refP.naam : '',
    pers: sample(PERS, 1 + Math.floor(R() * 3)),
    sillage: pick(['subtiel', 'gemiddeld', 'gemiddeld', 'opvallend']),
    budget: pick(['€', '€€', '€€', '€€€', '€€€€']),
    moment: sample(['dagelijks', 'kantoor', 'avond', 'uitgaan'], 1 + Math.floor(R() * 2)),
    seizoen: R() < 0.5 ? [pick(['lente_zomer', 'herfst_winter'])] : []
  };
}
const top = (s, n) => E.ranked(s).pool.slice(0, n).map(x => x.p.id);
const overlap = (a, b) => a.filter(x => b.includes(x)).length / a.length;

for (const withRef of [true, false]) {
  const N = 400;
  const drop = { ref: [], pers: [], sillage: [], budget: [], moment: [], seizoen: [] };
  let tiesTop = 0, tie3 = 0, link3 = 0, sameTop1Pct = 0, clones = 0, inCounter = 0;
  for (let i = 0; i < N; i++) {
    const s = profile(withRef);
    const { pool } = E.ranked(s);
    const t3 = pool.slice(0, 3);
    if (pool[0].o.total === pool[1].o.total) tiesTop++;
    if (pool[2].o.total === pool[3].o.total) tie3++; // plek 3 gelijk met plek 4 -> bestandsvolgorde beslist
    link3 += t3.filter(x => x.p.affiliate_url).length;
    clones += t3.filter(x => x.o.lijkt > 0).length;
    // zit de top 3 in de verzameling die de teller telt?
    const br = { '€': 1, '€€': 2, '€€€': 3, '€€€€': 4 };
    const SIL = { subtiel: ['licht', 'intiem'], gemiddeld: ['gemiddeld'], opvallend: ['sterk', 'zeer sterk'] };
    inCounter += t3.filter(x => {
      const it = x.p;
      if (s.pers.length && !s.pers.some(t => it.persoonlijkheid.includes(t))) return false;
      if (!SIL[s.sillage].includes(it.sillage)) return false;
      if (s.moment.length && !s.moment.some(m => it.moment.includes(m))) return false;
      if (s.seizoen.length && x.o.seizoen === 0) return false;
      return true;
    }).length;
    const base = top(s, 3);
    const variants = {
      ref: { ...s, ref: '' }, pers: { ...s, pers: [] }, sillage: { ...s, sillage: 'geen_voorkeur' },
      budget: { ...s, budget: '€€€€' }, moment: { ...s, moment: [] }, seizoen: { ...s, seizoen: [] }
    };
    for (const k in variants) {
      if (k === 'ref' && !withRef) continue;
      if (k === 'seizoen' && !s.seizoen.length) continue;
      if (k === 'budget' && s.budget === '€€€€') continue;
      drop[k].push(1 - overlap(base, top(variants[k], 3)));
    }
  }
  console.log('\n== ' + (withRef ? 'MET bekende geur' : 'ZONDER bekende geur') + ' (' + N + ' willekeurige profielen)');
  for (const k in drop) if (drop[k].length) console.log('  weglaten van ' + k.padEnd(8) + ' verandert gemiddeld ' + (100 * drop[k].reduce((a, b) => a + b, 0) / drop[k].length).toFixed(0) + '% van de top 3');
  console.log('  #1 en #2 exact gelijke score: ' + (100 * tiesTop / N).toFixed(0) + '% | plek 3 gelijk met plek 4: ' + (100 * tie3 / N).toFixed(0) + '%');
  console.log('  top-3-plekken met kooplink: ' + (100 * link3 / (3 * N)).toFixed(0) + '% | met lijkt_op-bonus: ' + (100 * clones / (3 * N)).toFixed(0) + '% | top-3-plekken die binnen de tellerverzameling vallen: ' + (100 * inCounter / (3 * N)).toFixed(0) + '%');
}

// Losse checks
const norm = s => s.toLowerCase();
const ac = q => DATA.filter(p => norm(p.naam).includes(q) || norm(p.merk + ' ' + p.naam).includes(q)).length;
console.log('\nautocomplete zonder accenten: hermes=' + ac('hermes') + ' hermès=' + ac('hermès') + ' | tresor=' + ac('tresor') + ' trésor=' + ac('trésor') + ' | lancome=' + ac('lancome') + ' lancôme=' + ac('lancôme') + ' | n°5=' + ac('n°5') + ' no 5=' + ac('no 5') + ' | baccarat=' + ac('baccarat') + ' | black opium=' + ac('black opium'));
const rankOf = (s, q) => { const { pool } = E.ranked(s); const i = pool.findIndex(x => norm(x.p.merk + ' ' + x.p.naam).includes(q)); return i < 0 ? 'niet in pool' : ('#' + (i + 1) + ' score ' + pool[i].o.total.toFixed(1) + ' ' + pool[i].p.prijsklasse); };
const s1 = { geslacht: 'dames', ref: 'Coco Mademoiselle Eau de Parfum', pers: ['elegant', 'klassiek'], sillage: 'gemiddeld', budget: '€€', moment: ['dagelijks'], seizoen: [] };
console.log('S1 (Coco Mademoiselle): ' + ['armani sì', 'miss dior', 'narciso', 'chance', 'libre', 'chloé'].map(q => q + ' ' + rankOf(s1, q)).join(' | '));
const s2 = { geslacht: 'heren', ref: 'Sauvage', pers: ['sportief', 'stoer', 'modern'], sillage: 'opvallend', budget: '€€', moment: ['dagelijks', 'uitgaan'], seizoen: [] };
console.log('S2 (Sauvage): ' + ['bleu de chanel', 'luna rossa carbon', 'dylan blue', 'saint laurent y', 'invictus'].map(q => q + ' ' + rankOf(s2, q)).join(' | '));
// lijkt_op: hoe vaak wijst het naar iets dat niet in de database staat / eenrichtingsverkeer
let refs = 0, found = 0;
DATA.forEach(p => (p.lijkt_op || []).forEach(n => { refs++; if (DATA.some(q => norm(q.merk + ' ' + q.naam).includes(norm(n)) || norm(n).includes(norm(q.naam)))) found++; }));
console.log('lijkt_op-verwijzingen: ' + refs + ', waarvan herleidbaar naar een parfum in de database: ' + found);
// synoniemen in accords
const syn = [['houtig', 'houtachtig', 'hout'], ['muskus', 'musk'], ['patchouli', 'patchoeli'], ['kruidig', 'kruiden', 'specerijen'], ['sinaasappelbloesem', 'oranjebloesem']];
syn.forEach(g => console.log('accord-synoniemen: ' + g.map(a => a + '=' + DATA.filter(p => p.accords.includes(a)).length).join(', ')));
console.log('prijsklasse zonder kooplink per klasse: ' + ['€', '€€', '€€€', '€€€€'].map(k => k + ' ' + DATA.filter(p => p.prijsklasse === k && p.affiliate_url).length + '/' + DATA.filter(p => p.prijsklasse === k).length).join(' | '));
