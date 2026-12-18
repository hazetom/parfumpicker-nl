// Doorklik van schets 6 (ronde 3, ontwerp A) tot uitslag.html, met fouten en de levende samenvatting.
// Gebruik: node prototypes/ronde3-gedeeld/doorklik-schets6.js C:/ParfumIdee/parfumpicker-nl   (server op poort 4180)
const { chromium } = require(process.argv[2] + '/node_modules/playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const fouten = [];
  page.on('pageerror', e => fouten.push(e.message));
  page.on('console', m => { if (m.type() === 'error') fouten.push(m.text()); });
  await page.goto('http://127.0.0.1:4180/prototypes/ronde3-a/schets-6.html', { waitUntil: 'networkidle' });
  const t0 = Date.now();
  const klik = async (tekst) => { await page.getByRole('button', { name: tekst, exact: false }).or(page.locator('label', { hasText: tekst })).first().click({ timeout: 5000 }); await page.waitForTimeout(700); };
  await klik('Een cadeau voor hem');
  await page.locator('.vak-start').getByText('Dior Homme Intense', { exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(700);
  await klik('Volgende');
  await klik('Gedurfd'); await klik('Klassiek'); await klik('Volgende');
  await klik('Opvallend'); await page.waitForTimeout(500);
  const v4 = await page.locator('.vak-start').getByRole('button', { name: 'Volgende' }).isVisible().catch(() => false);
  await page.waitForTimeout(800);
  await klik('avonds'); await klik('Op kantoor'); await klik('Herfst en winter'); await klik('Volgende');
  await klik('Tot € 80');
  const live = await page.locator('[aria-live]').allInnerTexts();
  await klik('Zoek het parfum');
  await page.waitForURL(/uitslag\.html/, { timeout: 15000 }).catch(() => {});
  console.log(JSON.stringify({ eind: page.url(), seconden: Math.round((Date.now() - t0) / 1000), live: live.filter(Boolean).join(' / ').slice(0, 300), fouten }, null, 1));
  await browser.close();
})();
