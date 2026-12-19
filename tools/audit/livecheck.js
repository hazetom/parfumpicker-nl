// Korte controle van een live adres: Home laadt, de keuzehulp start, een uitslag laadt, de deelafbeelding,
// robots.txt en sitemap.xml zijn bereikbaar.
// Gebruik: node tools/audit/livecheck.js [adres] [pad-naar-chrome.exe]
// Standaard https://parfumpicker.nl. Chrome: tweede argument, CHROME, of C:/Program Files/Google/Chrome/Application/chrome.exe.
// Exit-code 1 bij fouten.
'use strict';
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright-core'));
const BASIS = (process.argv[2] || 'https://parfumpicker.nl').replace(/\/+$/, '');
const EXE = process.argv[3] || process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const VRAAG = 'voor=haar&geur=lancome-la-vie-est-belle&karakter=elegant,verfijnd&sterkte=gemiddeld&moment=avond&seizoen=herfst_winter&budget=geen';
const uitslag = [];
let fouten = 0;
const meld = (ok, tekst) => { if (!ok) fouten++; console.log((ok ? 'ok   ' : 'FOUT ') + tekst); };

async function haal(pad, vorm) {
  try {
    const r = await fetch(BASIS + pad, { redirect: 'follow' });
    const buf = Buffer.from(await r.arrayBuffer());
    return { status: r.status, type: r.headers.get('content-type') || '', bytes: buf.length, tekst: vorm === 'tekst' ? buf.toString('utf8') : '' };
  } catch (e) { return { status: 0, type: '', bytes: 0, tekst: '', fout: e.message }; }
}

(async () => {
  console.log('Controle van ' + BASIS);
  const browser = await chromium.launch({ executablePath: EXE, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const logs = [];
  page.on('pageerror', e => logs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') logs.push('console: ' + m.text()); });
  try {
    // Home
    const r = await page.goto(BASIS + '/', { waitUntil: 'load' });
    meld(r && r.status() === 200, 'Home laadt (HTTP ' + (r && r.status()) + ', titel "' + (await page.title()) + '")');
    const og = await page.$eval('meta[property="og:image"]', e => e.content).catch(() => '');
    meld(/\/assets\/img\/deel\.jpg$/.test(og), 'og:image staat op de pagina: ' + (og || 'ontbreekt'));
    // keuzehulp start
    await page.waitForSelector('[data-wz] [data-voor]', { timeout: 15000 });
    await page.click('[data-wz] [data-voor="haar"]');
    const gestart = await page.waitForFunction(() => document.querySelector('[data-wz]').dataset.stap === '2', null, { timeout: 15000 }).then(() => true, () => false);
    meld(gestart, 'De keuzehulp start (vraag 2 verschijnt na een keuze op vraag 1)');
    // een uitslag
    await page.goto(BASIS + '/uitslag/?' + VRAAG, { waitUntil: 'load' });
    const gevonden = await page.waitForSelector('h1.keus-naam', { timeout: 20000 }).then(() => true, () => false);
    const naam = gevonden ? (await page.$eval('h1.keus-naam', e => e.textContent.trim())) : '';
    const koop = gevonden ? await page.$eval('.keus-koop a[data-maat-knop]', e => e.getAttribute('href')).catch(() => null) : null;
    meld(gevonden && !!naam && !!koop, 'Uitslag toont een eerste keuze met koopknop' + (naam ? ': ' + naam : ''));
    // deelafbeelding, robots, sitemap
    const deel = await haal('/assets/img/deel.jpg');
    meld(deel.status === 200 && /image\/jpeg/.test(deel.type) && deel.bytes > 10000, 'Deelafbeelding bereikbaar (HTTP ' + deel.status + ', ' + deel.type + ', ' + Math.round(deel.bytes / 1024) + ' KB)');
    const rob = await haal('/robots.txt', 'tekst');
    meld(rob.status === 200 && /Sitemap:/i.test(rob.tekst), 'robots.txt bereikbaar (HTTP ' + rob.status + ')');
    const sm = await haal('/sitemap.xml', 'tekst');
    const n = (sm.tekst.match(/<loc>/g) || []).length;
    meld(sm.status === 200 && n > 10, 'sitemap.xml bereikbaar (HTTP ' + sm.status + ', ' + n + ' adressen)');
    meld(!/\/uitslag\//.test(sm.tekst), 'sitemap.xml bevat /uitslag/ niet');
    meld(logs.length === 0, 'Geen consolefouten' + (logs.length ? ': ' + logs.slice(0, 3).join(' | ') : ''));
  } catch (e) {
    meld(false, 'afgebroken: ' + String(e.message).split('\n')[0]);
  }
  await browser.close();
  console.log(fouten ? fouten + ' fout(en).' : 'Alles in orde.');
  process.exit(fouten ? 1 : 0);
})().catch(e => { console.error('FOUT', e.message); process.exit(1); });
