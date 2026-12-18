// Schermbeeld van een prototype: node prototypes/ronde3-gedeeld/schermbeeld.js <url> <uit.png> [breedte=1440] [hoogte=900] [vol=1]
// Vereist de server op poort 4180 (python -m http.server 4180 --bind 127.0.0.1 in de repo-root).
// Let op: productfoto's van de winkel laden niet in deze testbrowser. De dirigent bekijkt ze in de echte browser.
const { chromium } = require('playwright-core');
(async () => {
  const [url, uit, b = '1440', h = '900', vol = '1'] = process.argv.slice(2);
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const mobiel = Number(b) < 768;
  const page = await browser.newPage({ viewport: { width: Number(b), height: Number(h) }, deviceScaleFactor: mobiel ? 2 : 1, isMobile: mobiel, hasTouch: mobiel });
  await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } window.scrollTo(0, 0); });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: uit, fullPage: vol === '1' });
  await browser.close();
  console.log('opgeslagen', uit);
})();
