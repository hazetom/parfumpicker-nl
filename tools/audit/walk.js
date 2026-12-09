// Loopt de wizard door als bezoeker en legt stappen + animatieframes vast.
// Gebruik: node walk.js <desktop|mobile> <outDir>
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const mode = process.argv[2] || 'desktop';
const outDir = process.argv[3];
const exe = process.argv[4];
const VP = mode === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
const BASE = 'http://127.0.0.1:4173/';

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: exe, headless: true });
  const ctx = await browser.newContext({
    viewport: VP, deviceScaleFactor: 1,
    isMobile: mode === 'mobile', hasTouch: mode === 'mobile',
    locale: 'nl-NL'
  });
  const page = await ctx.newPage();
  const log = { console: [], external: {}, overflow: {}, notes: [] };
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') log.console.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => log.console.push('pageerror: ' + e.message));
  page.on('request', r => { try { const h = new URL(r.url()).host; if (h !== '127.0.0.1:4173') log.external[h] = (log.external[h] || 0) + 1; } catch (e) {} });

  const shot = async (name, full) => {
    await page.screenshot({ path: path.join(outDir, mode + '-' + name + '.png'), fullPage: !!full });
  };
  const overflow = async (name) => {
    log.overflow[name] = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  };
  // Leg frames vast gedurende ~durMs en maak er één contactvel van.
  const frames = async (name, durMs, action) => {
    const bufs = [];
    const t0 = Date.now();
    await action();
    while (Date.now() - t0 < durMs) {
      const t = Date.now() - t0;
      const b = await page.screenshot({ type: 'jpeg', quality: 70 });
      bufs.push({ t, b });
    }
    // dun uit tot max 10 frames, gelijkmatig verdeeld
    const max = 10;
    let pick = bufs;
    if (bufs.length > max) {
      pick = [];
      for (let i = 0; i < max; i++) pick.push(bufs[Math.round(i * (bufs.length - 1) / (max - 1))]);
    }
    const sheet = await ctx.newPage();
    const cols = mode === 'mobile' ? 5 : 3;
    const w = mode === 'mobile' ? 250 : 470;
    await sheet.setViewportSize({ width: cols * (w + 8) + 8, height: 800 });
    const html = '<body style="margin:8px;background:#222;font:12px monospace;color:#fff;display:flex;flex-wrap:wrap;gap:8px">' +
      pick.map(f => '<div><div>' + f.t + ' ms</div><img style="display:block;width:' + w + 'px" src="data:image/jpeg;base64,' + f.b.toString('base64') + '"></div>').join('') + '</body>';
    await sheet.setContent(html);
    await sheet.waitForTimeout(200);
    await sheet.screenshot({ path: path.join(outDir, mode + '-frames-' + name + '.jpg'), fullPage: true, type: 'jpeg', quality: 72 });
    await sheet.close();
    log.notes.push(name + ': ' + bufs.length + ' frames in ' + durMs + 'ms');
  };

  const t0 = Date.now();
  await page.goto(BASE, { waitUntil: 'load' });
  log.loadMs = Date.now() - t0;
  await page.waitForTimeout(1500);
  await shot('01-home');
  await overflow('home');

  // Wizard openklappen
  await frames('expand', 1600, async () => { await page.click('#engineCtaBtn'); });
  await page.waitForTimeout(1200);
  // Staat de bovenkant van het wizardpaneel in beeld, onder de vaste header?
  log.paneelNaOpenen = await page.evaluate(() => {
    const p = document.querySelector('.wizard-panel').getBoundingClientRect();
    const h = document.querySelector('.site-header').getBoundingClientRect();
    return { paneelTop: Math.round(p.top), headerBottom: Math.round(h.bottom), inBeeld: p.top >= h.bottom - 1 && p.top < window.innerHeight, focus: document.activeElement && document.activeElement.className };
  });
  await shot('02-stap1');
  await overflow('stap1');

  // Stap 1: geslacht -> teller-animatie
  await frames('teller', 1000, async () => { await page.click('.option-row:has-text("Voor een vrouw")'); });
  await shot('03-stap1-gekozen');
  await page.click('.wizard-nav .btn-primary');
  await page.waitForTimeout(500);

  // Stap 2: bekende geur
  await shot('04-stap2');
  await page.fill('#bekendInput', '');
  await page.type('#bekendInput', 'coco', { delay: 60 });
  await page.waitForTimeout(400);
  await shot('05-stap2-suggesties');
  log.suggesties = await page.$$eval('.autocomplete-item .nm', els => els.map(e => e.textContent));
  const item = await page.$('.autocomplete-item:has-text("Coco Mademoiselle")');
  if (item) await item.click(); else { log.notes.push('geen Coco Mademoiselle suggestie'); await page.click('.wizard-nav .btn-primary'); }
  await page.waitForTimeout(900);
  log.feedbackBekend = null;

  // Stap 3: persoonlijkheid
  await page.click('.option-pill:has-text("Elegant")');
  await page.waitForTimeout(150);
  await page.click('.option-pill:has-text("Klassiek")');
  await page.waitForTimeout(900);
  await shot('06-stap3');
  await overflow('stap3');
  await page.click('.wizard-nav .btn-primary');
  await page.waitForTimeout(500);

  // Stap 4: sillage
  await shot('07-stap4');
  await page.click('.wizard-nav .btn-primary');
  await page.waitForTimeout(500);

  // Stap 5: budget
  await shot('08-stap5');
  await page.click('.option-row:has-text("€40 tot €80")');
  await page.waitForTimeout(900);

  // Stap 6: voorkeur
  await page.click('.option-pill:has-text("Dagelijks")');
  await page.click('.option-pill:has-text("Herfst")');
  await page.waitForTimeout(900);
  await shot('09-stap6');
  await overflow('stap6');
  log.tellerVoorScan = await page.$eval('#matchRingCount', e => e.textContent).catch(() => null);

  // Scan + onthulling
  await frames('scan', 3000, async () => { await page.click('.wizard-nav .btn-primary'); });
  await page.waitForTimeout(1500);
  // Staat de titel van de uitslag in beeld, onder de vaste header, met focus?
  log.titelNaScan = await page.evaluate(() => {
    const t = document.querySelector('.results-title').getBoundingClientRect();
    const h = document.querySelector('.site-header').getBoundingClientRect();
    return { titelTop: Math.round(t.top), headerBottom: Math.round(h.bottom), inBeeld: t.top >= h.bottom - 1 && t.bottom <= window.innerHeight, focusOpTitel: document.activeElement === document.querySelector('.results-title') };
  });
  log.fotos = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('.hero-list img.bottle-photo, .hero-list .bottle-photo'));
    return { totaal: imgs.length, fallbackGebruikt: imgs.filter(i => i.classList.contains('bottle-photo-fallback')).length, kapot: imgs.filter(i => i.complete && i.naturalWidth === 0).length, adVakken: document.querySelectorAll('.ad-unit').length };
  });
  await shot('10-resultaat');
  await overflow('resultaat');
  await shot('11-resultaat-full', true);
  log.url = page.url();
  log.top = await page.$$eval('.hero-row', rows => rows.map(r => ({
    naam: r.querySelector('.hero-name').textContent,
    meta: r.querySelector('.hero-meta').textContent,
    pct: r.querySelector('.pct').textContent,
    pills: Array.from(r.querySelectorAll('.hero-pill')).map(p => p.textContent),
    shop: (r.querySelector('.shop-btn') || {}).textContent
  })));

  // Detailmodal
  const det = await page.$('.hero-row .details-mini');
  if (det) { await det.click(); await page.waitForTimeout(600); await shot('12-modal'); await page.keyboard.press('Escape'); }

  // Meer laten zien
  const meer = await page.$('#meerBtn');
  if (meer) { await meer.click(); await page.waitForTimeout(900); await shot('13-meer'); }

  fs.writeFileSync(path.join(outDir, mode + '-log.json'), JSON.stringify(log, null, 2));
  console.log(JSON.stringify(log, null, 2));
  await browser.close();
})().catch(e => { console.error('FOUT', e); process.exit(1); });
