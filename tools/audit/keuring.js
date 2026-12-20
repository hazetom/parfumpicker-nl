// Keuring van de uitslag: draait 15 vaste zoekopdrachten door explain() en print per zoekopdracht
// wat de bezoeker zou zien (hooguit 12 regels). Bedoeld om met je ogen te lezen.
// Gebruik: node tools/audit/keuring.js [nummer]   (zonder nummer alle 15)
const fs = require('fs');
const path = require('path');
const E = require('../../src/assets/js/engine.js');

const data = (f) => path.join(__dirname, '..', '..', 'data', f);
const json = (f) => JSON.parse(fs.readFileSync(data(f), 'utf8'));
const parfums = fs.readFileSync(data('parfums.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const perId = Object.fromEntries(parfums.map(p => [p.id, p]));
const bronnen = { parfums, aanbod: json('aanbod.json'), accordMap: json('accord-map.json'), kloonmerken: json('kloonmerken.json'), top10: require('../bekende-namen.js').leesBekendeNamen(), wetenTegen: json('weten-tegen.json'), standaardkeuzes: json('standaardkeuzes.json') };

function a(extra) {
  return Object.assign({ voorWie: 'alle', bekendeGeurIds: [], richting: null, karakter: [], sterkte: null, moment: [], seizoen: [], budgetMax: null, cadeau: true }, extra);
}

const ZOEKOPDRACHTEN = [
  { naam: 'Toms geval', a: a({ voorWie: 'heren', bekendeGeurIds: ['dior-homme-intense'], karakter: ['gedurfd', 'klassiek'], sterkte: 'opvallend', moment: ['avond', 'kantoor'], seizoen: ['herfst_winter'], budgetMax: 80 }) },
  { naam: 'Haar, Coco Mademoiselle, tot 60', a: a({ voorWie: 'dames', bekendeGeurIds: ['chanel-coco-mademoiselle-edp'], karakter: ['elegant', 'klassiek'], sterkte: 'gemiddeld', moment: ['dagelijks'], budgetMax: 60 }) },
  { naam: 'Hem, Sauvage, tot 80', a: a({ voorWie: 'heren', bekendeGeurIds: ['dior-sauvage-edt'], karakter: ['sportief', 'stoer', 'modern'], sterkte: 'opvallend', moment: ['dagelijks', 'uitgaan'], budgetMax: 80 }) },
  { naam: 'Haar, La Vie Est Belle, tot 100', a: a({ voorWie: 'dames', bekendeGeurIds: ['lancome-la-vie-est-belle'], karakter: ['warm', 'elegant'], sterkte: 'opvallend', moment: ['avond'], seizoen: ['herfst_winter'], budgetMax: 100 }) },
  { naam: 'Hem, Terre d\'Hermes, maakt niet uit', a: a({ voorWie: 'heren', bekendeGeurIds: ['hermes-terre-dhermes'], karakter: ['klassiek', 'verfijnd'], sterkte: 'gemiddeld', moment: ['dagelijks', 'kantoor'] }) },
  { naam: 'Haar, geen bekende geur, subtiel kantoor, tot 60', a: a({ voorWie: 'dames', sterkte: 'subtiel', moment: ['kantoor'], budgetMax: 60 }) },
  { naam: 'Haar, speels en fris, zomer, tot 60', a: a({ voorWie: 'dames', karakter: ['speels', 'fris'], sterkte: 'gemiddeld', moment: ['dagelijks'], seizoen: ['lente_zomer'], budgetMax: 60 }) },
  { naam: 'Zelf, Bleu de Chanel, fris, tot 100', a: a({ voorWie: 'heren', cadeau: false, bekendeGeurIds: ['chanel-bleu-edt'], richting: 'fris', sterkte: 'gemiddeld', moment: ['dagelijks', 'kantoor'], budgetMax: 100 }) },
  { naam: 'Zelf, No 5, subtiel, tot 80', a: a({ voorWie: 'dames', cadeau: false, bekendeGeurIds: ['chanel-no5-edp'], karakter: ['klassiek', 'elegant', 'verfijnd'], sterkte: 'subtiel', moment: ['dagelijks'], budgetMax: 80 }) },
  { naam: 'Zelf, geen bekende geur, houtig en stoer, winter, tot 80', a: a({ voorWie: 'heren', cadeau: false, richting: 'houtig', karakter: ['stoer'], seizoen: ['herfst_winter'], budgetMax: 80 }) },
  { naam: 'Diegene, geen bekende geur, bloemig, tot 100', a: a({ voorWie: 'alle', richting: 'bloemig', sterkte: 'gemiddeld', budgetMax: 100 }) },
  { naam: 'Diegene, Sauvage en Bleu, tot 100', a: a({ voorWie: 'alle', bekendeGeurIds: ['dior-sauvage-edt', 'chanel-bleu-edt'], sterkte: 'opvallend', budgetMax: 100 }) },
  { naam: 'Alleen hem, niets anders', a: a({ voorWie: 'heren' }) },
  { naam: 'Alleen haar, tot 60', a: a({ voorWie: 'dames', budgetMax: 60 }) },
  { naam: 'Weinig: alleen sterkte, haar', a: a({ voorWie: 'dames', sterkte: 'gemiddeld' }) }
];

const naam = (id) => { const p = perId[id]; return p.merk + ' ' + p.naam + (p.concentratie ? ' ' + p.concentratie : ''); };
const euro = (x) => '€' + x.toFixed(2).replace('.', ',');
const kort = (id, koop) => naam(id) + ' (' + euro(koop.vanaf) + ')';

function antwoordRegel(x) {
  const d = [x.voorWie, x.cadeau ? 'cadeau' : 'voor jezelf'];
  if (x.bekendeGeurIds.length) d.push('kent ' + x.bekendeGeurIds.map(id => perId[id].naam).join(' en '));
  if (x.richting) d.push(x.richting);
  if (x.karakter.length) d.push(x.karakter.join(' en '));
  if (x.sterkte) d.push(x.sterkte);
  if (x.moment.length) d.push(x.moment.join(' en '));
  if (x.seizoen.length) d.push(x.seizoen.join(' en '));
  d.push(x.budgetMax == null ? 'budget maakt niet uit' : 'tot ' + euro(x.budgetMax));
  return d.join(', ');
}

function toon(nummer, z) {
  const u = E.explain(bronnen, z.a);
  const regels = [];
  regels.push('[' + nummer + '] ' + z.naam);
  regels.push('  Antwoorden: ' + antwoordRegel(z.a));
  if (u.maximum === 0) {
    regels.push('  Niets ingevuld, de wizard toont bekende geuren:');
    regels.push('  ' + u.bekend.map(b => kort(b.id, b.koop)).join('; '));
  } else if (!u.top.length) {
    regels.push('  Geen uitslag: niets te koop binnen dit budget.');
  } else {
    const e = u.top[0], p = perId[e.id];
    regels.push('  Eerste keuze: ' + kort(e.id, e.koop) + ', ' + p.familie_hoofd + ', sterkte ' + p.sillage);
    regels.push('  Redenen: ' + (e.redenen.length ? e.redenen.join(' ') : '(geen)'));
    regels.push('  Goed om te weten: ' + (e.goedOmTeWeten || '-'));
    u.keuzes.anderen.forEach(o => {
      const t = u.top.find(x => x.id === o.id);
      regels.push('  Anders: ' + o.label + ': ' + kort(o.id, t.koop) + ', ' + perId[o.id].familie_hoofd);
    });
    if (!u.keuzes.anderen.length) regels.push('  Anders: (geen)');
  }
  regels.push('  Tip boven budget: ' + (u.tipBovenBudget ? u.tipBovenBudget.tekst + ' (' + euro(u.tipBovenBudget.koop.vanaf) + ')' : '-'));
  if (regels.length > 12) throw new Error('keuring: ' + z.naam + ' heeft ' + regels.length + ' regels');
  console.log(regels.join('\n') + '\n');
}

const gekozen = process.argv[2] ? [Number(process.argv[2])] : ZOEKOPDRACHTEN.map((_, i) => i + 1);
gekozen.forEach(n => toon(n, ZOEKOPDRACHTEN[n - 1]));
