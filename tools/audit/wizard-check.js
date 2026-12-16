// Controle van de wizard op de homepage (sinds de stijl Glas en licht), naar het voorbeeld van prototypes/capture.js.
// Bouwt niets zelf: verwacht een gebouwde dist/ op een poort, bijvoorbeeld
//   python -m http.server 4176 --bind 127.0.0.1 --directory dist
// Gebruik: node tools/audit/wizard-check.js <uitvoermap> [poort]
//
// Loopt de wizard door voor scenario 2, 3 en 4 uit tests/fixtures/scenarios-v2.js, op mobiel (390)
// en desktop, en maakt per vraag een schermbeeld, een contactvel van het rekenmoment en de volledige
// uitkomst. rapport.json bevat:
// - antwoorden: wat de wizard aan de engine gaf, vergeleken met het scenario;
// - uitvoer: window.__pp.uitvoer vergeleken met explain() in Node op de volledige data;
// - engine: elk data-engine-element vergeleken met window.__pp (eigen opmaak, los van de wizard);
// - los: cijfers in zichtbare tekst die niet uit de engine komen;
// - mono: Geist Mono buiten de trechtergetallen en "Zo is dit gewogen";
// - vouw (mobiel): naam, score, reden, prijs en koopknop van de hoofdkaart op het eerste scherm;
// - console, overloop (ook op 360 breed), cls, terugknop (tot en met de hero), stilstand bij reduced motion en de duren;
// - gewicht: wat de homepage bij binnenkomst laadt, en wat erbij komt na de eerste tik;
// - doorverwijzing: /wizard/?... komt met dezelfde query uit op /.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const { chromium } = require(path.join(ROOT, 'node_modules', 'playwright-core'));
const E = require(path.join(ROOT, 'src', 'assets', 'js', 'engine.js'));
const SCENARIOS = require(path.join(ROOT, 'tests', 'fixtures', 'scenarios-v2.js'));
const OUT = process.argv[2] || 'C:/Users/Tom/AppData/Local/Temp/claude/s/298095043808/scratchpad/wizard1';
const PORT = Number(process.argv[3] || process.env.PORT) || 4176;
const EXE = process.env.CHROME || 'C:/Users/Tom/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe';
const HOST = 'http://127.0.0.1:' + PORT;
const BASE = HOST + '/index.html';
const VPS = {
  mobiel: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
};
const SMAL = { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const NUMMERS = [2, 3, 4];

/* ---------- gegevens en engine in Node, op de volledige data ---------- */
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));
const parfums = fs.readFileSync(path.join(ROOT, 'data', 'parfums.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const bronnen = { parfums, aanbod: json('aanbod.json'), accordMap: json('accord-map.json'), kloonmerken: json('kloonmerken.json') };
const perId = Object.fromEntries(parfums.map(p => [p.id, p]));

/* ---------- onafhankelijke opmaak voor de controle ---------- */
const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const verwacht = {
  int: v => `${v}`,
  pct: v => `${v}%`,
  euro: v => '€ ' + (Math.round(v * 100) / 100).toFixed(2).replace('.', ','),
  euro0: v => `€ ${v}`,
  punten: v => { const r = Math.round(v * 10) / 10; return Number.isInteger(r) ? `${r}` : `${Math.trunc(r)},${Math.round(Math.abs(r % 1) * 10)}`; },
  ml: v => `${v} ml`,
  datum: v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return `${+m[3]} ${MAANDEN[+m[2] - 1]}`; },
  tekst: v => `${v}`
};
function resolve(pp, pad) {
  const delen = pad.split('.');
  let o = delen[0] === 'antwoorden' || delen[0] === 'parfums' ? pp : pp.uitvoer;
  for (const d of delen) { if (o == null) return undefined; o = o[d]; }
  return o;
}
function gelijk(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function verschil(a, b, pad = '') {
  if (gelijk(a, b)) return null;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = verschil(a[k], b[k], pad + '.' + k); if (d) return d; }
  }
  return `${pad || '(top)'}: browser ${JSON.stringify(a)?.slice(0, 80)}, node ${JSON.stringify(b)?.slice(0, 80)}`;
}

async function verzamel(page) {
  return page.evaluate(() => {
    const zichtbaar = e => !e.closest('[hidden],[aria-hidden="true"]');
    const engine = [...document.querySelectorAll('[data-engine]')].filter(zichtbaar).map(e => ({ pad: e.dataset.engine, fmt: e.dataset.fmt || 'int', tekst: e.textContent }));
    const los = [];
    // Alleen de wizard zelf (het podium op de homepage, het rekenmoment en het dok); de rest van de
    // homepage is geen uitvoer van de engine. Aantallen die bij het bouwen uit de gegevens komen, dragen data-bron.
    for (const wortel of document.querySelectorAll('#wizard, #reken, .dok')) {
      const w = document.createTreeWalker(wortel, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        if (!/\d/.test(n.nodeValue)) continue;
        const p = n.parentElement;
        if (!p || p.closest('[data-engine],[data-vast],[data-bron],[data-telling],[data-paneel],.sr-only,script,style,noscript,[hidden]')) continue;
        los.push(n.nodeValue.trim().slice(0, 60));
      }
    }
    const links = [...document.querySelectorAll('.uitkomst a[href^="http"]')].map(a => ({ t: a.target, rel: a.rel, txt: a.textContent }));
    const fotos = [...document.querySelectorAll('.uitkomst .kaart-foto img')].map(i => ({ rp: i.referrerPolicy, w: i.getAttribute('width'), h: i.getAttribute('height') }));
    // Geist Mono alleen voor de vier trechtergetallen en binnen "Zo is dit gewogen".
    const mono = [...document.querySelectorAll('.uitkomst *')].filter(e => zichtbaar(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())
      && /mono/i.test(getComputedStyle(e).fontFamily) && !e.closest('.tr-getal,.weging-uit')).map(e => e.textContent.trim().slice(0, 40));
    // Boven de vouw: naam, score, de belangrijkste reden, prijs en koopknop van de hoofdkaart.
    const onder = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().bottom + window.scrollY) : null; };
    const vouw = { naam: onder('.kaart--eerste .kaart-naam'), score: onder('.kaart--eerste .score, .kaart--eerste .score-zin'), reden: onder('.redenen--hoofd .reden'),
      prijs: onder('.kaart--eerste .maten'), knop: onder('.kaart--eerste .koop-knop'), hoogte: window.innerHeight };
    return { engine, los, links, fotos, mono, vouw, pp: window.__pp ? { antwoorden: window.__pp.antwoorden, opties: window.__pp.opties, uitvoer: window.__pp.uitvoer, parfums: window.__pp.parfums } : null };
  });
}
function controleer(v) {
  const fouten = [];
  if (!v.pp) return ['window.__pp ontbreekt'];
  for (const e of v.engine) {
    const w = resolve(v.pp, e.pad);
    if (w === undefined || w === null) { fouten.push(`${e.pad}: pad bestaat niet`); continue; }
    const f = verwacht[e.fmt];
    if (!f) { fouten.push(`${e.pad}: onbekende opmaak ${e.fmt}`); continue; }
    if (f(w) !== e.tekst) fouten.push(`${e.pad}: toont "${e.tekst}", uitvoer geeft "${f(w)}"`);
    // Het totaal van een parfum staat altijd als puntenTonen in beeld (per criterium blijft het punten).
    if (/^(top|zonderPrijs|tips)\.\d+\.punten$/.test(e.pad)) fouten.push(`${e.pad}: toon puntenTonen, niet punten`);
    // Het percentage moet na te rekenen zijn uit het getoonde puntental.
    const pm = /^(top|zonderPrijs)\.(\d+)\.percentage$/.exec(e.pad);
    if (pm) {
      const item = v.pp.uitvoer[pm[1]][+pm[2]], max = v.pp.uitvoer.maximum;
      if (item && max > 0 && Math.floor(item.puntenTonen / max * 100 + 1e-9) !== item.percentage) fouten.push(`${e.pad}: percentage volgt niet uit puntenTonen`);
    }
  }
  // De uitvoer in de browser moet gelijk zijn aan explain() in Node op de volledige data.
  const node = E.explain(bronnen, v.pp.antwoorden, v.pp.opties || undefined);
  const d = verschil(v.pp.uitvoer, node);
  if (d) fouten.push('uitvoer wijkt af van explain() in Node: ' + d);
  for (const [id, p] of Object.entries(v.pp.parfums)) {
    const echt = perId[id];
    if (!echt) { fouten.push(`parfums.${id}: bestaat niet in de data`); continue; }
    for (const k of ['naam', 'merk', 'concentratie', 'beschrijving']) if (p[k] !== echt[k]) fouten.push(`parfums.${id}.${k} wijkt af van de data`);
  }
  for (const l of v.links) if (l.t !== '_blank' || l.rel !== 'sponsored nofollow noopener') fouten.push(`link "${l.txt}": target/rel klopt niet`);
  for (const f of v.fotos) if (f.rp !== 'no-referrer' || !f.w || !f.h) fouten.push('productfoto zonder no-referrer of vaste maten');
  return fouten;
}

async function overloop(page) {
  return page.evaluate(() => {
    const pagina = document.documentElement.scrollWidth - window.innerWidth;
    // Ook inhoud die buiten beeld valt binnen een vlak dat overloop verbergt (het podium) telt mee.
    let binnen = 0;
    for (const e of document.querySelectorAll('#wizard *')) {
      if (e.closest('[hidden],.reken,.zoek-lijst,.podium-licht') || !e.getClientRects().length) continue;
      // Bewust afgekapt (beletselteken in een vlak dat zelf binnen beeld blijft) telt niet.
      let geknipt = false;
      for (let x = e.parentElement; x && x.id !== 'wizard'; x = x.parentElement) {
        if (getComputedStyle(x).overflowX !== 'visible' && x.getBoundingClientRect().right <= window.innerWidth + 1) { geknipt = true; break; }
      }
      if (geknipt) continue;
      const r = e.getBoundingClientRect();
      if (r.width && r.right - window.innerWidth > binnen) binnen = r.right - window.innerWidth;
    }
    return Math.max(pagina, Math.floor(binnen));
  });
}
/* Het vak: de sitekop en de rest van de homepage blijven zichtbaar, het vak heeft een vaste hoogte en
   de inhoud past erin (de vraag boven het dok, het dok binnen het vak, niets eronder afgesneden). */
async function vakMeting(page) {
  return page.evaluate(() => {
    const zicht = e => !!e && !e.closest('[hidden]') && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().height > 0;
    const vak = document.getElementById('wizard').getBoundingClientRect();
    const fout = [];
    const dok = document.querySelector('.dok');
    const vraag = document.querySelector('#wz .wz-vraag');
    const reken = document.getElementById('reken');
    if (reken && !reken.hidden) {
      for (const e of reken.querySelectorAll('.reken-inhoud *')) {
        if (!e.getClientRects().length || e.closest('.wr-pct')) continue;
        const r = e.getBoundingClientRect();
        if (r.bottom > vak.bottom + 1 && r.height > 0) { fout.push('rekenmoment: ' + (e.className || e.tagName) + ' valt ' + Math.round(r.bottom - vak.bottom) + 'px onder het vak'); break; }
      }
    } else if (vraag && zicht(dok)) {
      const d = dok.getBoundingClientRect();
      const v = vraag.getBoundingClientRect();
      if (v.bottom > d.top + 1 && getComputedStyle(dok).position !== 'relative') fout.push('vraag loopt onder het dok door (' + Math.round(v.bottom - d.top) + 'px)');
      if (d.bottom > vak.bottom + 1) fout.push('dok valt buiten het vak');
      if (v.top < vak.top) fout.push('vraag begint boven het vak');
    }
    return { kop: zicht(document.querySelector('.site-header')), rest: zicht(document.getElementById('home-rest')), h: Math.round(vak.height), fout };
  });
}
async function stil(page) { await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await page.waitForTimeout(300); }

/* De wizard doorlopen zoals een bezoeker, met de antwoorden van een scenario. */
async function doorloop(page, a, opVraag) {
  // 1. Voor wie: de hero van de homepage is vraag 1. Een cadeau gaat meteen door naar vraag 2.
  await page.waitForSelector('#hero button[data-voor]');
  await opVraag(1);
  if (a.cadeau) await page.click(`#hero button[data-voor="${a.voorWie === 'heren' ? 'hem' : 'haar'}"]`);
  else {
    await page.click('#hero button[data-voor="zelf"]');
    await page.waitForSelector('.wz-scherm[data-stap="1"]');
    await page.check(`#wz input[name="wie"][value="${a.voorWie}"]`);
    await page.click('.dok-verder');
  }
  // 2. Bekende geur
  await page.waitForSelector('.wz-scherm[data-stap="2"]');
  await page.waitForFunction(() => !document.querySelector('#wz-zoek') || !document.querySelector('#wz-zoek').disabled);
  if (a.bekendeGeurIds.length) {
    for (const id of a.bekendeGeurIds) {
      const p = perId[id];
      await page.fill('#wz-zoek', p.naam);
      await page.waitForSelector('.zoek-optie');
      const opties = await page.$$eval('.zoek-optie', els => els.map(e => e.textContent));
      const i = opties.findIndex(t => t === p.naam + p.merk + ', ' + p.concentratie);
      if (i < 0) throw new Error('niet gevonden in de zoeklijst: ' + id + ' (' + opties.join(' | ') + ')');
      await page.click(`#wz-optie-${i}`);
    }
  } else {
    await page.click('.wz-uitweg .weetniet');
    if (a.richting) await page.check(`input[name="richting"][value="${a.richting}"]`);
  }
  await opVraag(2);
  await page.click('.dok-verder');
  // 3. Karakter
  await page.waitForSelector('.wz-scherm[data-stap="3"]');
  for (const k of a.karakter) await page.check(`input[name="karakter"][value="${k}"]`);
  if (!a.karakter.length) await page.click('.wz-uitweg .weetniet');
  await opVraag(3);
  await page.click('.dok-verder');
  // 4. Sterkte
  await page.waitForSelector('.wz-scherm[data-stap="4"]');
  if (a.sterkte) await page.check(`input[name="sterkte"][value="${a.sterkte}"]`);
  else await page.click('.wz-uitweg .weetniet');
  await opVraag(4);
  await page.click('.dok-verder');
  // 5. Moment en seizoen
  await page.waitForSelector('.wz-scherm[data-stap="5"]');
  for (const m of a.moment) await page.check(`input[name="moment"][value="${m}"]`);
  for (const s of a.seizoen) await page.check(`input[name="seizoen"][value="${s}"]`);
  if (!a.moment.length && !a.seizoen.length) await page.click('.wz-uitweg .weetniet');
  await opVraag(5);
  await page.click('.dok-verder');
  // 6. Budget
  await page.waitForSelector('.wz-scherm[data-stap="6"]');
  await page.check(`input[name="budget"][value="${a.budgetMax == null ? 'geen' : a.budgetMax}"]`);
  await opVraag(6);
}

async function contactvel(ctx, frames, file, mobiel) {
  const sheet = await ctx.newPage();
  const cols = mobiel ? 6 : 3;
  const w = mobiel ? 210 : 470;
  await sheet.setViewportSize({ width: cols * (w + 12) + 12, height: 600 });
  const html = '<body style="margin:12px;background:#1b1d1f;font:12px ui-monospace,monospace;color:#cfd3d6;display:flex;flex-wrap:wrap;gap:12px">' +
    frames.map(f => `<div><div style="margin-bottom:4px">${f.t} ms</div><img style="display:block;width:${w}px;border-radius:4px" src="data:image/jpeg;base64,${f.b.toString('base64')}"></div>`).join('') + '</body>';
  await sheet.setContent(html);
  await sheet.waitForTimeout(250);
  await sheet.screenshot({ path: file, fullPage: true });
  await sheet.close();
}

const clsScript = () => {
  window.__cls = 0;
  try {
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  } catch (e) { /* geen ondersteuning */ }
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: EXE, headless: true });
  const rapport = { fouten: 0, antwoorden: {}, engine: {}, los: {}, mono: {}, vouw: {}, vouwFout: {}, volgorde: {}, console: [], overloop: {}, cls: {}, terugknop: {}, beweging: {}, duur: {}, gewicht: {}, vak: {}, vakFout: {}, paneel: {}, paneelInfo: {}, toetsenbord: '', leeg: {}, doorverwijzing: '' };
  const fout = (soort, sleutel, tekst) => { (rapport[soort][sleutel] = rapport[soort][sleutel] || []).push(tekst); rapport.fouten++; };
  try {
    for (const [vpNaam, vp] of Object.entries(VPS)) {
      const mob = vpNaam === 'mobiel';
      for (const nr of NUMMERS) {
        const sc = SCENARIOS.find(s => s.id === nr);
        const sl = `${vpNaam}/s${nr}`;
        const f = naam => path.join(OUT, `${vpNaam}-s${nr}-${naam}.png`);
        const ctx = await browser.newContext({ ...vp, locale: 'nl-NL' });
        await ctx.addInitScript(clsScript);
        const page = await ctx.newPage();
        page.on('console', m => { if (m.type() === 'error') { rapport.console.push(`${sl}: ${m.text()}`); rapport.fouten++; } });
        page.on('pageerror', e => { rapport.console.push(`${sl} pageerror: ${e.message}`); rapport.fouten++; });

        // 1. De vragen, met een schermbeeld per vraag (na het kiezen).
        await page.goto(BASE, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        const ov = [];
        const hoogtes = [];
        const vakStap = async (naam) => {
          const m = await vakMeting(page);
          hoogtes.push(naam + ':' + m.h);
          if (!m.kop) fout('vakFout', `${sl}/${naam}`, 'sitekop niet zichtbaar');
          if (!m.rest) fout('vakFout', `${sl}/${naam}`, 'rest van de homepage niet zichtbaar');
          m.fout.forEach(t => fout('vakFout', `${sl}/${naam}`, t));
          return m.h;
        };
        await doorloop(page, sc.a, async k => {
          await stil(page);
          await vakStap(k === 1 ? 'hero' : 'vraag' + k);
          await page.screenshot({ path: f(`vraag${k}`) });
          const o = await overloop(page);
          if (o > 0) ov.push(`vraag ${k}: ${o}px`);
          const v = await verzamel(page);
          if (v.los.length) fout('los', `${sl}/vraag${k}`, v.los.join(' | '));
          // Vraag 6: elke budgettegel noemt hoeveel parfums direct te koop zijn; dat moet trechter.teKoop
          // van explain() in Node zijn, met dezelfde antwoorden en die grens.
          if (k === 6) {
            const tellingen = await page.$$eval('[data-telling]', els => els.map(e => [e.dataset.telling, e.textContent]));
            if (tellingen.length !== 4) fout('engine', `${sl}/vraag6`, `verwacht 4 budgettellingen, zag ${tellingen.length}`);
            for (const [w, tekst] of tellingen) {
              const n = E.explain(bronnen, { ...sc.a, budgetMax: w === 'geen' ? null : Number(w) }).trechter.teKoop;
              // Is het aantal zonder grens gelijk aan dat bij de hoogste grens, dan staat er een zin in plaats van het getal.
              const m = /^niets boven € (\d+) te koop$/.exec(tekst);
              if (m) {
                const n2 = E.explain(bronnen, { ...sc.a, budgetMax: Number(m[1]) }).trechter.teKoop;
                if (w !== 'geen' || n2 !== n) fout('engine', `${sl}/vraag6`, `budget ${w}: "${tekst}", maar explain() geeft ${n} tegen ${n2}`);
              } else if (String(n) !== tekst) fout('engine', `${sl}/vraag6`, `budget ${w}: toont ${tekst}, explain() geeft ${n}`);
            }
          }
          // Paneel "Waar we op wegen" (vraag 2 tot en met 6): gewichten en aantallen gelijk aan explain() in Node
          // met dezelfde antwoorden; op mobiel staat het er niet.
          if (k >= 2) {
            const pn = await page.evaluate(() => {
              const el = document.querySelector('.wz-paneel');
              if (!el) return null;
              const W = window.PPW;
              return { zicht: getComputedStyle(el).display !== 'none', ant: W.paneel && W.paneel.antwoorden,
                getallen: [...el.querySelectorAll('[data-paneel]')].map(e => [e.dataset.paneel, e.textContent]),
                vakken: el.querySelectorAll('.buis-vak').length };
            });
            if (!pn) fout('paneel', `${sl}/vraag${k}`, 'geen paneel');
            else {
              if (pn.zicht !== !mob) fout('paneel', `${sl}/vraag${k}`, pn.zicht ? 'paneel zichtbaar op mobiel' : 'paneel niet zichtbaar op desktop');
              const u = E.explain(bronnen, pn.ant);
              const it = u.top[0] || u.zonderPrijs[0] || u.tips[0];
              const crit = it ? it.criteria : [];
              const verwacht = { kandidaten: u.trechter.kandidaten };
              if (pn.ant.budgetMax != null) verwacht.binnenBudget = u.trechter.binnenBudget;
              crit.forEach((c, j) => { verwacht['criteria.' + j] = c.gewicht; });
              const gezien = Object.fromEntries(pn.getallen);
              for (const [kk, vv] of Object.entries(verwacht)) if (gezien[kk] !== String(vv)) fout('paneel', `${sl}/vraag${k}`, `${kk}: toont ${gezien[kk]}, explain() geeft ${vv}`);
              if (Object.keys(gezien).length !== Object.keys(verwacht).length) fout('paneel', `${sl}/vraag${k}`, 'onverwachte getallen: ' + JSON.stringify(gezien));
              if (crit.length && pn.vakken !== crit.length) fout('paneel', `${sl}/vraag${k}`, `buisje heeft ${pn.vakken} vakken, explain() ${crit.length} criteria`);
              rapport.paneelInfo[sl] = (rapport.paneelInfo[sl] || '') + ` v${k}:${crit.map(c => c.sleutel[0] + c.gewicht).join('')}/${u.trechter.kandidaten}`;
            }
          }
        });
        rapport.cls[sl] = Math.round((await page.evaluate(() => window.__cls)) * 1000) / 1000;
        if (rapport.cls[sl] > 0) rapport.fouten++;

        // 2. Rekenen: echte afspeelduur. Tijdens het rekenmoment: zelfde vak, kop en rest zichtbaar.
        await page.click('.dok-verder');
        await page.waitForSelector('#reken:not([hidden])', { timeout: 10000 });
        await page.waitForTimeout(500);
        await vakStap('rekenmoment');
        rapport.vak[sl] = hoogtes.join(' ');
        if (new Set(hoogtes.map(x => x.split(':')[1])).size !== 1) fout('vakFout', sl, 'hoogte van het vak wisselt: ' + hoogtes.join(' '));
        await page.waitForSelector('body[data-klaar]', { timeout: 10000 });
        await page.waitForTimeout(700);
        const v = await verzamel(page);
        if (!gelijk(v.pp.antwoorden, sc.a)) fout('antwoorden', sl, `wizard gaf ${JSON.stringify(v.pp.antwoorden)}, scenario is ${JSON.stringify(sc.a)}`);
        rapport.engine[sl] = { elementen: v.engine.length, fouten: controleer(v) };
        rapport.fouten += rapport.engine[sl].fouten.length;
        if (v.los.length) fout('los', `${sl}/uitkomst`, v.los.join(' | '));
        if (v.mono.length) fout('mono', sl, v.mono.join(' | '));
        rapport.vouw[sl] = v.vouw;
        // Mobiel en desktop (1440x900): naam, score, reden, prijs en knop samen met de sitekop in beeld.
        for (const [k, y] of Object.entries(v.vouw)) if (k !== 'hoogte' && y != null && y > v.vouw.hoogte) fout('vouwFout', sl, `${k} eindigt op ${y}px, onder de vouw (${v.vouw.hoogte}px)`);
        await page.screenshot({ path: f('uitkomst-boven') });
        await page.screenshot({ path: f('uitkomst-vol'), fullPage: true });
        const o = await overloop(page);
        if (o > 0) ov.push(`uitkomst: ${o}px`);
        if (ov.length) { rapport.overloop[sl] = ov; rapport.fouten += ov.length; }

        // 3. Wijzig en opnieuw rekenen (korte versie), dan de terugknop van de browser.
        await page.click('.uk-wijzig');
        await page.click('.uk-rij-knop >> nth=5');
        await page.waitForSelector('.wz-scherm[data-stap="6"]');
        await page.click('.dok-verder');
        await page.waitForSelector('body[data-klaar]', { timeout: 10000 });
        rapport.duur[sl] = await page.evaluate(() => window.__pp.metingen);
        const terug = [];
        await page.goBack();
        await page.waitForSelector('.wz-scherm[data-stap="6"]');
        terug.push(await page.evaluate(() => new URLSearchParams(location.search).get('stap')));
        await page.goBack(); // terug naar de eerste uitkomst
        await page.waitForSelector('.uitkomst');
        await page.goBack();
        await page.waitForSelector('.wz-scherm[data-stap="6"]');
        await page.goBack();
        await page.waitForSelector('.wz-scherm[data-stap="5"]');
        terug.push(await page.evaluate(() => new URLSearchParams(location.search).get('stap')));
        // Verder terug: elke tik één vraag, en voor vraag 1 komt de hero terug.
        for (const n of [4, 3, 2, 1]) { await page.goBack(); await page.waitForSelector(`.wz-scherm[data-stap="${n}"]`); terug.push(String(n)); }
        await page.goBack();
        await page.waitForSelector('#hero:not([hidden])');
        terug.push(await page.evaluate(() => (document.getElementById('home-rest').hidden || document.getElementById('wz').hidden === false) ? 'hero (FOUT: rest verborgen of wizard nog open)' : 'hero'));
        rapport.terugknop[sl] = terug.join(' > ');
        if (terug.join(',') !== '6,5,4,3,2,1,hero') { rapport.fouten++; rapport.terugknop[sl] += ' (FOUT)'; }
        await ctx.close();

        // 4. Contactvel van het rekenmoment (tijd stilgezet, frames op vaste momenten), via de deelbare link.
        const fctx = await browser.newContext({ ...vp, locale: 'nl-NL' });
        const fp = await fctx.newPage();
        const deelbaar = await (async () => {
          const q = new URLSearchParams();
          const a = sc.a;
          q.set('voor', a.cadeau ? (a.voorWie === 'heren' ? 'hem' : 'haar') : 'zelf');
          if (!a.cadeau) q.set('wie', a.voorWie);
          q.set('geur', a.bekendeGeurIds.length ? a.bekendeGeurIds.join(',') : 'weetniet');
          if (!a.bekendeGeurIds.length && a.richting) q.set('richting', a.richting);
          q.set('karakter', a.karakter.length ? a.karakter.join(',') : 'weetniet');
          q.set('sterkte', a.sterkte || 'weetniet');
          q.set('moment', a.moment.length ? a.moment.join(',') : 'weetniet');
          if (a.seizoen.length) q.set('seizoen', a.seizoen.join(','));
          q.set('budget', a.budgetMax == null ? 'geen' : String(a.budgetMax));
          q.set('stap', 'uitkomst');
          return BASE + '?' + q.toString();
        })();
        await fp.goto(deelbaar + '&frames=1', { waitUntil: 'load' });
        await fp.waitForFunction(() => window.PPW && typeof window.PPW.seek === 'function', null, { timeout: 10000 });
        await fp.evaluate(() => document.fonts.ready);
        await fp.waitForTimeout(400);
        const duur = await fp.evaluate(() => window.PPW.duur);
        const N = 12, frames = [];
        for (let i = 0; i < N; i++) {
          const t = Math.round(i === N - 1 ? duur - 40 : (i * duur) / (N - 1));
          await fp.evaluate(tt => { window.PPW.seek(tt); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }, t);
          frames.push({ t, b: await fp.screenshot({ type: 'jpeg', quality: 80 }) });
        }
        // De rijen staan van boven naar beneden op eindscore (niets wordt gesorteerd, dus dit moet vanaf het begin kloppen).
        await fp.evaluate(tt => { window.PPW.seek(tt); }, Math.round(duur * 0.6));
        const rijen = await fp.evaluate(() => [...document.querySelectorAll('.reken .wr')].map(e => ({ y: e.getBoundingClientRect().top,
          p: Number(e.querySelector('.wr-pct [data-engine]').dataset.engine.split('.')[1]) })).sort((x, y) => x.y - y.y).map(r => r.p));
        rapport.volgorde[sl] = rijen.join(',');
        if (rijen.some((r, i) => i && r < rijen[i - 1])) fout('volgorde', sl, 'rijen niet in de volgorde van de eindscore: ' + rijen.join(','));
        await contactvel(fctx, frames, f('rekenmoment-contactvel'), mob);
        await fctx.close();

        // 5. Overslaan (eerste keer, na 300 ms) via dezelfde deelbare link.
        const sctx = await browser.newContext({ ...vp, locale: 'nl-NL' });
        const sp = await sctx.newPage();
        await sp.goto(deelbaar, { waitUntil: 'load' });
        await sp.waitForSelector('#reken:not([hidden])');
        // Na 300 ms: ook de korte versie (900 ms, bij een zwakke uitkomst) staat dan nog in beeld.
        await sp.waitForTimeout(300);
        await sp.click('.overslaan');
        await sp.waitForSelector('body[data-klaar]', { timeout: 10000 });
        rapport.duur[sl + '/deelbare-link-overgeslagen'] = await sp.evaluate(() => window.__pp.metingen);
        const sv = await verzamel(sp);
        if (!gelijk(sv.pp.antwoorden, sc.a)) fout('antwoorden', sl + '/deelbare-link', 'antwoorden uit de link wijken af');
        await sctx.close();

        // 6. Reduced motion: zelfde inhoud, geen beweging.
        const rctx = await browser.newContext({ ...vp, locale: 'nl-NL', reducedMotion: 'reduce' });
        const rp = await rctx.newPage();
        rp.on('pageerror', e => { rapport.console.push(`${sl} rm pageerror: ${e.message}`); rapport.fouten++; });
        await rp.goto(deelbaar, { waitUntil: 'load' });
        await rp.waitForSelector('#reken:not([hidden])');
        // Foto's die nog binnenkomen (of terugvallen op de algemene fles) zijn geen beweging: wacht daar kort op.
        await rp.waitForFunction(() => [...document.querySelectorAll('#reken img')].every(i => i.complete), null, { timeout: 300 }).catch(() => {});
        const b1 = await rp.screenshot({ path: f('reduced-rekenmoment'), scale: 'css' });
        await rp.waitForTimeout(250);
        const b2 = await rp.screenshot({ scale: 'css' });
        const nogInBeeld = await rp.evaluate(() => !document.getElementById('reken').hidden);
        if (!nogInBeeld) { rapport.console.push(`${sl} rm: tweede frame viel na het rekenmoment`); rapport.fouten++; }
        rapport.beweging[sl] = b1.equals(b2) ? 'stil (twee frames 250 ms uit elkaar zijn identiek)' : 'BEWEEGT';
        if (!b1.equals(b2)) rapport.fouten++;
        await rp.waitForSelector('body[data-klaar]', { timeout: 10000 });
        rapport.duur[sl + '/reduced'] = await rp.evaluate(() => window.__pp.metingen);
        await rctx.close();
      }
    }

    // 7. Smal scherm (360): overloop op elke vraag en de uitkomst, voor elk scenario.
    for (const nr of NUMMERS) {
      const sc = SCENARIOS.find(s => s.id === nr);
      const ctx = await browser.newContext({ ...SMAL, locale: 'nl-NL' });
      const page = await ctx.newPage();
      await page.goto(BASE, { waitUntil: 'load' });
      const ov = [];
      const hs = [];
      await doorloop(page, sc.a, async k => {
        const o = await overloop(page); if (o > 0) ov.push(`vraag ${k}: ${o}px`);
        const m = await vakMeting(page); hs.push(m.h); m.fout.forEach(t => fout('vakFout', `smal/s${nr}/vraag${k}`, t));
      });
      rapport.vak['smal/s' + nr] = hs.join(' ');
      if (new Set(hs).size !== 1) fout('vakFout', 'smal/s' + nr, 'hoogte van het vak wisselt: ' + hs.join(' '));
      await page.click('.dok-verder');
      await page.waitForSelector('body[data-klaar]', { timeout: 10000 });
      await page.waitForTimeout(500);
      const o = await overloop(page);
      if (o > 0) ov.push(`uitkomst: ${o}px`);
      if (nr === 3) await page.screenshot({ path: path.join(OUT, 'smal-s3-uitkomst-vol.png'), fullPage: true });
      if (ov.length) { rapport.overloop['smal/s' + nr] = ov; rapport.fouten += ov.length; }
      await ctx.close();
    }

    // 8. Gewicht van de homepage: bij binnenkomst (tot 'load' plus een seconde, voor het rustige moment)
    //    en na de eerste tik op de hero. Productfoto's van winkels tellen apart.
    const gctx = await browser.newContext({ ...VPS.mobiel });
    const gp = await gctx.newPage();
    const fase = { naam: 'binnenkomst' };
    const bytes = { binnenkomst: {}, eersteTik: {} };
    const extern = { binnenkomst: 0, eersteTik: 0 };
    gp.on('response', async r => {
      const f = fase.naam;
      try {
        const n = (await r.body()).length;
        if (r.url().startsWith(HOST)) bytes[f][r.url().replace(/\?.*$/, '').replace(HOST, '')] = n;
        else extern[f] += n;
      } catch (e) { /* */ }
    });
    await gp.goto(BASE, { waitUntil: 'load' });
    await gp.waitForTimeout(1000);
    fase.naam = 'eersteTik';
    await gp.click('#hero button[data-voor="haar"]');
    await gp.waitForSelector('.wz-scherm[data-stap="2"]');
    await gp.waitForLoadState('networkidle');
    await gp.waitForTimeout(300);
    const som = o => Object.values(o).reduce((x, y) => x + y, 0);
    rapport.gewicht = {
      binnenkomst: { bestanden: bytes.binnenkomst, totaal: som(bytes.binnenkomst), fotosExtern: extern.binnenkomst },
      eersteTik: { bestanden: bytes.eersteTik, totaal: som(bytes.eersteTik), fotosExtern: extern.eersteTik }
    };
    for (const naam of Object.keys(bytes.binnenkomst)) if (/engine|wizard|bronnen/.test(naam)) { rapport.console.push(naam + ' laadt al bij binnenkomst'); rapport.fouten++; };
    await gctx.close();

    // 10. Vraag 1 met het toetsenbord: een pijltje kiest niets, Enter kiest.
    {
      const kctx = await browser.newContext({ ...VPS.desktop, locale: 'nl-NL' });
      const kp = await kctx.newPage();
      await kp.goto(BASE, { waitUntil: 'load' });
      await kp.focus('#hero button[data-voor="haar"]');
      await kp.keyboard.press('ArrowRight');
      await kp.keyboard.press('ArrowDown');
      await kp.waitForTimeout(400);
      const naPijl = await kp.evaluate(() => location.search);
      await kp.focus('#hero button[data-voor="hem"]');
      await kp.keyboard.press('Enter');
      await kp.waitForSelector('.wz-scherm[data-stap="2"]', { timeout: 10000 });
      const naEnter = new URL(kp.url()).search;
      rapport.toetsenbord = `pijltjes: "${naPijl}", Enter: "${naEnter}"`;
      if (naPijl !== '' || !/voor=hem/.test(naEnter)) { rapport.fouten++; rapport.toetsenbord += ' (FOUT)'; }
      await kctx.close();
    }

    // 11. Alles "Weet ik niet" (maximum 0): geen winnaar, percentage of buisje, wel een knop naar de geurvraag.
    for (const [vpNaam, vp] of Object.entries(VPS)) {
      const lctx = await browser.newContext({ ...vp, locale: 'nl-NL' });
      const lp = await lctx.newPage();
      lp.on('pageerror', e => { rapport.console.push(`leeg/${vpNaam} pageerror: ${e.message}`); rapport.fouten++; });
      await lp.goto(BASE + '?voor=hem&geur=weetniet&karakter=weetniet&sterkte=weetniet&moment=weetniet&budget=geen&stap=uitkomst', { waitUntil: 'load' });
      await lp.waitForSelector('body[data-klaar]', { timeout: 10000 });
      await lp.waitForTimeout(300);
      await lp.screenshot({ path: path.join(OUT, `${vpNaam}-leeg-uitkomst.png`) });
      const lv = await verzamel(lp);
      const l = await lp.evaluate(() => ({
        max: window.__pp.uitvoer.maximum,
        winnaar: !!document.querySelector('.uitkomst .kaart--eerste'),
        pct: document.querySelectorAll('.uitkomst [data-fmt="pct"]').length,
        buis: document.querySelectorAll('.uitkomst .buis').length,
        reken: !document.getElementById('reken') || document.getElementById('reken').hidden,
        zin: /Past niet bij wat we weten|0 van 0/.test(document.querySelector('.uitkomst').textContent)
      }));
      const lf = controleer(lv);
      if (l.max !== 0) lf.push('maximum is niet 0');
      if (l.winnaar) lf.push('toont toch een winnaar');
      if (l.pct) lf.push('toont een percentage');
      if (l.buis) lf.push('toont een buisje');
      if (l.zin) lf.push('toont "Past niet bij wat we weten" of "0 van 0"');
      if (lv.los.length) lf.push('los getal: ' + lv.los.join(' | '));
      await lp.click('text=Naar de vraag over een bekende geur');
      await lp.waitForSelector('.wz-scherm[data-stap="2"]', { timeout: 5000 }).catch(() => lf.push('knop naar de geurvraag werkt niet'));
      rapport.leeg[vpNaam] = lf.length ? lf : 'goed';
      rapport.fouten += lf.length;
      await lctx.close();
    }

    // 9. Doorverwijzing: /wizard/ met een toestand komt met dezelfde query op / uit.
    const dctx = await browser.newContext({ ...VPS.desktop });
    const dp = await dctx.newPage();
    await dp.goto(HOST + '/wizard/index.html?voor=haar&stap=2', { waitUntil: 'load' });
    await dp.waitForSelector('.wz-scherm[data-stap="2"]', { timeout: 10000 });
    rapport.doorverwijzing = new URL(dp.url()).pathname + new URL(dp.url()).search;
    if (!/\/index\.html\?voor=haar&stap=2$/.test(rapport.doorverwijzing)) { rapport.fouten++; rapport.doorverwijzing += ' (FOUT)'; }
    await dctx.close();
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(OUT, 'rapport.json'), JSON.stringify(rapport, null, 2));
  console.log(JSON.stringify(rapport, null, 2));
  process.exit(rapport.fouten ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
