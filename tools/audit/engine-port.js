// 1-op-1 port van de matching-logica uit dist/assets/js/wizard.js, voor scenario-tests.
const fs = require('fs');
const DATA = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const PRICE_RANK = { '€': 1, '€€': 2, '€€€': 3, '€€€€': 4 };
const SILLAGE = { subtiel: ['licht', 'intiem'], gemiddeld: ['gemiddeld'], opvallend: ['sterk', 'zeer sterk'], geen_voorkeur: null };
const SEIZOEN = { lente_zomer: ['lente', 'zomer'], herfst_winter: ['herfst', 'winter'] };

function genderPool(s) { return (!s.geslacht || s.geslacht === 'unisex') ? DATA : DATA.filter(p => p.geslacht === s.geslacht); }
function autoPool(s) { return (!s.geslacht || s.geslacht === 'unisex') ? DATA : DATA.filter(p => p.geslacht === s.geslacht || p.geslacht === 'unisex'); }
function findRef(s) {
  const q = (s.ref || '').trim().toLowerCase();
  if (!q) return null;
  return autoPool(s).find(p => p.naam.toLowerCase().includes(q) || (p.merk + ' ' + p.naam).toLowerCase().includes(q)) || null;
}
function seizoenOverlap(s, item) {
  let n = 0;
  (s.seizoen || []).forEach(k => { if (item.seizoen.some(x => SEIZOEN[k].includes(x))) n++; });
  return n;
}
function parts(s, item, ref) {
  const o = { pers: 0, sillage: 0, moment: 0, seizoen: 0, accords: 0, lijkt: 0 };
  (s.pers || []).forEach(t => { if (item.persoonlijkheid.includes(t)) o.pers += 2; });
  const b = SILLAGE[s.sillage];
  if (b && b.includes(item.sillage)) o.sillage = 2;
  (s.moment || []).forEach(m => { if (item.moment.includes(m)) o.moment += 1; });
  o.seizoen = seizoenOverlap(s, item);
  if (ref && ref.id !== item.id) {
    o.accords = item.accords.filter(a => ref.accords.includes(a)).length * 1.2;
    if ((item.lijkt_op || []).some(n => n.toLowerCase().includes(ref.naam.toLowerCase()))) o.lijkt = 4;
  }
  o.total = o.pers + o.sillage + o.moment + o.seizoen + o.accords + o.lijkt;
  return o;
}
function ranked(s) {
  const br = PRICE_RANK[s.budget] || 4;
  const ref = findRef(s);
  const pool = genderPool(s).filter(p => PRICE_RANK[p.prijsklasse] <= br).map(p => ({ p, o: parts(s, p, ref) }));
  pool.sort((a, b) => b.o.total - a.o.total); // stabiel: gelijke score = volgorde van het databestand
  return { pool, ref };
}
function liveCount(s) {
  let pool = genderPool(s);
  if (s.budget) pool = pool.filter(p => PRICE_RANK[p.prijsklasse] <= PRICE_RANK[s.budget]);
  const c = pool.filter(item => {
    if ((s.pers || []).length && !s.pers.some(t => item.persoonlijkheid.includes(t))) return false;
    if (s.sillage && s.sillage !== 'geen_voorkeur' && !SILLAGE[s.sillage].includes(item.sillage)) return false;
    if ((s.moment || []).length && !s.moment.some(m => item.moment.includes(m))) return false;
    if ((s.seizoen || []).length && seizoenOverlap(s, item) === 0) return false;
    return true;
  }).length;
  return { echt: c, getoond: Math.max(c, Math.min(6, pool.length)), pool: pool.length };
}
module.exports = { DATA, ranked, liveCount, findRef, parts };

if (require.main === module) {
  const S = [
    { naam: '1. Zoon -> moeder 60, draagt Coco Mademoiselle, budget ~50', geslacht: 'dames', ref: 'Coco Mademoiselle Eau de Parfum', pers: ['elegant', 'klassiek'], sillage: 'gemiddeld', budget: '€€', moment: ['dagelijks'], seizoen: [] },
    { naam: '2. Vriendin -> vriend 25, sportief, draagt Sauvage, budget 80', geslacht: 'heren', ref: 'Sauvage', pers: ['sportief', 'stoer', 'modern'], sillage: 'opvallend', budget: '€€', moment: ['dagelijks', 'uitgaan'], seizoen: [] },
    { naam: '3. Man -> vrouw, Valentijn, draagt La Vie Est Belle, tot 150', geslacht: 'dames', ref: 'La Vie Est Belle', pers: ['warm', 'elegant'], sillage: 'opvallend', budget: '€€€', moment: ['avond'], seizoen: ['herfst_winter'] },
    { naam: '4. Collega afscheid, ken haar amper, tot 40, veilig', geslacht: 'dames', ref: '', pers: [], sillage: 'subtiel', budget: '€', moment: ['kantoor'], seizoen: [] },
    { naam: '5. Vaderdag, vader 55, klassiek, draagt Terre d\'Hermes, 80-150', geslacht: 'heren', ref: "Terre d'Herm", pers: ['klassiek', 'verfijnd'], sillage: 'gemiddeld', budget: '€€€', moment: ['dagelijks', 'kantoor'], seizoen: [] },
    { naam: '6. Nichtje 16, speels, geen bekende geur, tot 40', geslacht: 'dames', ref: '', pers: ['speels', 'fris'], sillage: 'gemiddeld', budget: '€', moment: ['dagelijks'], seizoen: ['lente_zomer'] },
    { naam: '7. Alleen merk getypt: "Chanel" (vrouw, 80-150)', geslacht: 'dames', ref: 'Chanel', pers: [], sillage: 'gemiddeld', budget: '€€€', moment: [], seizoen: [] },
    { naam: '8. Alles overgeslagen: man, geen limiet', geslacht: 'heren', ref: '', pers: [], sillage: 'geen_voorkeur', budget: '€€€€', moment: [], seizoen: [] },
    { naam: '9. Oma 78, draagt Chanel No 5, tot 80', geslacht: 'dames', ref: 'N°5', pers: ['klassiek', 'elegant', 'verfijnd'], sillage: 'subtiel', budget: '€€', moment: ['dagelijks'], seizoen: [] },
  ];
  for (const s of S) {
    const { pool, ref } = ranked(s);
    const lc = liveCount(s);
    const top = pool[0].o.total;
    const tiedTop = pool.filter(x => x.o.total === top).length;
    const s3 = pool[2].o.total;
    const tied3 = pool.filter(x => x.o.total === s3).length;
    console.log('\n=== ' + s.naam);
    console.log('ref: ' + (ref ? ref.merk + ' ' + ref.naam + ' [' + ref.accords.join(', ') + '] ' + ref.prijsklasse : (s.ref ? 'NIET GEVONDEN: ' + s.ref : '-')) +
      ' | pool ' + lc.pool + ' | teller echt ' + lc.echt + ' getoond ' + lc.getoond + ' | topscore ' + top.toFixed(1) + ' gedeeld door ' + tiedTop + ' | score #3 ' + s3.toFixed(1) + ' gedeeld door ' + tied3);
    pool.slice(0, 6).forEach((x, i) => {
      const o = x.o, p = x.p;
      const pct = top > 0 ? Math.max(45, Math.min(100, Math.round(o.total / top * 100))) : 60;
      console.log((i + 1) + '. ' + p.merk + ' ' + p.naam + ' (' + p.jaar + ', ' + p.concentratie + ', ' + p.prijsklasse + ', ' + p.familie_hoofd + '/' + p.familie_sub + ') ' + pct + '% score ' + o.total.toFixed(1) +
        ' [pers ' + o.pers + ' sil ' + o.sillage + ' mom ' + o.moment + ' sz ' + o.seizoen + ' acc ' + o.accords.toFixed(1) + ' lijkt ' + o.lijkt + '] ' + (p.affiliate_url ? 'KOOPLINK' : 'geen link') +
        ' | accords: ' + p.accords.join(', '));
    });
  }
}
