// Beelden en controles voor de twee prototypes van het rekenmoment.
// Gebruik: node prototypes/capture.js [uitvoermap]
// Serveert de repo-map op 127.0.0.1:4174, maakt per prototype (a, b) en per schermmaat
// (mobiel, desktop) dezelfde set beelden, controleert elk data-engine-element tegen het
// JSON-bestand en stopt de server na afloop.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const { chromium } = require(path.join(ROOT, 'node_modules', 'playwright-core'));
const OUT = process.argv[2] || 'C:/Users/Tom/AppData/Local/Temp/claude/s/298095043808/scratchpad/proto2';
const EXE = process.env.CHROME || 'C:/Users/Tom/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe';
const PORT = Number(process.env.PORT) || 4174;
const BASE = 'http://127.0.0.1:' + PORT + '/prototypes/';
const PROTOS = [['a', 'a-zeef'], ['b', 'b-weging']];
const VPS = {
  mobiel: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
};

/* ---------- statische server ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
function serve() {
  const srv = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.normalize(path.join(ROOT, p));
    if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    fs.stat(f, (err, st) => {
      if (err || !st.isFile()) { res.writeHead(404); return res.end('niet gevonden'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(res);
    });
  });
  return new Promise(r => srv.listen(PORT, '127.0.0.1', () => r(srv)));
}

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
function resolve(json, pad) {
  const delen = pad.split('.');
  let o = ['scenario', 'parfums', 'families'].includes(delen[0]) ? json : json.uitvoer;
  for (const d of delen) { if (o == null) return undefined; o = o[d]; }
  return o;
}
const scenarioJson = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'prototypes', 'voorbeeld', `scenario-${n}.json`), 'utf8'));

async function verzamel(page) {
  return page.evaluate(() => {
    const engine = [...document.querySelectorAll('[data-engine]')].map(e => ({ pad: e.dataset.engine, fmt: e.dataset.fmt || 'int', tekst: e.textContent }));
    // Cijfers in zichtbare tekst die niet uit een data-engine-element komen.
    const los = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!/\d/.test(n.nodeValue)) continue;
      const p = n.parentElement;
      if (!p || p.closest('[data-engine],[data-proto],.sr-only,script,style,[hidden]')) continue;
      los.push(n.nodeValue.trim().slice(0, 60));
    }
    const links = [...document.querySelectorAll('#resultaat a[href^="http"]')].map(a => ({ t: a.target, rel: a.rel, txt: a.textContent }));
    return { engine, los, links };
  });
}

function controleer(json, v) {
  const fouten = [];
  for (const e of v.engine) {
    const w = resolve(json, e.pad);
    if (w === undefined || w === null) { fouten.push(`${e.pad}: pad bestaat niet`); continue; }
    const f = verwacht[e.fmt];
    if (!f) { fouten.push(`${e.pad}: onbekende opmaak ${e.fmt}`); continue; }
    if (f(w) !== e.tekst) fouten.push(`${e.pad}: toont "${e.tekst}", JSON geeft "${f(w)}"`);
  }
  for (const l of v.links) if (l.t !== '_blank' || l.rel !== 'sponsored nofollow noopener') fouten.push(`link "${l.txt}": target/rel klopt niet`);
  return fouten;
}

async function wachtKlaar(page, ms = 9000) { await page.waitForSelector('body[data-klaar]', { timeout: ms }); }
async function laad(page, url) {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector('body[data-geladen]');
  await page.evaluate(() => document.fonts.ready);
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

(async () => {
  const srv = await serve();
  const browser = await chromium.launch({ executablePath: EXE, headless: true });
  const rapport = { duur: {}, engine: {}, los: {}, beweging: {}, console: [], overflow: {} };
  try {
    for (const [kort, map] of PROTOS) {
      const dir = path.join(OUT, kort);
      fs.mkdirSync(dir, { recursive: true });
      for (const [vpNaam, vp] of Object.entries(VPS)) {
        const mob = vpNaam === 'mobiel';
        const ctx = await browser.newContext({ ...vp, locale: 'nl-NL' });
        const page = await ctx.newPage();
        page.on('console', m => { if (m.type() === 'error') rapport.console.push(`${kort}/${vpNaam}: ${m.text()}`); });
        page.on('pageerror', e => rapport.console.push(`${kort}/${vpNaam} pageerror: ${e.message}`));
        const f = naam => path.join(dir, `${vpNaam}-${naam}.png`);
        const url = s => `${BASE}${map}/index.html?s=${s}`;

        // 1. beginscherm
        await laad(page, url(3));
        await page.screenshot({ path: f('1-begin') });

        // 2. contactvel van het rekenmoment (tijd stilgezet, frames op vaste momenten)
        await laad(page, url(3) + '&frames=1');
        await page.click('#bereken');
        await page.waitForFunction(() => [...document.querySelectorAll('#resultaat img')].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 10000 }).catch(() => {});
        await page.waitForTimeout(300);
        const duur = await page.evaluate(() => PP.duur);
        const N = 12, frames = [];
        for (let i = 0; i < N; i++) {
          const t = Math.round(i === N - 1 ? duur - 40 : (i * duur) / (N - 1));
          await page.evaluate(tt => { PP.seek(tt); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }, t);
          frames.push({ t, b: await page.screenshot({ type: 'jpeg', quality: 80 }) });
        }
        await contactvel(ctx, frames, f('2-rekenmoment-contactvel'), mob);

        // 3 en 4. resultaat s=3, echte afspeelduur meten, daarna herhaling meten
        await laad(page, url(3));
        await page.click('#bereken');
        await wachtKlaar(page);
        await page.click('text=Opnieuw berekenen');
        await wachtKlaar(page);
        rapport.duur[`${kort}/${vpNaam}`] = await page.evaluate(() => PP.metingen);
        await page.waitForTimeout(900);
        await page.screenshot({ path: f('3-resultaat-boven') });
        await page.screenshot({ path: f('4-resultaat-vol'), fullPage: true });
        rapport.overflow[`${kort}/${vpNaam}`] = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

        // 5 en 6. s=2 en s=4 (s=4 met overslaan door te tikken)
        // s=4 is een zwakke uitkomst (korte versie); die meten we. Overslaan testen we op s=2.
        for (const [s, naam, overslaan] of [[2, '5-resultaat-vol-s2', true], [4, '6-resultaat-vol-s4', false]]) {
          await laad(page, url(s));
          await page.click('#bereken');
          if (overslaan) { await page.waitForTimeout(700); await page.mouse.click(20, 400); }
          await wachtKlaar(page);
          rapport.duur[`${kort}/${vpNaam}/s${s}${overslaan ? '-overgeslagen' : ''}`] = await page.evaluate(() => PP.metingen);
          await page.waitForTimeout(900);
          await page.screenshot({ path: f(naam), fullPage: true });
        }
        await ctx.close();

        // 7 en 8. reduced motion
        const rctx = await browser.newContext({ ...vp, locale: 'nl-NL', reducedMotion: 'reduce' });
        const rp = await rctx.newPage();
        rp.on('pageerror', e => rapport.console.push(`${kort}/${vpNaam} rm pageerror: ${e.message}`));
        await laad(rp, url(3));
        await rp.click('#bereken');
        await rp.waitForTimeout(1300);
        const b1 = await rp.screenshot({ path: f('8-reduced-halverwege') });
        await rp.waitForTimeout(400);
        const b2 = await rp.screenshot();
        rapport.beweging[`${kort}/${vpNaam}`] = b1.equals(b2) ? 'stil (twee frames 400 ms uit elkaar zijn identiek)' : 'BEWEEGT';
        await wachtKlaar(rp);
        await rp.waitForTimeout(700);
        await rp.screenshot({ path: f('7-reduced-resultaat') });
        rapport.duur[`${kort}/${vpNaam}/reduced`] = await rp.evaluate(() => PP.metingen);
        await rctx.close();
      }

      // data-engine-controle: alle vier de scenario's, beginscherm, rekenmoment en resultaat
      const ctx = await browser.newContext({ ...VPS.desktop, locale: 'nl-NL' });
      const page = await ctx.newPage();
      for (const s of [1, 2, 3, 4]) {
        const json = scenarioJson(s);
        await laad(page, `${BASE}${map}/index.html?s=${s}`);
        const vBegin = await verzamel(page);
        await page.click('#bereken');
        await wachtKlaar(page);
        const v = await verzamel(page);
        const fouten = controleer(json, vBegin).concat(controleer(json, v));
        rapport.engine[`${kort}/s${s}`] = { elementen: v.engine.length, fouten };
        const los = [...new Set(vBegin.los.concat(v.los))];
        if (los.length) rapport.los[`${kort}/s${s}`] = los;
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    srv.close();
  }
  fs.writeFileSync(path.join(OUT, 'rapport.json'), JSON.stringify(rapport, null, 2));
  console.log(JSON.stringify(rapport, null, 2));
})().catch(e => { console.error(e); process.exit(1); });
