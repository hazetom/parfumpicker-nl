/* Rust-check: verspringt er iets in de keuzehulp? Loopt de keuzehulp op Home door op 390 en 1280 pixels en meet per stap:
   - sprong: de grootste verplaatsing in één beeld (frame) van de bovenkant van de kaart, de vraagkop, de knop Volgende
     en het eerste element boven de kaart. Vloeiend bewegen is goed; meer dan 24 px in één beeld is een sprong;
   - kaart: hoeveel de bovenkant van de kaart na de stap op de pagina verschoven is (moet 0 zijn bij elke keuze);
   - scroll: hoeveel de pagina zelf scrolde;
   - cls: de som van de layout-shift-waarden in de browser (ook die direct na een tik, die Chrome normaal niet meetelt);
   - vanzelf: of de keuzehulp na een keuze zelf naar de volgende vraag ging (mag alleen bij vraag 1);
   - volgende: of Volgende uit staat zonder keuze en aan na een keuze.
   Gebruik: node tools/audit/rust-check.js <uitvoermap> [poort] [pad-naar-chrome.exe]. Bouw eerst de site (python build.py).
   Exit-code 1 als er ergens een sprong, een verschoven kaart bij het openen, of een automatische stap (behalve vraag 1) is. */
'use strict';
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
let chromium;
try { ({ chromium } = require('playwright-core')); } catch (e) { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright-core'))); }
const ROOT = path.join(__dirname, '..', '..');
const PORT = process.argv[3] || '4197';
const U = 'http://127.0.0.1:' + PORT;
const OUT = (process.argv[2] || path.join(ROOT, 'dist-schermbeelden')).replace(/\\/g, '/').replace(/\/?$/, '/');
const CHROME = process.argv[4] || process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SPRONG = 24;
fs.mkdirSync(OUT, { recursive: true });

// Draait in de pagina: volgt per beeld de posities en telt layout shifts.
function meter() {
  const w = window.__rust = { cls: 0, frames: [], aan: false };
  new PerformanceObserver(l => { for (const e of l.getEntries()) if (w.aan) w.cls += e.value; }).observe({ type: 'layout-shift', buffered: false });
  const y = s => { const el = typeof s === 'string' ? document.querySelector(s) : s; if (!el) return null; const r = el.getBoundingClientRect(); return r.height ? Math.round(r.top) : null; };
  const zichtbaar = () => document.querySelector('.wz-stap:not([hidden])');
  const tick = () => {
    if (w.aan) {
      const st = zichtbaar();
      w.frames.push({ kaart: y('[data-wz]'), kop: st ? y(st.querySelector('.wz-vraag')) : null, volgende: y('[data-wz-verder]'), zoek: y('.wz-zoek-blok'),
        boven: y('.wz-omslag'), scroll: Math.round(scrollY), stap: (document.querySelector('[data-wz]') || {}).dataset ? document.querySelector('[data-wz]').dataset.stap : '' });
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

async function meet(page, naam, actie, wacht = 1300) {
  await page.evaluate(() => { const w = window.__rust; w.cls = 0; w.frames = []; w.aan = true; });
  await actie();
  await page.waitForTimeout(wacht);
  const r = await page.evaluate(() => { const w = window.__rust; w.aan = false; return { cls: w.cls, frames: w.frames }; });
  const f = r.frames;
  let sprong = 0, waar = '';
  for (let i = 1; i < f.length; i++) {
    for (const k of ['kaart', 'kop', 'volgende', 'zoek', 'boven']) {
      const a = f[i - 1][k], b = f[i][k];
      // De pagina zelf scrollen telt apart; een element dat verschijnt of verdwijnt (null) is geen sprong.
      if (a === null || b === null) continue;
      if (k === 'kop' || k === 'volgende' || k === 'zoek') { if (f[i - 1].stap !== f[i].stap) continue; }
      const d = Math.abs((b + f[i].scroll) - (a + f[i - 1].scroll)) - 0;
      const dScherm = Math.abs(b - a);
      const v = Math.min(d, dScherm);
      if (v > sprong) { sprong = v; waar = k; }
    }
  }
  const eerst = f[0] || {}, laatst = f[f.length - 1] || {};
  return { naam, cls: +r.cls.toFixed(4), sprong, waar, kaart: ((laatst.kaart ?? 0) + (laatst.scroll ?? 0)) - ((eerst.kaart ?? 0) + (eerst.scroll ?? 0)), scroll: (laatst.scroll ?? 0) - (eerst.scroll ?? 0), stapVoor: eerst.stap, stapNa: laatst.stap };
}

const stapNu = page => page.$eval('[data-wz]', a => a.dataset.stap);
const volgendeAan = page => page.$eval('[data-wz-verder]', b => b.getAttribute('aria-disabled') !== 'true');

let server;
(async () => {
  server = spawn('python', ['-m', 'http.server', PORT, '--bind', '127.0.0.1', '--directory', path.join(ROOT, 'dist')], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ executablePath: CHROME });
  const fouten = [], uit = {};
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 900, hasTouch: w < 900 });
    const p = await c.newPage();
    await p.addInitScript(meter);
    await p.addInitScript(() => { window.umami = { track() {} }; });
    await p.goto(U + '/');
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(1500);   // de rekenmachine laadt rustig na
    const rij = [];
    const doe = async (naam, actie, verwacht) => {
      const voor = await stapNu(p);
      const m = await meet(p, naam, actie);
      m.vanzelf = m.stapNa !== voor && !/volgende|terug/i.test(naam);
      rij.push(m);
      if (m.sprong > SPRONG) fouten.push(`${w}: ${naam}: sprong van ${m.sprong} px (${m.waar})`);
      if (m.vanzelf && voor !== '1') fouten.push(`${w}: ${naam}: ging vanzelf door van vraag ${voor} naar ${m.stapNa}`);
      if (verwacht && verwacht.kaartStil && Math.abs(m.kaart) > 2) fouten.push(`${w}: ${naam}: de kaart schoof ${m.kaart} px`);
      return m;
    };
    // Vraag 1: de eerste keuze opent de keuzehulp (mag vanzelf door). De bovenkant van de kaart blijft staan.
    await doe('vraag 1: Een cadeau voor hem', () => p.click('[data-wz] [data-voor="hem"]'), { kaartStil: true });
    // Vraag 2: Volgende staat uit; een bekende naam kiezen.
    if (await volgendeAan(p)) fouten.push(`${w}: vraag 2: Volgende staat al aan zonder keuze`);
    const chip = (await p.$('[data-wz-bekend="hem"] .wz-chip[data-id="armani-stronger-with-you"]')) ? '[data-wz-bekend="hem"] .wz-chip[data-id="armani-stronger-with-you"]' : '[data-wz-bekend="hem"] .wz-chip';
    await doe('vraag 2: bekende naam kiezen', () => p.click(chip), { kaartStil: true });
    if (!(await volgendeAan(p))) fouten.push(`${w}: vraag 2: Volgende staat uit na een keuze`);
    // Een tweede geur met een lange naam: de twee keuzes blijven op één regel, het zoekveld en de namen schuiven niet.
    const lang = '[data-wz-bekend="hem"] .wz-chip[data-id="armani-adg-profumo"]';
    if (await p.$(lang)) await doe('vraag 2: tweede geur (lange naam)', () => p.click(lang), { kaartStil: true });
    await p.screenshot({ path: `${OUT}rust-vraag2-${w}.png` });
    await doe('vraag 2: Volgende', () => p.click('[data-wz-verder]'));
    // Vraag 3
    await doe('vraag 3: twee karakters', async () => { await p.click('[data-karakter="elegant"]'); await p.click('[data-karakter="stoer"]'); }, { kaartStil: true });
    await doe('vraag 3: Volgende', () => p.click('[data-wz-verder]'));
    // Vraag 4: kiezen, nog van gedachten veranderen, dan zelf Volgende
    if (await volgendeAan(p)) fouten.push(`${w}: vraag 4: Volgende staat al aan zonder keuze`);
    await doe('vraag 4: Opvallend kiezen', () => p.click('[data-sterkte="opvallend"]'), { kaartStil: true });
    if ((await stapNu(p)) === '4') {
      await doe('vraag 4: toch Gemiddeld', () => p.click('[data-sterkte="gemiddeld"]'), { kaartStil: true });
      const pressed = await p.$eval('[data-sterkte="gemiddeld"]', e => e.getAttribute('aria-pressed'));
      if (pressed !== 'true') fouten.push(`${w}: vraag 4: de gekozen optie is niet gemarkeerd`);
      await doe('vraag 4: Volgende', () => p.click('[data-wz-verder]'));
    }
    // Vraag 5
    await doe('vraag 5: moment en seizoen', async () => { await p.click('[data-moment="avond"]'); await p.click('[data-seizoen="herfst_winter"]'); }, { kaartStil: true });
    await doe('vraag 5: Volgende', () => p.click('[data-wz-verder]'));
    // Vraag 6
    await doe('vraag 6: budget', () => p.click('[data-budget]'), { kaartStil: true });
    await doe('vraag 6: terug naar 5', () => p.click('.wz-terug'));
    await doe('vraag 5: Volgende (opnieuw)', () => p.click('[data-wz-verder]'));
    uit[w] = rij;
    await c.close();
  }
  await b.close();
  server.kill();
  for (const [w, rij] of Object.entries(uit)) {
    console.log(`\n${w} px`);
    for (const m of rij) console.log(`  ${m.naam.padEnd(34)} sprong ${String(m.sprong).padStart(4)} px ${m.waar.padEnd(9)} kaart ${String(m.kaart).padStart(5)}  scroll ${String(m.scroll).padStart(5)}  cls ${m.cls}${m.vanzelf ? '  VANZELF ' + m.stapVoor + '->' + m.stapNa : ''}`);
  }
  fs.writeFileSync(OUT + 'rust-rapport.json', JSON.stringify({ uit, fouten }, null, 2));
  console.log(fouten.length ? '\nFOUTEN:\n' + fouten.join('\n') : '\nGeen sprongen.');
  process.exit(fouten.length ? 1 : 0);
})().catch(e => { console.error(e); if (server) server.kill(); process.exit(2); });
