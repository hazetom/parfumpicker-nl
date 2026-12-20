/* Controle van het zoekveld in een echte browser (kop, loep, menuscherm op de telefoon, 404, zonder JavaScript, bij een fout).
   Gebruik: node tools/audit/zoek-check.js <uitvoermap> [poort] [pad-naar-chrome.exe]. Bouw eerst de site (python build.py).
   Start zelf een server op de poort (standaard 4196), schrijft schermbeelden zoek-*.png in de uitvoermap en geeft exit-code 1 bij fouten.
   playwright-core: uit node_modules in de repo, of via NODE_PATH. */
'use strict';
const path = require('path');
const { spawn } = require('child_process');
let chromium;
try { ({ chromium } = require('playwright-core')); } catch (e) { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright-core'))); }
const fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const PORT = process.argv[3] || '4196';
const U = 'http://127.0.0.1:' + PORT;
const OUT = (process.argv[2] || path.join(ROOT, 'dist-schermbeelden')).replace(/\\/g, '/').replace(/\/?$/, '/');
const CHROME = process.argv[4] || process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
fs.mkdirSync(OUT, { recursive: true });
let ok = 0, mis = 0;
const check = (naam, waar, extra) => { if (waar) { ok++; } else { mis++; console.log('MIS:', naam, extra === undefined ? '' : JSON.stringify(extra)); } };
const fouten = [];
let o;
async function nieuw(b, w, h, opties = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h || 800 }, hasTouch: w < 900, isMobile: w < 900, ...opties });
  const p = await c.newPage();
  p.on('console', m => { if (m.type() === 'error' && !/iciparisxl|Failed to load resource/.test(m.text())) fouten.push(`${w}: console: ${m.text()}`); });
  p.on('pageerror', e => fouten.push(`${w}: pageerror: ${e.message}`));
  await p.addInitScript(() => { window.__tel = []; window.umami = { track: (n, e) => window.__tel.push([n, e]) }; });
  return { c, p };
}
const opties = p => p.$$eval('.zoek:not([style*="none"]) .zoek-optie', els => els.filter(e => e.offsetParent).map(e => e.textContent.replace(/\s+/g, ' ').trim()));
let server;
(async () => {
  server = spawn('python', ['-m', 'http.server', PORT, '--bind', '127.0.0.1', '--directory', path.join(ROOT, 'dist')], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ executablePath: CHROME });

  // ---- desktop 1280: kop ----
  {
    const { c, p } = await nieuw(b, 1280);
    await p.goto(U + '/');
    const veld = p.locator('.zoek-kop .zoek-invoer');
    check('veld zichtbaar op 1280', await veld.isVisible());
    check('loep verborgen op 1280', !(await p.locator('.loep').isVisible()));
    check('veld breedte ~220', Math.abs((await veld.boundingBox()).width - 220) < 3, (await veld.boundingBox()).width);
    // pas laden bij aanraken
    let geladen = false; p.on('request', r => { if (/zoek\.json/.test(r.url())) geladen = true; });
    await p.waitForTimeout(500);
    check('zoek.json nog niet geladen', !geladen);
    await veld.click();
    await p.waitForTimeout(400);
    check('zoek.json geladen na focus', geladen);
    await p.keyboard.type('sauvage');
    await p.waitForTimeout(500);
    o = await opties(p);
    check('sauvage: 6 parfums', o.length === 6, o);
    check('combobox expanded', (await veld.getAttribute('aria-expanded')) === 'true');
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
    const act = await veld.getAttribute('aria-activedescendant');
    check('activedescendant gezet', !!act);
    check('tweede aria-selected', await p.locator('#' + act).getAttribute('aria-selected') === 'true');
    check('actief is optie 2', (await p.locator('.zoek-kop .zoek-optie').nth(1).getAttribute('id')) === act);
    await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp');
    check('terug naar veld', !(await veld.getAttribute('aria-activedescendant')));
    await p.keyboard.press('Escape');
    check('esc sluit lijst', (await veld.getAttribute('aria-expanded')) === 'false' && (await p.locator('.zoek-kop .zoek-paneel').isHidden()));
    check('tekst blijft na eerste esc', (await veld.inputValue()) === 'sauvage');
    await p.keyboard.press('Escape');
    check('tweede esc wist', (await veld.inputValue()) === '');
    await p.keyboard.type('acqua di gio');
    await p.waitForTimeout(500);
    o = await opties(p);
    check('acqua di gio eerste is Acqua di Giò', /^Acqua di Giò/.test(o[0] || ''), o[0]);
    await p.screenshot({ path: OUT + 'zoek-acquadigio-1280.png' });
    await p.keyboard.press('ArrowDown');
    await Promise.all([p.waitForURL(/\/parfums\//), p.keyboard.press('Enter')]);
    check('enter navigeert naar parfum', /\/parfums\/armani-acqua-di-gio\/$/.test(p.url()), p.url());
    const tel = await p.evaluate(() => window.__tel);
    // (nieuwe pagina: teller is gereset, dus tellen we op de vorige pagina via sessionStorage niet; controleer apart)
    await c.close();
  }
  // ---- meten: soort, nooit de term ----
  {
    const { c, p } = await nieuw(b, 1280);
    await p.goto(U + '/');
    await p.route('**/parfums/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }));
    await p.route('**/gidsen/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }));
    await p.route('**/lijstjes/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }));
    const veld = p.locator('.zoek-kop .zoek-invoer');
    await veld.click(); await p.keyboard.type('sauvage'); await p.waitForTimeout(500);
    await p.evaluate(() => { document.addEventListener('click', e => { if (e.target.closest('.zoek-optie')) e.preventDefault(); }, true); });
    await p.locator('.zoek-kop .zoek-optie').first().click();
    let tel = await p.evaluate(() => window.__tel);
    check('event parfum, met het woord', JSON.stringify(tel.filter(x => x[0] === 'zoek-gekozen')) === JSON.stringify([['zoek-gekozen', { soort: 'parfum', zoekwoord: 'sauvage' }]]), tel);
    await veld.fill(''); await veld.type('dior'); await p.waitForTimeout(500);
    o = await opties(p);
    const merkrij = p.locator('.zoek-kop .zoek-optie--merk');
    check('dior: merkregel', (await merkrij.count()) === 1, o);
    check('dior: merkregel tekst', /^Alle geuren van Dior\d+ geuren$/.test(await merkrij.textContent()), await merkrij.textContent());
    await p.screenshot({ path: OUT + 'zoek-dior-1280.png' });
    await merkrij.click();
    await p.waitForTimeout(200);
    const n = await p.locator('.zoek-kop .zoek-optie').count();
    check('merk klapt alle geuren uit', n > 6, n);
    check('nog op dezelfde pagina', p.url() === U + '/');
    tel = await p.evaluate(() => window.__tel);
    check('event merk', tel.some(x => x[0] === 'zoek-gekozen' && x[1].soort === 'merk'), tel);
    await p.screenshot({ path: OUT + 'zoek-dior-alle-1280.png' });
    await veld.fill(''); await veld.type('winter'); await p.waitForTimeout(500);
    const g = p.locator('.zoek-kop .zoek-optie--gids, .zoek-kop .zoek-optie--tip');   // winter: de lijstjes staan als regel bovenaan
    check('winter: gids of lijstje', (await g.count()) >= 1);
    if (await g.count()) { await g.first().click(); tel = await p.evaluate(() => window.__tel); check('event lijstje/gids/tip', /^(lijstje|gids|tip)$/.test(tel.filter(x => x[0] === 'zoek-gekozen').pop()[1].soort), tel); }
    check('zoekresultaten tellen niet ook als menuklik', !(await p.evaluate(() => window.__tel)).some(x => x[0] === 'menu'));   // sinds 20-12-2026 gaat het woord wel mee (Tom: zoveel mogelijk meten)
    await c.close();
  }
  // ---- leeg en tikfout ----
  {
    const { c, p } = await nieuw(b, 1280);
    await p.goto(U + '/');
    const veld = p.locator('.zoek-kop .zoek-invoer');
    await veld.click(); await p.keyboard.type('xyz'); await p.waitForTimeout(600);
    let t = await p.locator('.zoek-kop .zoek-leeg').textContent();
    check('xyz: geen parfum gevonden', /Geen parfum gevonden met ‘xyz’\. Kijk of het anders gespeld wordt, of laat de keuzehulp zoeken\./.test(t), t);
    check('xyz: geen bedoel je', (await p.locator('.zoek-kop .zoek-bedoel').count()) === 0);
    check('xyz: live gebied', /Geen parfum gevonden/.test(await p.locator('.zoek-kop .zoek-status').textContent()));
    check('xyz: expanded false', (await veld.getAttribute('aria-expanded')) === 'false');
    await p.screenshot({ path: OUT + 'zoek-xyz-1280.png' });
    await veld.fill(''); await veld.type('chanle'); await p.waitForTimeout(600);
    t = await p.locator('.zoek-kop .zoek-leeg').textContent();
    check('chanle: bedoel je Chanel', /^Bedoel je Chanel\?/.test(t), t);
    await p.screenshot({ path: OUT + 'zoek-chanle-1280.png' });
    await p.locator('.zoek-kop .zoek-bedoel-knop').click(); await p.waitForTimeout(400);
    check('bedoel je vult merk', (await veld.inputValue()) === 'Chanel');
    check('chanel geeft resultaten', (await p.locator('.zoek-kop .zoek-optie').count()) > 0);
    // 1 teken: niets
    await veld.fill('d'); await p.waitForTimeout(300);
    check('1 teken: lijst dicht', await p.locator('.zoek-kop .zoek-paneel').isHidden());
    // apostrof
    await veld.fill('terre dhermes'); await p.waitForTimeout(400);
    o = await opties(p);
    check('terre dhermes', /^Terre d'Hermès/.test(o[0] || ''), o[0]);
    // wis-knop
    check('wisknop zichtbaar', await p.locator('.zoek-kop .zoek-wis').isVisible());
    await p.locator('.zoek-kop .zoek-wis').click();
    check('wisknop wist en focus', (await veld.inputValue()) === '' && await veld.evaluate(e => e === document.activeElement));
    // html-injectie
    await veld.fill('<img src=x onerror=alert(1)>'); await p.waitForTimeout(400);
    check('geen injectie', (await p.locator('.zoek-kop .zoek-leeg img').count()) === 0);
    await c.close();
  }
  // ---- zoeken op woorden: smaak, persoon, gelegenheid, België, budget ----
  {
    const { c, p } = await nieuw(b, 1280);
    await p.goto(U + '/');
    const veld = p.locator('.zoek-kop .zoek-invoer');
    await veld.click(); await p.waitForTimeout(300);
    const tips = async () => p.$$eval('.zoek-kop .zoek-optie--tip', els => els.map(e => ({ naam: e.querySelector('.zoek-naam').textContent, href: e.href })));
    const woorden = {   // woord: stuk van het adres dat in de eerste regel moet staan
      vanille: '/voor-haar/?richting=warm', zoet: '/voor-haar/?richting=warm', fris: '/voor-haar/?richting=fris', bloemig: '/voor-haar/?richting=bloemig',
      houtig: '/voor-haar/?richting=houtig', citrus: '/voor-haar/?richting=fris', musk: '/lijstjes/zachte-geuren-voor-kantoor/',
      moeder: '/voor-haar/#sit-moeder', schoonmoeder: '/voor-haar/#sit-moeder', oma: '/voor-haar/#sit-moeder', vader: '/voor-hem/#sit-vader',
      vriendin: '/voor-haar/#sit-partner', vriend: '/voor-hem/#sit-partner', collega: '/#sit-collega',
      valentijn: '/lijstjes/valentijn-voor-haar/', kerst: '/lijstjes/warme-wintergeuren-voor-haar/', kantoor: '/lijstjes/zachte-geuren-voor-kantoor/',
      winter: '/lijstjes/warme-wintergeuren-voor-haar/', zomer: 'seizoen=lente_zomer', 'belgië': '/faq/#belgie', belgie: '/faq/#belgie', vlaanderen: '/faq/#belgie',
      goedkoop: '/lijstjes/parfum-tot-50-euro/', 'tot 50': '/lijstjes/parfum-tot-50-euro/', 'onder 50': '/lijstjes/parfum-tot-50-euro/'
    };
    for (const [w, deel] of Object.entries(woorden)) {
      await veld.fill(w); await p.waitForTimeout(250);
      const t = await tips();
      check(`woord ${w}: regel met link`, t.length > 0 && t[0].href.includes(deel), t);
      check(`woord ${w}: de tip staat bovenaan`, (await p.locator('.zoek-kop .zoek-optie').first().getAttribute('data-soort')) === 'tip');
      check(`woord ${w}: nooit "Bedoel je"`, (await p.locator('.zoek-kop .zoek-bedoel').count()) === 0);
    }
    // vanille: eerst de tip, dan geuren die je kunt bestellen
    await veld.fill('vanille'); await p.waitForTimeout(400);
    const koppen = await p.$$eval('.zoek-kop .zoek-groepkop', e => e.map(x => x.textContent));
    check('vanille: groepen Snel naar, Parfums, Geuren met', koppen[0] === 'Snel naar' && koppen.some(k => /^Geuren met .vanille.$/.test(k)), koppen);
    const prijzen = await p.$$eval('.zoek-kop .zoek-groep', gs => {
      const g = gs.find(x => /^Geuren met/.test(x.querySelector('.zoek-groepkop').textContent));
      return g ? Array.from(g.querySelectorAll('.zoek-optie')).map(x => (x.querySelector('.zoek-prijs') || {}).textContent || '') : [];
    });
    check('vanille: geuren met vanille zijn allemaal te bestellen (hebben een prijs)', prijzen.length > 1 && prijzen.every(x => /\d/.test(x) && !/niet te koop/.test(x)), prijzen);
    await p.screenshot({ path: OUT + 'zoek-vanille-1280.png' });
    // hele regel is te bedienen met het toetsenbord: pijl omlaag kiest de tip, Enter gaat ernaartoe
    await veld.fill('belgie'); await p.waitForTimeout(300);
    await p.keyboard.press('ArrowDown');
    check('belgie: tip te kiezen met pijltje', (await p.locator('.zoek-kop .zoek-optie--tip[aria-selected="true"]').count()) === 1);
    await p.screenshot({ path: OUT + 'zoek-belgie-1280.png' });
    await Promise.all([p.waitForURL(/\/faq\/#belgie$/), p.keyboard.press('Enter')]);
    await p.waitForTimeout(600);
    check('belgie: de vraag staat open', await p.locator('#belgie').evaluate(e => e.open === true || e.hasAttribute('open')));
    const bb = await p.locator('#belgie').boundingBox();
    check('belgie: de vraag staat in beeld', bb && bb.y >= 0 && bb.y < 700, bb);
    await c.close();
  }
  // woorden: wat we tellen en wat niet
  {
    const { c, p } = await nieuw(b, 1280);
    await p.goto(U + '/');
    await p.route(/\/(voor-haar|voor-hem|faq|lijstjes|gidsen|parfums)\//, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }));
    const veld = p.locator('.zoek-kop .zoek-invoer');
    await veld.click(); await p.waitForTimeout(300);
    await veld.fill('moeder'); await p.waitForTimeout(300);
    await p.evaluate(() => document.addEventListener('click', e => { if (e.target.closest('.zoek-optie')) e.preventDefault(); }, true));
    await p.locator('.zoek-kop .zoek-optie--tip').first().click();
    let tel = await p.evaluate(() => window.__tel);
    // Sinds 20-12-2026 (Tom: zoveel mogelijk meten) gaat het woord mee: eerst het wachtende zoekwoord, dan zoek-gekozen met het woord.
    check('tip kiezen: zoekwoord en zoek-gekozen soort tip, met het woord',
      tel.length === 2 && tel[0][0] === 'zoekwoord' && tel[0][1].zoekwoord === 'moeder' && tel[0][1].resultaten > 0 && tel[0][1].plek === 'kop' &&
      JSON.stringify(tel[1]) === JSON.stringify(['zoek-gekozen', { soort: 'tip', zoekwoord: 'moeder' }]), tel);
    // niets gevonden: pas na een korte stilte, het woord klein en hooguit 40 tekens
    await p.evaluate(() => { window.__tel.length = 0; });
    await veld.fill(''); await veld.type('Qxzv'); await p.waitForTimeout(400);
    tel = await p.evaluate(() => window.__tel);
    check('zoekwoord: nog niet bij elke letter', tel.length === 0, tel);
    await p.waitForTimeout(1800);
    tel = await p.evaluate(() => window.__tel);
    check('niets gevonden: zoekwoord met 0 resultaten en zoek-geen-resultaat, kleine letters',
      tel.length === 2 && JSON.stringify(tel[0]) === JSON.stringify(['zoekwoord', { zoekwoord: 'qxzv', resultaten: 0, plek: 'kop' }]) &&
      JSON.stringify(tel[1]) === JSON.stringify(['zoek-geen-resultaat', { zoekwoord: 'qxzv' }]), tel);
    await veld.fill('qxzv'); await p.waitForTimeout(2000);
    check('zoekwoord: hetzelfde woord telt maar één keer per pagina', (await p.evaluate(() => window.__tel)).length === 2);
    await p.evaluate(() => { window.__tel.length = 0; });
    await veld.fill('Een   heel  lang  woord  dat  nergens  op  lijkt  en  veel  meer  tekens  heeft'); await p.waitForTimeout(2000);
    tel = await p.evaluate(() => window.__tel);
    check('zoekwoord: 40 tekens, spaties samengevoegd', tel.length >= 1 && tel[0][1].zoekwoord.length <= 40 && !/\s{2}|[A-Z]/.test(tel[0][1].zoekwoord), tel);
    await p.evaluate(() => { window.__tel.length = 0; });
    await veld.fill('naam@voorbeeld.nl'); await p.waitForTimeout(2000);
    await veld.fill('0612345678'); await p.waitForTimeout(2000);
    await veld.fill('06 12 34 56 78'); await p.waitForTimeout(2000);
    await veld.fill('06 1234 5678'); await p.waitForTimeout(2000);
    check('zoekwoord: geen mailadres of nummer', (await p.evaluate(() => window.__tel)).length === 0);
    // een woord dat wel iets oplevert telt ook, met het aantal resultaten
    await veld.fill('sauvage'); await p.waitForTimeout(2000);
    tel = await p.evaluate(() => window.__tel);
    check('gevonden zoekwoord telt met resultaten', tel.length === 1 && tel[0][0] === 'zoekwoord' && tel[0][1].zoekwoord === 'sauvage' && tel[0][1].resultaten > 0, tel);
    await c.close();
  }
  // woorden op de telefoon en op de 404
  {
    const { c, p } = await nieuw(b, 390, 780);
    await p.goto(U + '/');
    await p.locator('.loep').tap(); await p.waitForTimeout(400);
    await p.keyboard.type('moeder'); await p.waitForTimeout(500);
    check('390: moeder geeft een tip in het menu', (await p.locator('#menu-scherm .zoek-optie--tip').count()) === 1);
    await p.screenshot({ path: OUT + 'zoek-moeder-390.png' });
    await p.locator('#zm-veld').fill('vanille'); await p.waitForTimeout(500);
    check('390: vanille geeft tips en geuren', (await p.locator('#menu-scherm .zoek-optie--tip').count()) === 2 && (await p.locator('#menu-scherm .zoek-optie').count()) > 3);
    await p.screenshot({ path: OUT + 'zoek-vanille-390.png' });
    check('390: geen horizontale scroll', (await p.evaluate(() => { const s = document.querySelector('#menu-scherm'); return s.scrollWidth - s.clientWidth; })) <= 0);
    await p.locator('#zm-veld').fill('valentijn'); await p.waitForTimeout(500);
    await p.screenshot({ path: OUT + 'zoek-valentijn-390.png' });
    await c.close();
    const k = await nieuw(b, 1280);
    const body404 = fs.readFileSync(path.join(ROOT, 'dist', '404.html'));
    await k.p.route(/\/bestaat-niet\/$/, r => r.fulfill({ status: 404, contentType: 'text/html', body: body404 }));
    await k.p.goto(U + '/bestaat-niet/'); await k.p.waitForTimeout(500);
    await k.p.locator('#z4-veld').click(); await k.p.keyboard.type('belgie'); await k.p.waitForTimeout(500);
    check('404: belgie geeft de tip', (await k.p.locator('.zoek-groot .zoek-optie--tip').count()) === 1);
    await k.p.screenshot({ path: OUT + 'zoek-404-belgie-1280.png' });
    await k.c.close();
  }
  // Voor haar: een link met #sit-moeder kiest de situatie, ook als tab op de telefoon
  {
    const { c, p } = await nieuw(b, 390, 780);
    await p.goto(U + '/voor-haar/#sit-collega'); await p.waitForTimeout(700);
    const tab = await p.$$eval('[data-sit-knop]', e => e.map(x => [x.dataset.sitKnop, x.getAttribute('aria-selected') || x.getAttribute('aria-pressed')]));
    check('voor haar #sit-collega: tab collega gekozen', tab.some(t => t[0] === 'collega' && t[1] === 'true'), tab);
    check('voor haar #sit-collega: paneel zichtbaar', await p.locator('#sit-collega').isVisible());
    await p.screenshot({ path: OUT + 'zoek-sit-collega-390.png' });
    check('voor haar: geen horizontale scroll', (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
    await c.close();
  }

  // ---- compact 1100: loep ----
  for (const w of [1000, 1100, 1279]) {
    const { c, p } = await nieuw(b, w);
    await p.goto(U + '/voor-hem/');
    const loep = p.locator('.loep'), veld = p.locator('.zoek-kop .zoek-invoer');
    check(w + ': loep zichtbaar', await loep.isVisible());
    check(w + ': veld verborgen', !(await veld.isVisible()));
    check(w + ': menu zichtbaar', await p.locator('.menu').isVisible());
    await loep.click(); await p.waitForTimeout(400);
    check(w + ': veld zichtbaar na loep', await veld.isVisible());
    check(w + ': focus in veld', await veld.evaluate(e => e === document.activeElement));
    check(w + ': loep aria-expanded', (await loep.getAttribute('aria-expanded')) === 'true');
    check(w + ': menu weg', !(await p.locator('.menu').evaluate(e => getComputedStyle(e).visibility === 'visible')));
    await p.keyboard.type('sauv'); await p.waitForTimeout(500);
    if (w === 1100) await p.screenshot({ path: OUT + 'zoek-loep-open-1100.png' });
    check(w + ': lijst', (await p.locator('.zoek-kop .zoek-optie').count()) > 0);
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
    check(w + ': na esc veld weer weg', !(await veld.isVisible()));
    check(w + ': focus terug op loep', await loep.evaluate(e => e === document.activeElement));
    check(w + ': menu terug', await p.locator('.menu').evaluate(e => getComputedStyle(e).visibility === 'visible'));
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(w + ': geen horizontale scroll', ov <= 0, ov);
    if (w === 1000 || w === 1100) await p.screenshot({ path: OUT + 'zoek-kop-' + w + '.png', clip: { x: 0, y: 0, width: w, height: 90 } });
    // buiten klikken sluit
    await loep.click(); await p.waitForTimeout(300);
    await p.mouse.click(100, 400); await p.waitForTimeout(400);
    check(w + ': klik buiten sluit', !(await veld.isVisible()));
    // menu breekt niet
    const hs = await p.$$eval('.menu a', a => a.map(x => x.getBoundingClientRect().height));
    check(w + ': menu op één regel', hs.every(h => h < 50), hs);
    await c.close();
  }
  for (const w of [1280, 1440]) {
    const { c, p } = await nieuw(b, w);
    await p.goto(U + '/lijstjes/');
    const hs = await p.$$eval('.menu a', a => a.map(x => x.getBoundingClientRect().height));
    check(w + ': menu op één regel', hs.every(h => h < 50), hs);
    check(w + ': geen horizontale scroll', (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
    const r = await p.evaluate(() => { const k = document.querySelector('.kop-knop').getBoundingClientRect(), i = document.querySelector('.kop-in').getBoundingClientRect(); return [k.right, i.right]; });
    check(w + ': knop binnen kop', r[0] <= r[1] - 39, r);
    await p.screenshot({ path: OUT + 'zoek-kop-' + w + '.png', clip: { x: 0, y: 0, width: w, height: 90 } });
    await c.close();
  }
  // ---- telefoon ----
  for (const w of [390, 375]) {
    const { c, p } = await nieuw(b, w, 780);
    await p.goto(U + '/');
    check(w + ': kop veld niet zichtbaar', !(await p.locator('.zoek-kop').isVisible()));
    check(w + ': loep zichtbaar', await p.locator('.loep').isVisible());
    const bl = await p.locator('.loep').boundingBox(), bm = await p.locator('.menu-open').boundingBox(), bk = await p.locator('.kop .merk').boundingBox();
    check(w + ': kop netjes (loep naast menu, geen overlap)', bl.x + bl.width <= bm.x + 1 && bk.x + bk.width <= bl.x, [bk, bl, bm]);
    check(w + ': tikdoel loep 44', bl.width >= 44 && bl.height >= 44);
    check(w + ': geen horizontale scroll', (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
    await p.screenshot({ path: OUT + 'zoek-kop-' + w + '.png', clip: { x: 0, y: 0, width: w, height: 70 } });
    await p.locator('.loep').tap(); await p.waitForTimeout(400);
    check(w + ': menuscherm open', await p.locator('#menu-scherm').isVisible());
    check(w + ': cursor in zoekveld', await p.locator('#zm-veld').evaluate(e => e === document.activeElement));
    await p.screenshot({ path: OUT + 'zoek-menu-leeg-' + w + '.png' });
    await p.keyboard.type('sauvage'); await p.waitForTimeout(600);
    check(w + ': lijst in menu', (await p.locator('#menu-scherm .zoek-optie').count()) === 6);
    await p.screenshot({ path: OUT + 'zoek-sauvage-' + w + '.png' });
    check(w + ': geen horizontale scroll menu', (await p.evaluate(() => { const s = document.querySelector('#menu-scherm'); return s.scrollWidth - s.clientWidth; })) <= 0);
    await p.locator('#menu-scherm .zoek-optie').first().scrollIntoViewIfNeeded();
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    check(w + ': esc sluit lijst, menu blijft', (await p.locator('#menu-scherm').isVisible()) && (await p.locator('#menu-scherm .zoek-paneel').isHidden()));
    await p.keyboard.press('Escape'); await p.waitForTimeout(100); // wist
    await p.keyboard.press('Escape'); await p.waitForTimeout(200); // sluit menu
    check(w + ': derde esc sluit menu', !(await p.locator('#menu-scherm').isVisible()));
    // tik op een resultaat
    await p.locator('.loep').tap(); await p.waitForTimeout(300);
    await p.locator('#zm-veld').fill('dior'); await p.waitForTimeout(600);
    await p.screenshot({ path: OUT + 'zoek-dior-' + w + '.png' });
    await p.route('**/parfums/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>ok</body></html>' }));
    await Promise.all([p.waitForURL(/\/parfums\//), p.locator('#menu-scherm .zoek-optie').first().tap()]);
    check(w + ': tik navigeert', /\/parfums\//.test(p.url()), p.url());
    await c.close();
  }
  // ---- telefoon: niets gevonden ----
  {
    const { c, p } = await nieuw(b, 390, 780);
    await p.goto(U + '/');
    await p.locator('.loep').tap(); await p.waitForTimeout(300);
    await p.keyboard.type('xyz'); await p.waitForTimeout(600);
    await p.screenshot({ path: OUT + 'zoek-xyz-390.png' });
    await p.locator('#zm-veld').fill('chanle'); await p.waitForTimeout(600);
    await p.screenshot({ path: OUT + 'zoek-chanle-390.png' });
    await c.close();
  }
  // ---- 404 ----
  for (const w of [1280, 390]) {
    const { c, p } = await nieuw(b, w, w > 500 ? 800 : 780);
    const body404 = fs.readFileSync(path.join(ROOT, 'dist', '404.html'));
    await p.route(/\/parfums\/dior-sauvage-edp\/$/, r => r.fulfill({ status: 404, contentType: 'text/html', body: body404 }));
    await p.route(/\/bestaat-niet\/$/, r => r.fulfill({ status: 404, contentType: 'text/html', body: body404 }));
    await p.goto(U + '/parfums/dior-sauvage-edp/');
    await p.waitForTimeout(900);
    const v = p.locator('#z4-veld');
    check(w + ' 404: veld voorgevuld', (await v.inputValue()) === 'dior sauvage edp', await v.inputValue());
    check(w + ' 404: resultaten open', (await p.locator('.zoek-groot .zoek-optie').count()) > 0);
    check(w + ' 404: label', /Zoek een parfum op naam of merk/.test(await p.locator('.zoek-groot .zoek-label').textContent()));
    await p.screenshot({ path: OUT + 'zoek-404-' + w + '.png' });
    await p.goto(U + '/bestaat-niet/'); await p.waitForTimeout(500);
    check(w + ' 404 zonder adres: veld leeg', (await p.locator('#z4-veld').inputValue()) === '');
    await p.locator('#z4-veld').click(); await p.keyboard.type('sauv'); await p.waitForTimeout(500);
    check(w + ' 404: typen werkt', (await p.locator('.zoek-groot .zoek-optie').count()) > 0);
    await p.screenshot({ path: OUT + 'zoek-404-typen-' + w + '.png' });
    check(w + ' 404: geen horizontale scroll', (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
    await c.close();
  }
  // ---- zonder JavaScript ----
  {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
    const p = await c.newPage();
    await p.goto(U + '/');
    check('zonder js: veld verborgen', !(await p.locator('.zoek-kop').isVisible()) && !(await p.locator('.loep').isVisible()));
    await p.screenshot({ path: OUT + 'zoek-zonderjs-1280.png', clip: { x: 0, y: 0, width: 1280, height: 90 } });
    await c.close();
    const c2 = await b.newContext({ viewport: { width: 390, height: 780 }, javaScriptEnabled: false });
    const p2 = await c2.newPage(); await p2.goto(U + '/');
    check('zonder js telefoon: loep verborgen', !(await p2.locator('.loep').isVisible()));
    await c2.close();
  }
  // ---- zoek.json weigert: foutmelding ----
  {
    const { c, p } = await nieuw(b, 1280);
    await p.route('**/zoek.json*', r => r.abort());
    await p.goto(U + '/');
    await p.locator('.zoek-kop .zoek-invoer').click(); await p.keyboard.type('sauvage'); await p.waitForTimeout(800);
    check('fout: melding', /kon niet laden/.test(await p.locator('.zoek-kop .zoek-leeg').textContent()));
    await c.close();
  }
  // ---- reduced motion ----
  {
    const { c, p } = await nieuw(b, 1100, 800, { reducedMotion: 'reduce' });
    await p.goto(U + '/');
    await p.locator('.loep').click();
    const t = await p.locator('.zoek-kop').evaluate(e => getComputedStyle(e).transitionDuration);
    check('reduced motion: geen overgang', parseFloat(t) < 0.001, t);
    await c.close();
  }
  await b.close();
  server.kill();
  console.log(`klaar: ${ok} goed, ${mis} mis, fouten:`, fouten);
  process.exit(mis || fouten.length ? 1 : 0);
})().catch(e => { console.error(e); try { server.kill(); } catch (x) { /* al gestopt */ } process.exit(1); });
