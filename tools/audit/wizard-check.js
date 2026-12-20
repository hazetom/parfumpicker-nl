// Controle van de keuzehulp en de uitslag: twaalf verschillende zoekopdrachten, echt doorgeklikt op Home,
// op telefoon (390x844) en desktop (1440x900).
//
// Gebruik: node tools/audit/wizard-check.js <uitvoermap> [poort] [pad-naar-chrome.exe]
// Verwacht een gebouwde dist/ (python build.py). Start zelf een lokale server
// (python -m http.server <poort> --bind 127.0.0.1 --directory dist) en stopt die aan het eind weer.
// Chrome: derde argument, of omgevingsvariabele CHROME, of C:/Program Files/Google/Chrome/Application/chrome.exe.
//
// Per zoekopdracht wordt gecontroleerd: de uitslag laadt op /uitslag/, er staat een eerste keuze met naam, prijs
// en koopknop, geen % of "punten" of undefined/NaN/null in de zichtbare tekst, geen consolefouten, geen
// horizontale overloop (ook tijdens de vragen), en de link van de uitslag opnieuw openen geeft dezelfde eerste keuze.
// Twee zoekopdrachten nemen de uitweg "Laat nu al de uitslag zien" (bij vraag 2 en 4): die moet in beeld staan, meteen naar de
// uitslag gaan met de rest als Weet ik niet (het budget blijft open: de budgetrij op de uitslag staat bovenaan, zonder keuze) en tellen met Umami (wizard-nu-uitslag).
// Schermbeeld van elke uitslag in de uitvoermap, plus rapport.json. Exit-code 1 bij fouten.
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
let chromium;   // eerst de eigen node_modules, anders via NODE_PATH (bijvoorbeeld vanuit een git-worktree)
try { ({ chromium } = require(path.join(ROOT, 'node_modules', 'playwright-core'))); } catch (e) { ({ chromium } = require('playwright-core')); }
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'tools', 'audit', 'uitvoer-wizard'));
const PORT = Number(process.argv[3] || process.env.PORT) || 4176;
const EXE = process.argv[4] || process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const HOST = 'http://127.0.0.1:' + PORT;
const VPS = {
  telefoon: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
};

/* ---------- de tien zoekopdrachten ---------- */
// geur: { chip: id } | { zoek: [tekst, ...] } | { weet: true, richting?: 'fris'|'bloemig'|'warm'|'houtig' }
// karakter / moment: lijst of 'weet'; sterkte: 'subtiel'|'gemiddeld'|'opvallend'|'weet'; budget: 40, 50, 60, 80, 100 of 'geen'
// nu: bij die vraag (2 tot 5) op "Laat nu al de uitslag zien" tikken in plaats van verder te gaan; de rest telt als Weet ik niet
const ZOEKEN = [
  { naam: 'haar-chip-elegant-avond', voor: 'haar', geur: { chip: 'lancome-la-vie-est-belle' }, karakter: ['elegant', 'verfijnd'], sterkte: 'gemiddeld', moment: ['avond'], seizoen: ['herfst_winter'], budget: 80 },
  { naam: 'hem-chip-stoer-uitgaan', voor: 'hem', geur: { chip: 'dior-sauvage-edt' }, karakter: ['zelfverzekerd', 'stoer'], sterkte: 'opvallend', moment: ['uitgaan'], seizoen: ['lente_zomer'], budget: 100 },
  { naam: 'zelf-zoek-fris-sportief', voor: 'zelf', geur: { zoek: ['Bleu de Chanel'] }, karakter: ['fris', 'sportief', 'modern'], sterkte: 'subtiel', moment: ['dagelijks', 'kantoor'], seizoen: ['lente_zomer', 'herfst_winter'], budget: 'geen', terugknop: true },
  { naam: 'haar-weet-bloemig-uitgaan', voor: 'haar', geur: { weet: true, richting: 'bloemig' }, karakter: ['warm', 'mysterieus'], sterkte: 'opvallend', moment: ['uitgaan'], seizoen: [], budget: 'geen' },
  { naam: 'hem-bijna-alles-weet-ik-niet', voor: 'hem', geur: { weet: true, richting: 'warm' }, karakter: 'weet', sterkte: 'weet', moment: 'weet', seizoen: [], budget: 'geen' },
  { naam: 'zelf-zoek-gedurfd-browserterug', voor: 'zelf', geur: { zoek: ['Libre'] }, karakter: ['gedurfd'], sterkte: 'gemiddeld', moment: ['dagelijks'], seizoen: ['herfst_winter'], budget: 'geen', browserTerug: true },
  { naam: 'hem-chip-klassiek-kantoor', voor: 'hem', geur: { chip: 'armani-adg-profumo' }, karakter: ['klassiek', 'verfijnd', 'elegant'], sterkte: 'gemiddeld', moment: ['kantoor'], seizoen: [], budget: 100 },
  { naam: 'haar-twee-geuren-speels', voor: 'haar', geur: { zoek: ['Black Opium', 'Good Girl'] }, karakter: ['speels', 'modern'], sterkte: 'opvallend', moment: ['uitgaan', 'avond'], seizoen: ['herfst_winter'], budget: 'geen' },
  { naam: 'hem-weet-houtig-subtiel', voor: 'hem', geur: { weet: true, richting: 'houtig' }, karakter: ['mysterieus', 'stoer'], sterkte: 'subtiel', moment: ['avond'], seizoen: ['herfst_winter'], budget: 80 },
  { naam: 'haar-weet-fris-zomer', voor: 'haar', geur: { weet: true, richting: 'fris' }, karakter: ['fris', 'speels', 'sportief'], sterkte: 'gemiddeld', moment: ['dagelijks'], seizoen: ['lente_zomer'], budget: 40 },
  { naam: 'haar-nu-uitslag-bij-vraag-2', voor: 'haar', nu: 2 },
  { naam: 'hem-nu-uitslag-bij-vraag-4', voor: 'hem', geur: { chip: 'dior-sauvage-edt' }, karakter: ['stoer', 'klassiek'], nu: 4 }
];

/* ---------- lokale server ---------- */
function bereikbaar() {
  return new Promise(ok => {
    const q = http.get(HOST + '/', r => { r.resume(); ok(r.statusCode === 200); });
    q.on('error', () => ok(false)); q.setTimeout(1500, () => { q.destroy(); ok(false); });
  });
}
async function startServer() {
  if (await bereikbaar()) return null;   // staat er al een
  const dist = path.join(ROOT, 'dist');
  if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('dist/ ontbreekt: draai eerst python build.py');
  const p = spawn('python', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', dist], { stdio: 'ignore', windowsHide: true });
  for (let i = 0; i < 40; i++) { if (await bereikbaar()) return p; await new Promise(r => setTimeout(r, 250)); }
  p.kill(); throw new Error('server startte niet op poort ' + PORT);
}

/* ---------- hulp ---------- */
const stap = (page, n) => page.waitForFunction(x => { const a = document.querySelector('[data-wz]'); return a && a.dataset.stap === String(x) && !document.querySelector('.wz-stap[data-stap="' + x + '"]').hidden; }, n, { timeout: 15000 });
const klaarVoorVerder = page => page.waitForSelector('[data-wz-verder][aria-disabled="false"]', { timeout: 10000 });
async function overloop(page) {
  return page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth);
}
function luister(page, lijst) {
  page.on('pageerror', e => lijst.push('pageerror: ' + e.message));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const loc = m.location() && m.location().url || '';
    if (/umami/.test(loc)) return;   // de teller laden we bewust niet
    lijst.push('console: ' + m.text() + (loc ? ' (' + loc.slice(0, 80) + ')' : ''));
  });
  page.on('requestfailed', r => { if (r.url().startsWith(HOST)) lijst.push('verzoek mislukt: ' + r.url()); });
  page.on('response', r => { if (r.url().startsWith(HOST) && r.status() >= 400) lijst.push('HTTP ' + r.status() + ': ' + r.url()); });
}

// De uitweg "Laat nu al de uitslag zien": staat in beeld (op de telefoon zonder scrollen), gaat meteen naar de uitslag, met wat nog
// open stond als Weet ik niet, en telt met Umami (wizard-nu-uitslag met het vraagnummer).
async function nuUitslag(page, n, fouten, notities) {
  const k = await page.$eval('[data-wz-nu]', b => { const r = b.getBoundingClientRect(); const s = getComputedStyle(b); return { top: r.top, onder: r.bottom, h: innerHeight, zicht: s.visibility, w: r.width }; });
  if (!k.w || k.zicht !== 'visible') fouten.push(`vraag ${n}: "Laat nu al de uitslag zien" staat er niet`);
  else if (k.top < 0 || k.onder > k.h) {
    // Op de telefoon staat de band met de uitweg vast onderin en moet hij in beeld staan; op een laptop staat hij onder Volgende.
    const tekst = `vraag ${n}: "Laat nu al de uitslag zien" staat niet in beeld (${Math.round(k.top)} tot ${Math.round(k.onder)} van ${k.h})`;
    if (page.viewportSize().width < 640) fouten.push(tekst); else notities.push(tekst);
  }
  await page.click('[data-wz-nu]');
  await page.waitForURL(/\/uitslag\/(\?|$)/, { timeout: 15000 });
  const q = new URL(page.url()).searchParams;
  const open = [];
  if (n <= 2 && q.get('geur') !== 'weetniet') open.push('geur');
  if (n <= 3 && q.get('karakter') !== 'weetniet') open.push('karakter');
  if (n <= 4 && q.get('sterkte') !== 'weetniet') open.push('sterkte');
  if (q.get('moment') !== 'weetniet' && !q.get('seizoen')) open.push('moment');
  if (q.has('budget')) open.push('budget (moet open blijven: de bezoeker gaf het niet)');
  if (open.length) fouten.push(`vraag ${n}: na de uitweg staan niet als Weet ik niet: ${open.join(', ')}`);
  const ev = await page.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('__ev') || '[]'); } catch (e) { return []; } });
  if (!ev.some(e => e[0] === 'wizard-nu-uitslag' && e[1] && e[1].vraag === n)) fouten.push(`vraag ${n}: geen Umami-event wizard-nu-uitslag met vraag ${n}`);
  notities.push(`uitweg bij vraag ${n}: ${q.toString()}`);
  // Op de uitslag zegt de samenvatting eerlijk dat er nog geen budget is, en "Wat mag het kosten?" kiest het: een tik zet het in het adres
  // en rekent opnieuw (Umami uitslag-budget), dezelfde tik nog eens haalt het weer weg. Zonder dat de pagina herlaadt.
  try {
    await page.waitForSelector('[data-uk-budget]', { timeout: 15000 });
    await page.evaluate(() => { window.__nietHerladen = true; });
    const zin = await page.$eval('.samenvatting p', e => e.textContent);
    // De budgetrij staat direct onder de samenvatting, dus de samenvatting zegt niets over het budget (dan blijft hij na een tik even hoog),
    // en in de rij is nog niets gekozen.
    const gekozen = await page.$$eval('[data-uk-budget][aria-pressed="true"]', l => l.length);
    if (/budget|maakt niet uit|Tot €/.test(zin) || gekozen) fouten.push(`vraag ${n}: de uitslag zegt "${zin}" (${gekozen} budget gekozen) in plaats van een open budget`);
    await page.click('[data-uk-budget="40"]');
    await page.waitForFunction(() => /budget=40/.test(location.search), null, { timeout: 5000 });
    const na = await page.$eval('[data-uk-budget="40"]', e => e.getAttribute('aria-pressed'));
    if (na !== 'true') fouten.push(`vraag ${n}: na een tik op Tot € 40 staat die knop niet gekozen`);
    if (!(await page.evaluate(() => window.__nietHerladen))) fouten.push(`vraag ${n}: de uitslag herlaadde bij een budgetkeuze`);
    const ev2 = await page.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('__ev') || '[]'); } catch (e) { return []; } });
    if (!ev2.some(e => e[0] === 'uitslag-budget' && e[1] && e[1].budget === 40)) fouten.push(`vraag ${n}: geen Umami-event uitslag-budget met budget 40`);
    await page.click('[data-uk-budget="40"]');
    await page.waitForFunction(() => !/budget=/.test(location.search), null, { timeout: 5000 });
  } catch (e) { fouten.push(`vraag ${n}: het budget op de uitslag werkt niet: ${e.message.split('\n')[0]}`); }
}

async function doorloop(page, z, fouten, notities) {
  const kijk = async (waar) => { const o = await overloop(page); if (o > 1) fouten.push(`horizontale overloop (${o}px) bij ${waar}`); };
  await page.goto(HOST + '/', { waitUntil: 'load' });
  await page.waitForSelector('[data-wz] [data-voor]');
  await kijk('begin');

  // vraag 1
  await page.click(`[data-wz] [data-voor="${z.voor}"]`);
  await stap(page, 2);
  // na het schuiven zet de wizard de focus op de vraagkop: pas daarna typen, anders sluit het zoeklijstje weer
  await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'wz-v2', null, { timeout: 5000 }).catch(() => {});
  await kijk('vraag 2');
  if (z.nu === 2) return nuUitslag(page, 2, fouten, notities);

  // vraag 2: geur
  const g = z.geur;
  if (g.chip) {
    await page.click(`[data-wz-bekend]:not([hidden]) .wz-chip[data-id="${g.chip}"]`);
    await page.waitForSelector('.wz-gekozen');
    // de gekozen naam blijft op zijn plek staan, gevuld (geen verspringende rij)
    const p = await page.$eval(`[data-wz-bekend]:not([hidden]) .wz-chip[data-id="${g.chip}"]`, e => e.getAttribute('aria-pressed') + (e.offsetParent ? '' : ' verborgen'));
    if (p !== 'true') fouten.push('vraag 2: de gekozen bekende naam is niet gemarkeerd (' + p + ')');
  } else if (g.zoek) {
    await page.waitForFunction(() => !document.querySelector('#wz-zoekveld').disabled, null, { timeout: 15000 });
    for (let i = 0; i < g.zoek.length; i++) {
      if (i) await page.waitForTimeout(300);   // het zoekveld sluit zijn lijstje 120 ms na het verlaten
      await page.fill('#wz-zoekveld', g.zoek[i]);
      await page.waitForSelector('#wz-lijst li', { timeout: 5000 });
      await page.click('#wz-lijst li:first-child');
      await page.waitForFunction(n => document.querySelectorAll('.wz-gekozen').length === n, i + 1);
      // de wizard zet de focus op het kruisje van de gekozen geur: pas daarna het volgende zoeken
      await page.waitForFunction(() => document.activeElement && document.activeElement.classList.contains('wz-gekozen-weg'), null, { timeout: 5000 }).catch(() => {});
    }
  } else if (g.weet) {
    await page.click('[data-wz-weet="geur"]');
    if (g.richting) await page.click(`.wz-richting[data-richting="${g.richting}"]`);
  }
  await kijk('vraag 2 ingevuld');
  await klaarVoorVerder(page); await page.click('[data-wz-verder]');
  await stap(page, 3);

  // vraag 3: karakter
  if (z.karakter === 'weet') await page.click('[data-wz-weet="karakter"]');
  else for (const k of z.karakter) await page.click(`[data-karakter="${k}"]`);
  await kijk('vraag 3');
  await klaarVoorVerder(page);
  if (z.nu === 3) return nuUitslag(page, 3, fouten, notities);

  // vraag 4: sterkte. Bij de terugknop-test eerst een vraag terug en weer vooruit.
  await page.click('[data-wz-verder]');
  await stap(page, 4);
  if (z.terugknop) {
    await page.click('.wz-terug');
    await stap(page, 3);
    const nog = await page.$$eval('[data-karakter][aria-pressed="true"]', l => l.length);
    if (nog !== (z.karakter === 'weet' ? 0 : z.karakter.length)) fouten.push(`terugknop: karakters niet bewaard (${nog})`);
    else notities.push('terugknop (Terug in het venster): vraag 3 bewaard');
    await klaarVoorVerder(page); await page.click('[data-wz-verder]');
    await stap(page, 4);
  }
  await kijk('vraag 4');
  if (z.nu === 4) return nuUitslag(page, 4, fouten, notities);
  // Kiezen, dan zelf Volgende: de keuzehulp gaat (behalve bij vraag 1) nooit vanzelf door. Eerst een andere sterkte kiezen
  // en dan van gedachten veranderen: de laatste keuze telt en is gemarkeerd.
  if (await page.$eval('[data-wz-verder]', b => b.getAttribute('aria-disabled')) !== 'true') fouten.push('vraag 4: Volgende staat aan zonder keuze');
  const anders = z.sterkte === 'subtiel' ? 'opvallend' : 'subtiel';
  await page.click(`[data-sterkte="${anders}"]`);
  await page.waitForTimeout(600);
  if (await page.$eval('[data-wz]', a => a.dataset.stap) !== '4') fouten.push('vraag 4: de keuzehulp ging vanzelf door na een keuze');
  await page.click(z.sterkte === 'weet' ? '[data-wz-weet="sterkte"]' : `[data-sterkte="${z.sterkte}"]`);
  const aan = await page.$$eval('[data-sterkte][aria-pressed="true"], [data-wz-weet="sterkte"][aria-pressed="true"]', l => l.map(e => e.dataset.sterkte || 'weet'));
  if (aan.length !== 1 || aan[0] !== z.sterkte) fouten.push('vraag 4: gemarkeerd is ' + aan.join(',') + ' in plaats van ' + z.sterkte);
  await klaarVoorVerder(page); await page.click('[data-wz-verder]');
  await stap(page, 5);

  // vraag 5: moment en seizoen
  if (z.moment === 'weet') await page.click('[data-wz-weet="moment"]');
  else {
    for (const m of z.moment) await page.click(`[data-moment="${m}"]`);
    for (const s of z.seizoen) await page.click(`[data-seizoen="${s}"]`);
  }
  await kijk('vraag 5');
  if (z.nu === 5) return nuUitslag(page, 5, fouten, notities);
  if (z.browserTerug) {
    await page.goBack();
    await stap(page, 4);
    const gekozen = await page.$eval(`[data-sterkte="${z.sterkte}"]`, e => e.getAttribute('aria-pressed'));
    if (gekozen !== 'true') fouten.push('browserknop terug: sterkte niet bewaard');
    else notities.push('terugknop van de browser: vraag 4 bewaard');
    await page.goForward();   // vooruit: het adres van vraag 5 bevat het moment nog
    await stap(page, 5);
    const bewaard = await page.$$eval('[data-moment][aria-pressed="true"]', l => l.length);
    if (bewaard !== z.moment.length) fouten.push('browserknop terug: moment niet bewaard');
  }
  await klaarVoorVerder(page); await page.click('[data-wz-verder]');
  await stap(page, 6);

  // vraag 6: budget
  const k = await page.$(`.wz-budget[data-budget="${z.budget}"]`);
  if (!k) throw new Error('budgetknop ontbreekt: ' + z.budget);
  notities.push('budget: ' + (await k.getAttribute('data-budget')));
  await k.click();
  await kijk('vraag 6');
  await klaarVoorVerder(page);
  await page.click('[data-wz-verder]');
  // het rekenmoment met timers: wachten op de uitslag
  await page.waitForURL(/\/uitslag\/(\?|$)/, { timeout: 40000 });
}

const SCHADE = [
  [/%/, 'teken %'],
  [/\bpunten\b|\bpunt\b/i, 'het woord punt(en)'],
  [/\bundefined\b/, 'undefined'],
  [/\bNaN\b/, 'NaN'],
  [/\bnull\b/i, 'null']
];

async function leesUitslag(page) {
  await page.waitForSelector('h1.keus-naam', { timeout: 20000 });
  return page.evaluate(() => {
    const naam = (document.querySelector('h1.keus-naam') || {}).textContent || '';
    const prijs = (document.querySelector('.keus-koop .prijs') || {}).textContent || '';
    const knop = document.querySelector('.keus-koop a[data-maat-knop]');
    return {
      naam: naam.trim(), prijs: prijs.trim().replace(/\s+/g, ' '),
      koopHref: knop ? knop.getAttribute('href') : null, koopTekst: knop ? knop.textContent.trim() : '',
      tekst: document.body.innerText, pad: location.pathname, query: location.search,
      overloop: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth
    };
  });
}

async function controleer(browser, vpNaam, z, nr, rapport) {
  const res = { vp: vpNaam, nr, zoekopdracht: z.naam, fouten: [], notities: [] };
  const ctx = await browser.newContext({ ...VPS[vpNaam], locale: 'nl-NL' });
  // De echte teller niet laden (niets naar buiten); een nepteller bewaart de events in sessionStorage, zodat we ze na het wisselen
  // van pagina nog kunnen lezen.
  await ctx.route(/umami/, r => r.abort());
  await ctx.addInitScript(() => {
    window.umami = { track(n, d) { try { const l = JSON.parse(sessionStorage.getItem('__ev') || '[]'); l.push([n, d || null]); sessionStorage.setItem('__ev', JSON.stringify(l)); } catch (e) { /* stil */ } } };
  });
  const page = await ctx.newPage();
  const logs = [];
  luister(page, logs);
  try {
    await doorloop(page, z, res.fouten, res.notities);
    const u = await leesUitslag(page);
    res.url = page.url(); res.eerste = { naam: u.naam, prijs: u.prijs, koopHref: u.koopHref };
    if (u.pad !== '/uitslag/') res.fouten.push('pad is ' + u.pad);
    if (!u.naam) res.fouten.push('geen naam bij de eerste keuze');
    if (!/€\s?\d/.test(u.prijs)) res.fouten.push('geen prijs: "' + u.prijs + '"');
    if (!u.koopHref || !/^https?:\/\//.test(u.koopHref)) res.fouten.push('geen koopknop met link');
    if (u.koopHref && !/awin1\.com/.test(u.koopHref)) res.notities.push('koopknop wijst niet naar awin1.com');
    for (const [re, naam] of SCHADE) { const m = re.exec(u.tekst); if (m) res.fouten.push(`zichtbare tekst bevat ${naam}: "${u.tekst.slice(Math.max(0, m.index - 30), m.index + 30).replace(/\s+/g, ' ')}"`); }
    if (u.overloop > 1) res.fouten.push(`horizontale overloop op de uitslag (${u.overloop}px)`);
    await page.waitForTimeout(400);
    const beeld = `${vpNaam}-${String(nr).padStart(2, '0')}-${z.naam}.png`;
    await page.screenshot({ path: path.join(OUT, beeld), fullPage: true, scale: 'css' });
    res.schermbeeld = beeld;

    // dezelfde link opnieuw openen geeft dezelfde eerste keuze
    const p2 = await ctx.newPage(); luister(p2, logs);
    await p2.goto(res.url, { waitUntil: 'load' });
    const u2 = await leesUitslag(p2);
    if (u2.naam !== u.naam) res.fouten.push(`link opnieuw geopend geeft andere eerste keuze: "${u2.naam}" in plaats van "${u.naam}"`);
    if (u2.prijs !== u.prijs) res.fouten.push(`link opnieuw geopend geeft andere prijs: "${u2.prijs}" in plaats van "${u.prijs}"`);
    await p2.close();
  } catch (e) {
    res.fouten.push('afgebroken: ' + String(e.message).split('\n')[0]);
    try { await page.screenshot({ path: path.join(OUT, `FOUT-${vpNaam}-${String(nr).padStart(2, '0')}-${z.naam}.png`), fullPage: true, scale: 'css' }); } catch (e2) { /* stil */ }
  }
  res.console = logs;
  logs.forEach(l => res.fouten.push(l));
  await ctx.close();
  rapport.resultaten.push(res);
  console.log(`${res.fouten.length ? 'FOUT' : 'ok  '} ${vpNaam.padEnd(8)} ${String(nr).padStart(2)} ${z.naam}  ->  ${res.eerste ? res.eerste.naam + ' (' + res.eerste.prijs + ')' : '-'}`);
  res.fouten.forEach(f => console.log('       - ' + f));
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer();
  let browser, fouten = 0;
  const rapport = { datum: new Date().toISOString(), chrome: EXE, poort: PORT, resultaten: [] };
  try {
    browser = await chromium.launch({ executablePath: EXE, headless: true });
    for (const vp of Object.keys(VPS)) {
      for (let i = 0; i < ZOEKEN.length; i++) await controleer(browser, vp, ZOEKEN[i], i + 1, rapport);
    }
  } finally {
    if (browser) await browser.close();
    if (server) server.kill();
  }
  fouten = rapport.resultaten.reduce((n, r) => n + r.fouten.length, 0);
  const mislukt = rapport.resultaten.filter(r => r.fouten.length).length;
  rapport.samenvatting = { zoekopdrachten: ZOEKEN.length, controles: rapport.resultaten.length, mislukt, fouten };
  fs.writeFileSync(path.join(OUT, 'rapport.json'), JSON.stringify(rapport, null, 1));
  console.log(`\n${rapport.resultaten.length} controles (${ZOEKEN.length} zoekopdrachten op telefoon en desktop), ${mislukt} met fouten, ${fouten} fouten. Uitvoer: ${OUT}`);
  process.exit(fouten ? 1 : 0);
})().catch(e => { console.error('FOUT', e.message); process.exit(1); });
