// ParfumPicker ronde 3, ontwerp A. Klein en zonder framework.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Productfoto's: laadt de winkelfoto niet, dan een nette terugval met de naam.
  const geenFoto = img => img.closest('.pack')?.classList.add('geen-foto');
  $$('.pack img').forEach(img => {
    if (img.complete && img.naturalWidth === 0) geenFoto(img);
    img.addEventListener('error', () => geenFoto(img));
  });

  // Menu over het hele scherm (mobiel).
  const open = $('.menu-open'), scherm = $('#menu-scherm');
  if (open && scherm) {
    const zet = (aan, stil) => {
      scherm.hidden = !aan;
      open.setAttribute('aria-expanded', String(aan));
      document.documentElement.classList.toggle('menu-scherm-open', aan);
      if (stil) return;
      if (aan) $('.menu-dicht', scherm).focus(); else open.focus();
    };
    open.addEventListener('click', () => zet(true));
    $('.menu-dicht', scherm).addEventListener('click', () => zet(false));
    scherm.addEventListener('keydown', e => { if (e.key === 'Escape') zet(false); });
    $$('a', scherm).forEach(a => a.addEventListener('click', () => zet(false)));
    if (location.hash === '#menu') zet(true, true);
  }

  // Bekende geuren: wissel voor haar en voor hem.
  const tabs = $$('.wissel [role="tab"]');
  const kies = tab => {
    tabs.forEach(t => {
      const aan = t === tab;
      t.setAttribute('aria-selected', String(aan));
      t.tabIndex = aan ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !aan;
    });
  };
  const volgHash = () => { const t = tabs.find(x => '#' + x.id === location.hash); if (t) kies(t); };
  if (tabs.length) { volgHash(); addEventListener('hashchange', volgHash); }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => kies(t));
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      kies(n); n.focus();
    });
  });

  // Vraag 4: de zin groeit mee met je keuze.
  const zinErbij = $('.zin .nieuw');
  const volgende = $('.vraag-voet .knop');
  $$('.optie input').forEach(inp => inp.addEventListener('change', () => {
    if (zinErbij) {
      zinErbij.textContent = inp.dataset.zin || '';
      zinErbij.style.animation = 'none'; void zinErbij.offsetWidth; zinErbij.style.animation = '';
    }
    if (volgende) { volgende.removeAttribute('aria-disabled'); volgende.setAttribute('href', volgende.dataset.href); }
  }));
  if (volgende) volgende.addEventListener('click', e => { if (volgende.getAttribute('aria-disabled') === 'true') e.preventDefault(); });
  const vooraf = new URLSearchParams(location.search).get('keuze');
  if (vooraf) { const inp = $(`.optie input[value="${vooraf}"]`); if (inp) { inp.checked = true; inp.dispatchEvent(new Event('change')); } }

  // Uitslag: maat kiezen werkt de prijs bij.
  const prijs = $('.koop .prijs');
  $$('.maat input').forEach(inp => inp.addEventListener('change', () => {
    if (prijs) prijs.innerHTML = `${inp.dataset.prijs} <small>${inp.value} ml</small>`;
  }));

  // Link kopiëren.
  const kopieer = $('[data-kopieer]');
  if (kopieer) kopieer.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); } catch (e) { /* stil */ }
    const oud = kopieer.textContent; kopieer.textContent = 'Gekopieerd';
    setTimeout(() => { kopieer.textContent = oud; }, 1800);
  });

  // Rekenmoment: kort, over te slaan, daarna de uitslag.
  const reken = $('[data-reken]');
  if (reken) {
    const stil = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const al = sessionStorage.getItem('pp-gerekend');
    sessionStorage.setItem('pp-gerekend', '1');
    const duur = new URLSearchParams(location.search).has('blijf') ? 0 : (stil ? 1800 : al ? 1600 : 3000);
    if (duur) setTimeout(() => { location.href = reken.dataset.reken; }, duur);
  }
})();
