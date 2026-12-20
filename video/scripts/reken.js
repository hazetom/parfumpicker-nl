// Laat de echte engine rekenen met de zes voorbeeldantwoorden uit de video.
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const E = require(path.join(ROOT, 'src/assets/js/engine.js'));
const D = f => path.join(ROOT, 'data', f);
const J = f => JSON.parse(fs.readFileSync(D(f), 'utf8'));
const PARFUMS = fs.readFileSync(D('parfums.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const BRONNEN = { parfums: PARFUMS, aanbod: J('aanbod.json'), accordMap: J('accord-map.json'), kloonmerken: J('kloonmerken.json'), top10: J('top10.json') };
const A = { voorWie: 'dames', bekendeGeurIds: ['lancome-la-vie-est-belle'], richting: null, karakter: ['elegant', 'speels'],
  sterkte: 'subtiel', moment: ['dagelijks'], seizoen: [], budgetMax: 80, cadeau: true };
const u = E.explain(BRONNEN, A);
const byId = Object.fromEntries(PARFUMS.map(p => [p.id, p]));
console.log('trechter', JSON.stringify(u.trechter), 'maximum', u.maximum);
u.top.slice(0, 5).forEach((t, i) => {
  const p = byId[t.id];
  console.log(`#${i + 1}`, t.id, '|', p.merk, '|', p.naam, '|', t.puntenTonen, '/', u.maximum, t.percentage + '%', '| vanaf', t.koop && t.koop.vanaf, '| fam', p.familie || p.hoofdfamilie || p.family);
  t.criteria.forEach(c => console.log('    ', c.sleutel, c.score, c.punten, '-', c.tekst));
});
fs.writeFileSync('/home/claude/video-work/engine-uitkomst.json', JSON.stringify(u, null, 1));

// Per antwoord, zoals de wizard het flesje kleurt: familie-telling over de top (of de pool te koop zolang er niets te wegen valt).
const famVan = new Map(PARFUMS.map(p => [p.id, p.familie_hoofd]));
const leeg = { voorWie: 'alle', bekendeGeurIds: [], richting: null, karakter: [], sterkte: null, moment: [], seizoen: [], budgetMax: null, cadeau: true };
const stappen = [
  { voorWie: 'dames' }, { bekendeGeurIds: ['lancome-la-vie-est-belle'] }, { karakter: ['elegant', 'speels'] },
  { sterkte: 'subtiel' }, { moment: ['dagelijks'] }, { budgetMax: 80 }];
let a = { ...leeg }; const uit = [];
for (const s of stappen) {
  a = { ...a, ...s };
  const r = E.explain(BRONNEN, a, { leden: true });
  const gewogen = a.bekendeGeurIds.length || a.richting || a.karakter.length || a.sterkte || a.moment.length || a.seizoen.length;
  const ids = gewogen || !r.trechterLeden ? r.top.map(t => t.id) : r.trechterLeden.teKoop;
  const fam = { fris: 0, bloemig: 0, warm: 0, hout: 0 };
  const M = { Fris: 'fris', Bloemig: 'bloemig', Amber: 'warm', Houtachtig: 'hout' };
  ids.forEach(id => { const f = M[famVan.get(id)]; if (f) fam[f]++; });
  uit.push({ teKoop: r.trechter.teKoop, fam });
  console.log('stap', uit.length, 'teKoop', r.trechter.teKoop, JSON.stringify(fam));
}
console.log('winnaar familie', famVan.get(u.top[0].id));
fs.writeFileSync('/home/claude/video-work/engine-stappen.json', JSON.stringify({ stappen: uit, trechter: u.trechter, winnaar: u.top[0], winnaarFamilie: famVan.get(u.top[0].id) }, null, 1));
