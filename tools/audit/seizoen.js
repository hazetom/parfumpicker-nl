/* Seizoen, "Goed om te weten" en spreiding: draait de echte engine over een vaste steekproef van antwoorden en meet
   - hoe vaak de eerste keuze buiten het gekozen seizoen valt (en de andere keuzes),
   - hoe vaak de eerste keuze een "Goed om te weten" heeft dat tegen een antwoord ingaat (uit de engine of uit het geurverhaal),
   - hoeveel verschillende parfums als eerste keuze voorkomen,
   - of de bekende geur, het budget en voor wie hun gewicht houden,
   - hoe vaak een unisexgeur in de eerste drie staat (eerste keuze plus de eerste twee andere keuzes).

   Gebruik:
     node tools/audit/seizoen.js                               (engine uit src/assets/js/engine.js)
     node tools/audit/seizoen.js --engine pad/naar/engine.js   (bijvoorbeeld een oude versie uit git, voor een voor-en-na)
     node tools/audit/seizoen.js --n 4000 --seed 2026 --bewaar uit.json --vorige oud.json
   --bewaar schrijft per zoekopdracht de eerste keuze weg; --vorige vergelijkt daarmee (hoe vaak een andere eerste keuze).
   --data pad gebruikt de data uit een andere map (standaard de repo van dit script).

   Definities (zie docs/nacht/seizoen-meting.md):
   - Alleen zoekopdrachten met precies één seizoensgroep (lente en zomer, of herfst en winter) tellen mee voor het seizoen.
   - "Buiten het seizoen": het veld seizoen van het parfum heeft geen enkel seizoen uit de gekozen groep (de engine geeft dan 0).
   - "Leunt naar het andere seizoen" (strenger): het parfum noemt meer seizoenen uit de andere groep dan uit de gekozen groep,
     bijvoorbeeld herfst, lente en winter bij een vraag om lente en zomer.
   - "Goed om te weten tegen een antwoord": de uitslag toont de zin van de engine, en anders die uit het geurverhaal. Die van de
     engine gaat tegen een antwoord in als hij over sterkte of seizoen gaat (de engine schrijft hem alleen als die afwijken).
     Die uit het verhaal gaat tegen een antwoord in volgens data/weten-tegen.json (met de hand gelezen). */
'use strict';
const fs = require('fs');
const path = require('path');

const arg = (naam, standaard) => { const i = process.argv.indexOf('--' + naam); return i > -1 ? process.argv[i + 1] : standaard; };
const ROOT = path.resolve(arg('data', path.join(__dirname, '..', '..')));
const ENGINE = path.resolve(arg('engine', path.join(__dirname, '..', '..', 'src', 'assets', 'js', 'engine.js')));
const N = Number(arg('n', 4000));
const SEED = Number(arg('seed', 2026));
const E = require(ENGINE);

const D = (f) => path.join(ROOT, 'data', f);
const lees = (f) => JSON.parse(fs.readFileSync(D(f), 'utf8'));
const bestaat = (f) => fs.existsSync(D(f));
const PARFUMS = fs.readFileSync(D('parfums.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const PER_ID = Object.fromEntries(PARFUMS.map((p) => [p.id, p]));
const AANBOD = lees('aanbod.json');
const BRONNEN = { parfums: PARFUMS, aanbod: AANBOD, accordMap: lees('accord-map.json'), kloonmerken: lees('kloonmerken.json'), top10: require('../bekende-namen.js').leesBekendeNamen() };
if (bestaat('weten-tegen.json')) BRONNEN.wetenTegen = lees('weten-tegen.json');
if (bestaat('standaardkeuzes.json')) BRONNEN.standaardkeuzes = lees('standaardkeuzes.json');
const VERHAAL_G = {};
fs.readFileSync(D('verhalen.jsonl'), 'utf8').split('\n').filter(Boolean).forEach((l) => { const v = JSON.parse(l); if (v.goed_om_te_weten) VERHAAL_G[v.id] = v.goed_om_te_weten; });
// De tags lezen we altijd uit het bestand van de huidige repo, zodat een oude engine met dezelfde maat gemeten wordt.
const TAGS_PAD = path.join(__dirname, '..', '..', 'data', 'weten-tegen.json');
const TAGS = fs.existsSync(TAGS_PAD) ? JSON.parse(fs.readFileSync(TAGS_PAD, 'utf8')).parfums : {};
const teKoop = (id) => !!AANBOD.parfums[id] && AANBOD.parfums[id].maten.some((m) => m.voorraad > 0 && m.prijs > 0);

// ---------- de steekproef: vaste seed, verdeling zoals in de keuzehulp ----------
function rng(seed) { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
const KARAKTERS = ['zelfverzekerd', 'elegant', 'fris', 'warm', 'modern', 'gedurfd', 'verfijnd', 'speels', 'klassiek', 'mysterieus', 'sportief', 'stoer'];
function steekproef(n, seed) {
  const R = rng(seed), kies = (l) => l[Math.floor(R() * l.length)];
  const deel = (l, min, max) => { const c = l.slice(), uit = []; const k = min + Math.floor(R() * (max - min + 1)); while (uit.length < k && c.length) uit.push(c.splice(Math.floor(R() * c.length), 1)[0]); return uit; };
  const lijst = [];
  for (let i = 0; i < n; i++) {
    const voor = kies(['haar', 'hem', 'haar', 'hem', 'zelf']);
    const wie = voor === 'haar' ? 'dames' : voor === 'hem' ? 'heren' : kies(['dames', 'heren', 'alle']);
    const pool = PARFUMS.filter((p) => wie === 'alle' || p.geslacht === wie || p.geslacht === 'unisex');
    const koop = pool.filter((p) => teKoop(p.id));
    const g = R();
    const refs = g < 0.5 ? [kies(R() < 0.7 ? koop : pool).id] : g < 0.6 ? [kies(koop).id, kies(pool).id].filter((x, j, l) => l.indexOf(x) === j) : [];
    const s = R();
    lijst.push({
      voorWie: wie, bekendeGeurIds: refs,
      richting: !refs.length && R() < 0.7 ? kies(['fris', 'bloemig', 'warm', 'houtig']) : null,
      karakter: R() < 0.2 ? [] : deel(KARAKTERS, 1, 3),
      sterkte: R() < 0.25 ? null : kies(['subtiel', 'gemiddeld', 'opvallend']),
      moment: R() < 0.2 ? [] : deel(['dagelijks', 'kantoor', 'avond', 'uitgaan'], 1, 2),
      seizoen: s < 0.35 ? ['lente_zomer'] : s < 0.7 ? ['herfst_winter'] : s < 0.85 ? ['lente_zomer', 'herfst_winter'] : [],
      budgetMax: kies([60, 80, 100, null]), cadeau: voor !== 'zelf'
    });
  }
  return lijst;
}

// ---------- maten ----------
const GROEP = { lente_zomer: ['lente', 'zomer'], herfst_winter: ['herfst', 'winter'] };
const ANDER = { lente_zomer: 'herfst_winter', herfst_winter: 'lente_zomer' };
function seizoenStand(p, s) {
  const eigen = p.seizoen || [];
  const binnen = eigen.filter((x) => GROEP[s].indexOf(x) > -1).length;
  const buiten = eigen.filter((x) => GROEP[ANDER[s]].indexOf(x) > -1).length;
  return { buiten: eigen.length > 0 && binnen === 0, leunt: binnen < buiten };
}
function antwoordTags(a) {
  const t = new Set();
  if (a.sterkte) t.add('sterkte:' + a.sterkte);
  (a.moment || []).forEach((m) => t.add('moment:' + m));
  if ((a.seizoen || []).length === 1) t.add('seizoen:' + a.seizoen[0]);
  return t;
}
// Wat de uitslag als "Goed om te weten" toont, en of dat tegen een antwoord ingaat.
function weten(item, a) {
  const p = PER_ID[item.id];
  if (item.goedOmTeWeten) {
    const st = item.criteria.find((c) => c.sleutel === 'sterkte');
    const sz = item.criteria.find((c) => c.sleutel === 'seizoen');
    // Nieuwere engines zeggen zelf waar de zin over gaat (wetenSoort); "sterktetip" is een spuittip zonder "dan je vroeg".
    const soort = item.wetenSoort !== undefined ? item.wetenSoort : st && st.score === 0.5 ? 'sterkte' : sz && sz.score === 0 && (p.seizoen || []).length ? 'seizoen' : 'naam';
    return { bron: 'engine', tegen: soort === 'sterkte' || soort === 'seizoen', soort };
  }
  if (VERHAAL_G[item.id] && item.verhaalWetenTonen !== false) {
    const tags = (TAGS[item.id] && TAGS[item.id].tegen) || [];
    const at = antwoordTags(a);
    const raak = tags.filter((x) => at.has(x));
    return { bron: 'verhaal', tegen: raak.length > 0, soort: raak.length ? raak[0].split(':')[0] : null };
  }
  return { bron: null, tegen: false, soort: null };
}

const pct = (x, n) => n ? (Math.round(x / n * 1000) / 10).toFixed(1) + '%' : '-';
const t0 = Date.now();
const LIJST = steekproef(N, SEED);
const M = {
  n: 0, leeg: 0, seizoenN: 0, eersteBuiten: 0, eersteLeunt: 0, anderN: 0, anderBuiten: 0, anderLeunt: 0,
  wetenTonen: 0, wetenTegen: 0, wetenTegenEngine: 0, wetenTegenVerhaal: 0, tegenSoort: {},
  sterkteNul: 0, sterkteN: 0, eersten: {}, refN: 0, gelSom: 0, gelVerwant: 0, budgetFout: 0, wieFout: 0,
  unisexTop3: 0, unisexEerste: 0, perEerste: [], standaard: 0, verschoven: 0, minder: [], plaats: {}
};
for (const a of LIJST) {
  const u = E.explain(BRONNEN, a);
  M.perEerste.push(u.keuzes.eerste);
  if (!u.keuzes.eerste) { M.leeg++; continue; }
  M.n++;
  if (u.standaard) M.standaard++;
  if (u.eersteVerschoven) { M.verschoven++; M.minder.push(u.eersteVerschoven.minder); M.plaats[u.eersteVerschoven.plaats] = (M.plaats[u.eersteVerschoven.plaats] || 0) + 1; }
  const eerste = u.top.find((x) => x.id === u.keuzes.eerste), p = PER_ID[eerste.id];
  M.eersten[p.id] = (M.eersten[p.id] || 0) + 1;
  if (a.seizoen.length === 1) {
    M.seizoenN++;
    const st = seizoenStand(p, a.seizoen[0]);
    if (st.buiten) M.eersteBuiten++;
    if (st.leunt) M.eersteLeunt++;
    for (const k of u.keuzes.anderen) {
      const s2 = seizoenStand(PER_ID[k.id], a.seizoen[0]);
      M.anderN++; if (s2.buiten) M.anderBuiten++; if (s2.leunt) M.anderLeunt++;
    }
  }
  const w = weten(eerste, a);
  if (w.bron) M.wetenTonen++;
  if (w.tegen) { M.wetenTegen++; M[w.bron === 'engine' ? 'wetenTegenEngine' : 'wetenTegenVerhaal']++; M.tegenSoort[w.soort] = (M.tegenSoort[w.soort] || 0) + 1; }
  const st = eerste.criteria.find((c) => c.sleutel === 'sterkte');
  if (st) { M.sterkteN++; if (st.score === 0) M.sterkteNul++; }
  const g = eerste.criteria.find((c) => c.sleutel === 'gelijkenis');
  if (g) { M.refN++; M.gelSom += g.score; if (g.niveau === 'sterk' || g.niveau === 'verwant') M.gelVerwant++; }
  if (a.budgetMax != null && !(eerste.koop && eerste.koop.vanaf <= a.budgetMax)) M.budgetFout++;
  if (a.voorWie !== 'alle' && p.geslacht !== a.voorWie && p.geslacht !== 'unisex') M.wieFout++;
  const drie = [u.keuzes.eerste].concat(u.keuzes.anderen.slice(0, 2).map((k) => k.id));
  if (drie.some((id) => PER_ID[id].geslacht === 'unisex')) M.unisexTop3++;
  if (p.geslacht === 'unisex') M.unisexEerste++;
}
const verschillend = Object.keys(M.eersten).length;
const opVolgorde = Object.entries(M.eersten).sort((x, y) => y[1] - x[1]);
const top5 = opVolgorde.slice(0, 5).reduce((s, x) => s + x[1], 0);
const uit = {
  engine: path.relative(process.cwd(), ENGINE) || ENGINE, zoekopdrachten: N, seed: SEED, metUitslag: M.n, zonderUitslag: M.leeg,
  seizoen: { zoekopdrachten: M.seizoenN, eersteBuiten: pct(M.eersteBuiten, M.seizoenN), eersteLeunt: pct(M.eersteLeunt, M.seizoenN),
    anderenBuiten: pct(M.anderBuiten, M.anderN), anderenLeunt: pct(M.anderLeunt, M.anderN) },
  goedOmTeWeten: { getoond: pct(M.wetenTonen, M.n), tegenAntwoord: pct(M.wetenTegen, M.n), uitEngine: M.wetenTegenEngine, uitVerhaal: M.wetenTegenVerhaal, perSoort: M.tegenSoort },
  sterkteVolledigErnaast: pct(M.sterkteNul, M.sterkteN),
  spreiding: { verschillendeEersten: verschillend, aandeelVijfVaakste: pct(top5, M.n), vaakste: opVolgorde.slice(0, 5).map((x) => x[0] + ' ' + x[1]) },
  bekendeGeur: { zoekopdrachten: M.refN, gemiddeldeGelijkenis: M.refN ? Math.round(M.gelSom / M.refN * 1000) / 1000 : null, verwantOfSterk: pct(M.gelVerwant, M.refN) },
  hardeGrenzen: { buitenBudget: M.budgetFout, verkeerdGeslacht: M.wieFout },
  unisex: { inEersteDrie: pct(M.unisexTop3, M.n), alsEerste: pct(M.unisexEerste, M.n) },
  eersteVerschoven: { aantal: pct(M.verschoven, M.n), gemiddeldMinder: M.minder.length ? Math.round(M.minder.reduce((x, y) => x + y, 0) / M.minder.length * 100) / 100 : null,
    meerDanTwee: M.minder.filter((x) => x > 2).length, vanafPlaats: M.plaats },
  standaardlijst: M.standaard,
  seconden: Math.round((Date.now() - t0) / 100) / 10
};
const vorige = arg('vorige');
if (vorige) {
  const oud = JSON.parse(fs.readFileSync(vorige, 'utf8')).perEerste;
  let anders = 0, n = 0;
  oud.forEach((id, i) => { if (id || M.perEerste[i]) { n++; if (id !== M.perEerste[i]) anders++; } });
  uit.andereEersteDanVorige = pct(anders, n);
}
console.log(JSON.stringify(uit, null, 2));
const bewaar = arg('bewaar');
if (bewaar) fs.writeFileSync(bewaar, JSON.stringify(Object.assign({}, uit, { perEerste: M.perEerste })) + '\n');
