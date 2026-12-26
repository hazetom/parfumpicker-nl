/* Het seizoensblok tussen twee bouwen in (inhoud/seizoen.md, main.js): opent de gebouwde site met een nagebootste datum van de bezoeker
   en kijkt welk blok zichtbaar is op Home, bij Lijstjes en in het menu op de telefoon.
   Gebruik: node tools/audit/seizoenblok-check.js [poort] [pad-naar-chrome]. Bouw eerst de site (python3 build.py, of PP_VANDAAG=2026-12-26 python3 build.py).
   Verwacht dat dist/ gebouwd is op 2026-12-26 (winterblok eerst, Valentijn verborgen). Start zelf een server, geeft exit-code 1 bij fouten.
   Bekijkt: 26 dec 2026 (winter), 3 jan 2027 (nog winter), 4 jan 2027 (Valentijn), 15 feb 2027 (reserveblok), 1 dec 2026 (voor de bouw: eerste blok blijft). */
'use strict';
const path = require('path');
const { spawn } = require('child_process');
let chromium;
try { ({ chromium } = require('playwright-core')); } catch (e) { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright-core'))); }
const ROOT = path.join(__dirname, '..', '..');
const PORT = process.argv[2] || '4197';
const CHROME = process.argv[3] || process.env.CHROME || '/usr/bin/google-chrome';
const U = 'http://127.0.0.1:' + PORT;
let mis = 0;
const check = (naam, waar, extra) => { if (!waar) { mis++; console.log('MIS:', naam, extra === undefined ? '' : JSON.stringify(extra)); } };

// datum (middag lokale tijd van de browser), verwacht: kop op Home, kop bovenaan Lijstjes, menu
const GEVALLEN = [
  ['2026-12-01', 'Warme geuren voor de rest van de winter'],
  ['2026-12-26', 'Warme geuren voor de rest van de winter'],
  ['2027-01-03', 'Warme geuren voor de rest van de winter'],
  ['2027-01-04', 'Parfum voor Valentijnsdag'],
  ['2027-02-14', 'Parfum voor Valentijnsdag'],
  ['2027-02-15', 'Lijstjes om uit te kiezen'],
];
const zichtbaar = (p, sel) => p.$$eval(sel, (els) => els.filter((e) => e.offsetParent !== null).map((e) => e.textContent.replace(/\s+/g, ' ').trim()));

(async () => {
  const server = spawn('python3', ['-m', 'http.server', PORT, '--bind', '127.0.0.1', '--directory', path.join(ROOT, 'dist')], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 1200));
  const b = await chromium.launch({ executablePath: CHROME });
  try {
    for (const [dag, kop] of GEVALLEN) {
      const c = await b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
      const p = await c.newPage();
      await p.clock.setFixedTime(new Date(dag + 'T12:00:00'));
      await p.goto(U + '/');
      const home = await zichtbaar(p, 'section.cadeaus h2');
      check(`${dag} Home toont precies één blok`, home.length === 1, home);
      check(`${dag} Home: ${kop}`, home[0] === kop, home);
      await p.click('.menu-open, [aria-controls="menu-scherm"]').catch(() => {});
      const menu = await zichtbaar(p, '.menu-uitgelicht');
      check(`${dag} menu toont precies één blok`, menu.length === 1, menu);
      check(`${dag} menu: ${kop}`, menu[0] && menu[0].startsWith(kop), menu);
      await p.goto(U + '/lijstjes/');
      const nu = await zichtbaar(p, 'section.lo-nu h2');
      check(`${dag} Lijstjes toont precies één blok`, nu.length === 1, nu);
      check(`${dag} Lijstjes: ${kop}`, nu[0] === kop, nu);
      // elk bestaand lijstje (alle kaartjes in de groepen) staat precies één keer zichtbaar, en er is geen lege groep
      const alle = await p.$$eval('.lo-groep .lijstjes a', (els) => [...new Set(els.map((a) => a.href))]);
      const hrefs = await p.$$eval('main a.lijstje, .lo-nu a.lijstje, .lo-groep a.lijstje', (els) => [...new Set(els)].filter((e) => e.offsetParent !== null).map((e) => e.href));
      check(`${dag} Lijstjes: er zijn lijstjes`, alle.length > 3, alle.length);
      const telling = alle.map((h) => [h, hrefs.filter((x) => x === h).length]);
      check(`${dag} Lijstjes: elk lijstje precies één keer zichtbaar`, telling.every((t) => t[1] === 1), telling.filter((t) => t[1] !== 1));
      check(`${dag} Lijstjes: geen zichtbaar kaartje dat niet bestaat`, hrefs.every((h) => alle.indexOf(h) > -1), hrefs.filter((h) => alle.indexOf(h) < 0));
      const groepen = await p.$$eval('.lo-groep', (els) => els.filter((e) => e.offsetParent !== null).map((g) => ({ kop: (g.querySelector('h2') || {}).textContent, zichtbaar: [...g.querySelectorAll('.lijstjes li')].filter((li) => li.offsetParent !== null).length })));
      check(`${dag} Lijstjes: geen lege groep`, groepen.every((g) => g.zichtbaar > 0), groepen.filter((g) => !g.zichtbaar));
      await c.close();
    }
    // Zonder JavaScript: het blok van de bouw.
    const c = await b.newContext({ javaScriptEnabled: false });
    const p = await c.newPage();
    await p.goto(U + '/');
    const zonder = await zichtbaar(p, 'section.cadeaus h2');
    check('zonder JavaScript: het blok van de bouw', zonder.length === 1 && zonder[0] === GEVALLEN[1][1], zonder);
    // Verborgen blokken laden hun foto niet (lazy in display:none).
    const c2 = await b.newContext({ viewport: { width: 390, height: 800 } });
    const p2 = await c2.newPage();
    await p2.clock.setFixedTime(new Date('2026-12-26T12:00:00'));
    const aangevraagd = [];
    p2.on('request', (r) => { if (/\/assets\/foto\//.test(r.url())) aangevraagd.push(r.url()); });
    await p2.goto(U + '/');
    await p2.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await p2.waitForTimeout(800);
    // Dezelfde foto kan elders zichtbaar staan (bij een gids of een ander blok); daarom kijken we alleen naar plaatjes die nergens zichtbaar zijn.
    const alleen = await p2.evaluate(() => {
      const uit = (els) => els.flatMap((i) => [i.getAttribute('src')].concat((i.getAttribute('srcset') || '').split(',').map((s) => s.trim().split(' ')[0])));
      const zichtbaar = new Set(uit([...document.querySelectorAll('img')].filter((i) => !i.closest('[hidden]'))));
      return uit([...document.querySelectorAll('[data-seizoen][hidden] img, [data-seizoen-terug][hidden] img')]).filter((u) => u && !zichtbaar.has(u));
    });
    check('er zijn verborgen foto\'s', alleen.length > 0, alleen.length);
    const geladen = aangevraagd.filter((u) => alleen.some((a) => u.endsWith('/' + a)));
    check('verborgen blokken laden hun foto niet', geladen.length === 0, geladen);
  } finally {
    await b.close();
    server.kill();
  }
  console.log(mis ? `${mis} fout(en)` : 'seizoensblok: alles goed');
  process.exit(mis ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
