const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = process.argv[2], D = path.join(ROOT, 'dist');
const { chromium } = require(path.join(ROOT, 'node_modules', 'playwright-core'));
const T = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', woff2: 'font/woff2', jpg: 'image/jpeg' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(D, p);
  if (!f.startsWith(D) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise(k => srv.listen(0, '127.0.0.1', k));
  const B = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch({ executablePath: 'C:/Users/Tom/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe' });
  const nieuw = async () => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const p = await c.newPage(); p.fouten = []; p.on('pageerror', e => p.fouten.push(e.message)); return [c, p]; };
  const Q = 'voor=haar&geur=lancome-la-vie-est-belle&karakter=warm,elegant&sterkte=opvallend&moment=avond&seizoen=herfst_winter&budget=150';
  const klaar = p => p.waitForFunction(() => document.title.startsWith('Je uitkomst') && document.querySelector('a[href*="awin1"]'), null, { timeout: 20000 });
  { const [c, p] = await nieuw(); await p.goto(B + '/wizard/?' + Q + '&stap=uitkomst'); await klaar(p); console.log('doorverwijzing /wizard/ met antwoorden:', new URL(p.url()).pathname, 'fouten', p.fouten.length); await c.close(); }
  { const [c, p] = await nieuw(); const cdp = await c.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.goto(B + '/?' + Q + '&stap=6'); const k = p.getByRole('button', { name: /Bereken de beste match/ }); await k.waitFor();
    await p.evaluate(() => { window.__f = []; let v = performance.now(); (function t(n) { __f.push(n - v); v = n; requestAnimationFrame(t); })(v); });
    await k.click(); await p.waitForTimeout(5000); const f = await p.evaluate(() => __f);
    console.log('trage telefoon (4x): frames', f.length, 'boven 50 ms', f.filter(x => x > 50).length, 'langste', Math.round(Math.max(...f)), 'ms, fouten', p.fouten.length); await c.close(); }
  for (const u of ['/', '/?' + Q + '&stap=3', '/?' + Q + '&stap=uitkomst', '/parfums/ysl-cinema/', '/hoe-het-werkt/']) {
    const [c, p] = await nieuw(); await p.goto(B + u); await p.waitForTimeout(4500);
    const r = await p.evaluate(() => { const z = e => e.offsetParent !== null && !e.closest('[hidden],[inert]');
      const naam = e => (e.getAttribute('aria-label') || e.textContent || e.title || (e.querySelector('img') || {}).alt || '').trim();
      return { zonderNaam: [...document.querySelectorAll('a,button')].filter(z).filter(e => !naam(e) && !e.getAttribute('aria-labelledby')).map(e => e.outerHTML.slice(0, 90)),
        zonderLabel: [...document.querySelectorAll('input')].filter(z).filter(e => !e.labels?.length && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')).length,
        fotoZonderAlt: [...document.querySelectorAll('img:not([alt])')].length, h1: [...document.querySelectorAll('h1')].filter(z).length, live: document.querySelectorAll('[aria-live],[role=status]').length, breed: document.documentElement.scrollWidth }; });
    console.log(u.slice(0, 12) + '…' + u.slice(-12), JSON.stringify(r), 'fouten', p.fouten.length); await c.close(); }
  { const [c, p] = await nieuw(); await p.goto(B + '/'); let n = 0, ok = false; for (; n < 25; n++) { await p.keyboard.press('Tab'); if (await p.evaluate(() => /cadeau voor haar/i.test(document.activeElement.textContent) && document.activeElement.matches('button,a,label,input'))) { ok = true; break; } }
    if (ok) { await p.keyboard.press('Enter'); await p.waitForTimeout(2500); } console.log('toetsenbord: vraag 1 bereikt', ok, 'daarna', await p.title(), '| focus op', await p.evaluate(() => document.activeElement.tagName + ' ' + (document.activeElement.textContent || '').slice(0, 40))); await c.close(); }
  await b.close(); srv.close();
})().catch(e => { console.error('FOUT', e.message); process.exit(1); });
