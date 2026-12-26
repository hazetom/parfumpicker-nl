/* Kleine dingen voor elke pagina: het menu over het hele scherm, de wissel tussen haar en hem bij de bekende geuren,
   de terugval als een productfoto van de winkel niet laadt, en de knop "Start de keuzehulp". */
(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  // Productfoto die niet laadt: een flesje met de naam in de plaats (klasse geen-foto).
  function geenFoto(img) { var p = img.closest && img.closest('.pack'); if (p) p.classList.add('geen-foto'); }
  $$('.pack img').forEach(function (img) {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) geenFoto(img);
    img.addEventListener('error', function () { geenFoto(img); });
  });
  // error bubbelt niet: luister in de capture-fase, dan dekt dit ook foto's die later worden toegevoegd.
  document.addEventListener('error', function (e) { if (e.target && e.target.tagName === 'IMG') geenFoto(e.target); }, true);

  // Menu over het hele scherm (mobiel).
  var open = $('.menu-open'), scherm = $('#menu-scherm');
  if (open && scherm) {
    var zet = function (aan, stil) {
      scherm.hidden = !aan;
      open.setAttribute('aria-expanded', String(aan));
      document.documentElement.classList.toggle('menu-scherm-open', aan);
      if (stil) return;
      if (aan) $('.menu-dicht', scherm).focus(); else open.focus();
    };
    open.addEventListener('click', function () { zet(true); });
    $('.menu-dicht', scherm).addEventListener('click', function () { zet(false); });
    scherm.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { zet(false); return; }
      if (e.key !== 'Tab') return;   // de focus blijft in het menu
      var k = $$('a[href], button', scherm).filter(function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!k.length) return;
      var eerste = k[0], laatste = k[k.length - 1];
      if (e.shiftKey && document.activeElement === eerste) { e.preventDefault(); laatste.focus(); }
      else if (!e.shiftKey && document.activeElement === laatste) { e.preventDefault(); eerste.focus(); }
    });
    $$('a', scherm).forEach(function (a) { a.addEventListener('click', function () { zet(false, true); }); });
    window.addEventListener('resize', function () { if (!scherm.hidden && window.matchMedia('(min-width: 1000px)').matches) zet(false, true); });
  }

  // "Start de keuzehulp": staat het venster op deze pagina, dan scrollen we erheen en zetten de focus op de vraag.
  var vak = document.getElementById('vak');
  $$('[data-start]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!vak) return;
      e.preventDefault();
      if (scherm && !scherm.hidden) { scherm.hidden = true; document.documentElement.classList.remove('menu-scherm-open'); if (open) open.setAttribute('aria-expanded', 'false'); }
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      vak.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      var kop = vak.querySelector('.wz-stap:not([hidden]) .wz-vraag');
      if (kop) kop.focus({ preventScroll: true });
    });
  });

  // Het blok van het seizoen (inhoud/seizoen.md): de bouw zet alle seizoenen die nog niet voorbij zijn in de pagina (data-vanaf en
  // data-tot, per plek: data-seizoen="home", "nu" of "menu"), het eerste zichtbaar. Hier tonen we het blok waarvan vandaag er tussen valt
  // en verbergen we de rest. Valt vandaag voor het eerste blok, dan blijft het eerste staan. Is alles voorbij, dan het vaste blok
  // (data-seizoen-terug). Zo staat er nooit "feestdagen" in januari, ook als er tussen twee bouwen niet gebouwd is.
  var nu = new Date();
  var vandaag = nu.getFullYear() + '-' + ('0' + (nu.getMonth() + 1)).slice(-2) + '-' + ('0' + nu.getDate()).slice(-2);
  var plekken = {};
  // Alleen de blokken met data-tot: de seizoenknoppen in de keuzehulp en de parfumkaartjes hebben ook een data-seizoen, maar dat is
  // een waarde (lente_zomer), geen plek. Die laten we met rust.
  $$('[data-seizoen][data-tot]').forEach(function (s) {
    var p = s.getAttribute('data-seizoen');
    (plekken[p] = plekken[p] || []).push(s);
  });
  Object.keys(plekken).forEach(function (p) {
    var blokken = plekken[p];
    var kies = null;
    blokken.forEach(function (s) {
      if (!kies && vandaag >= s.getAttribute('data-vanaf') && vandaag <= s.getAttribute('data-tot')) kies = s;
    });
    if (!kies && vandaag < blokken[0].getAttribute('data-vanaf')) kies = blokken[0];
    blokken.forEach(function (s) { s.hidden = s !== kies; });
    $$('[data-seizoen-terug="' + p + '"]').forEach(function (t) { t.hidden = !!kies; });
  });

  // Op Lijstjes staat elk lijstje één keer: de groepen eronder hebben alle lijstjes, en verbergen die in het zichtbare blok
  // bovenaan (ook het vaste blok). Een groep zonder zichtbaar kaartje verdwijnt met zijn kop.
  var bovenaan = document.querySelector('.lo-nu:not([hidden])');
  if (bovenaan) {
    var zichtbaar = {};
    $$('a[href]', bovenaan).forEach(function (a) { zichtbaar[a.getAttribute('href')] = true; });
    $$('.lo-groep').forEach(function (g) {
      var over = 0;
      $$('.lijstjes > li', g).forEach(function (li) {
        var a = li.querySelector('a[href]');
        li.hidden = !!(a && zichtbaar[a.getAttribute('href')]);
        if (!li.hidden) over++;
      });
      g.hidden = over === 0;
    });
  }

  // Veelgestelde vragen (/faq/): tel welke vraag opengaat, met het nummer (docs/metingen.md, faq-open).
  $$('.faq-item[data-faq]').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open && window.PPMeet) window.PPMeet.event('faq-open', { nr: Number(d.getAttribute('data-faq')) });
    });
  });

  // Een link naar één vraag (/faq/#belgie, bijvoorbeeld vanuit het zoeken): die vraag klapt open en komt in beeld.
  function openVraagUitAdres() {
    var id = decodeURIComponent((location.hash || '').slice(1));
    var d = id && document.getElementById(id);
    if (!d || !d.matches || !d.matches('.faq-item')) return;
    d.open = true;
    var stil = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    d.scrollIntoView({ block: 'start', behavior: stil ? 'auto' : 'smooth' });
  }
  openVraagUitAdres();
  window.addEventListener('hashchange', openVraagUitAdres);

  // De 404: tel het kapotte adres, zonder alles na het vraagteken of de # (docs/metingen.md, pagina-niet-gevonden).
  // De teller laadt later dan deze code; daarom een paar keer proberen, en dan opgeven.
  if (document.querySelector('[data-niet-gevonden]') && window.PPMeet) {
    var pogingen = 0;
    (function stuur() {
      if (window.PPMeet.event('pagina-niet-gevonden', { pad: location.pathname.slice(0, 200) })) return;
      if (++pogingen < 6) setTimeout(stuur, 800);
    })();
  }

  // Bekende geuren: wissel voor haar en voor hem.
  var tabs = $$('.wissel [role="tab"]');
  var kies = function (tab) {
    tabs.forEach(function (t) {
      var aan = t === tab;
      t.setAttribute('aria-selected', String(aan));
      t.tabIndex = aan ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !aan;
    });
  };
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { kies(t); });
    t.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      kies(n); n.focus();
    });
  });
})();

/* Kom je vanaf een uitslag op een parfumpagina (de antwoorden staan in het adres), dan zoekt "verder zoeken" met die antwoorden
   verder en gaat meteen naar een nieuwe uitslag, met deze geur als vertrekpunt. Zonder antwoorden blijft de gewone link staan. */
(function () {
  var links = document.querySelectorAll('[data-verder-geur]');
  if (!links.length || !window.URLSearchParams) return;
  var q = new URLSearchParams(location.search);
  if (!q.get('voor')) return;
  ['geur', 'gedeeld', 'eerste', 'van', 'stap'].forEach(function (k) { q.delete(k); });
  Array.prototype.forEach.call(links, function (a) {
    var thuis = new URL('.', new URL(a.getAttribute('href'), location.href));   // de map van de site (de link wijst naar Home)
    var n = new URLSearchParams(q.toString());
    n.set('geur', a.getAttribute('data-verder-geur'));
    n.set('van', 'parfum-verder');
    a.href = new URL('uitslag/?' + n.toString(), thuis).href;
  });
})();

/* Meer meten voor Iris (besluit Tom, 20 december 2026: zoveel mogelijk meten; staat in de privacyverklaring). Alles zonder cookies en
   zonder persoonsgegevens, via PPMeet (meet.js) naar Umami. Waar een bezoeker vandaan komt, op welke pagina hij binnenkomt, hoe lang hij
   blijft, land, apparaat en browser telt Umami zelf al. Hieronder wat Umami niet vanzelf ziet. Zie docs/metingen.md. */
(function () {
  var M = window.PPMeet;
  if (!M) return;
  var soort = (location.pathname.replace(/^\/+/, '').split('/')[0] || 'home').replace(/\.html$/, '') || 'home';

  // gelezen: hoe ver iemand scrolt (50 en 90 procent), één keer per diepte per paginabezoek.
  var gehad = {};
  function diepte() {
    var h = document.documentElement.scrollHeight - innerHeight;
    if (h < 200) return;
    var pct = (scrollY / h) * 100;
    [50, 90].forEach(function (d) {
      if (pct >= d && !gehad[d]) { gehad[d] = 1; try { M.event('gelezen', { diepte: d, pagina: soort }); } catch (e) {} }
    });
  }
  var wachtScroll = 0;
  addEventListener('scroll', function () { if (!wachtScroll) wachtScroll = setTimeout(function () { wachtScroll = 0; diepte(); }, 400); }, { passive: true });

  // menu: kliks op links in de kop, het menuscherm en de footer (die geen eigen event hebben), met het pad waar ze heen gaan.
  // link-buiten: kliks op links naar een andere website dan de winkel (die telt als koopknop), met alleen de domeinnaam.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.hasAttribute('data-umami-event') || a.closest('.zoek-paneel, [data-zoek]')) return;   // zoekresultaten tellen al als zoek-gekozen
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    try {
      if (!/^https?:$/.test(u.protocol) || a.hasAttribute('data-deel') || a.closest('[data-deel]')) return;   // mailto en de deelknoppen niet (die tellen als link-gedeeld)
      if (u.host !== location.host) {
        if (!/awin1\.com|iciparisxl/.test(u.host)) M.event('link-buiten', { naar: u.host.slice(0, 60) });
        return;
      }
      var plek = a.closest('.voet, footer') ? 'voet' : a.closest('.menu-scherm') ? 'menu' : a.closest('header, .kop') ? 'kop' : '';
      if (plek) M.event('menu', { plek: plek, naar: u.pathname.replace(/index\.html$/, '').slice(0, 80) });
    } catch (x) { /* meten mag nooit iets stukmaken */ }
  });

  // js-fout: een fout in de scripts van de site, hooguit drie per paginabezoek, met het begin van de melding en het bestand.
  var fouten = 0;
  addEventListener('error', function (e) {
    if (fouten >= 3 || !e || !e.message) return;
    var f = String(e.filename || '');
    if (f.indexOf(location.origin + '/assets/js/') !== 0) return;   // alleen onze eigen scripts, geen extensies of Umami
    var bron = f.split('/').pop().split('?')[0];
    var bericht = String(e.message).replace(/\S+@\S+/g, '[mail]').replace(/\d[\d\s.\-\/]{5,}\d/g, '[nummer]').slice(0, 100);
    fouten++;
    try { M.event('js-fout', { bericht: bericht, bestand: bron.slice(0, 40), pagina: soort }); } catch (x) {}
  });
})();
