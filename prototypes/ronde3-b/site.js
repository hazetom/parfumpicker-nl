/* ParfumPicker ronde 3, ontwerp B. Klein en zonder framework. */
(function () {
  'use strict';
  var doc = document;

  /* Productfoto die niet laadt: nette terugval met de naam. */
  function markeerFotos() {
    doc.querySelectorAll('.shot img').forEach(function (img) {
      if (img.complete && img.naturalWidth === 0) img.parentNode.classList.add('geen-foto');
    });
  }
  markeerFotos();
  window.addEventListener('load', markeerFotos);

  /* Menu over het hele scherm. */
  var menuKnop = doc.querySelector('.menu-knop');
  var scherm = doc.getElementById('menu-scherm');
  function zetMenu(open) {
    if (!scherm) return;
    scherm.hidden = !open;
    menuKnop.setAttribute('aria-expanded', String(open));
    doc.body.classList.toggle('menu-open', open);
    if (open) { var eerste = scherm.querySelector('.menu-sluit'); if (eerste) eerste.focus(); }
    else menuKnop.focus();
  }
  if (menuKnop && scherm) {
    menuKnop.addEventListener('click', function () { zetMenu(true); });
    scherm.querySelector('.menu-sluit').addEventListener('click', function () { zetMenu(false); });
    scherm.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { zetMenu(false); }); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !scherm.hidden) zetMenu(false); });
  }

  /* Lijntjes van de fles naar de zes onderdelen. */
  var NS = 'http://www.w3.org/2000/svg';
  function tekenLijnen() {
    doc.querySelectorAll('.fles-figuur').forEach(function (fig) {
      var fles = fig.querySelector('.fles');
      var laag = fig.querySelector('.fles-lijnen');
      if (!fles || !laag) return;
      var vb = fles.viewBox.baseVal;
      var f = fig.getBoundingClientRect();
      var r = fles.getBoundingClientRect();
      var breed = window.matchMedia('(min-width: 900px)').matches;
      laag.setAttribute('viewBox', '0 0 ' + f.width + ' ' + f.height);
      while (laag.firstChild) laag.removeChild(laag.firstChild);
      fig.querySelectorAll('.onderdeel').forEach(function (el) {
        var a = (breed ? el.dataset.anker : el.dataset.ankerM || el.dataset.anker).split(',').map(Number);
        var ax = r.left - f.left + a[0] / vb.width * r.width;
        var ay = r.top - f.top + a[1] / vb.height * r.height;
        var h = el.querySelector('h3').getBoundingClientRect();
        var links = breed && el.closest('.fles-kant-l');
        var lx = links ? h.right - f.left + 14 : h.left - f.left - 14;
        if (links) {
          var tekst = el.getBoundingClientRect();
          lx = tekst.right - f.left + 16;
        }
        var ly = h.top - f.top + h.height / 2;
        var dir = links ? 1 : -1;
        var stomp = 18;
        var ex = ax + (links ? -stomp : stomp);
        var mid = (lx + ex) / 2;
        var d = 'M' + lx + ' ' + ly + ' C' + mid + ' ' + ly + ' ' + mid + ' ' + ay + ' ' + ex + ' ' + ay + ' L' + ax + ' ' + ay;
        var p = doc.createElementNS(NS, 'path'); p.setAttribute('d', d); laag.appendChild(p);
        var c = doc.createElementNS(NS, 'circle'); c.setAttribute('cx', ax); c.setAttribute('cy', ay); c.setAttribute('r', 3.5); laag.appendChild(c);
        var e = doc.createElementNS(NS, 'circle'); e.setAttribute('class', 'eind'); e.setAttribute('cx', lx); e.setAttribute('cy', ly); e.setAttribute('r', 2); laag.appendChild(e);
        void dir;
      });
    });
  }
  if (doc.querySelector('.fles-figuur')) {
    tekenLijnen();
    window.addEventListener('resize', tekenLijnen);
    window.addEventListener('load', tekenLijnen);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(tekenLijnen);
  }

  /* Wissel voor haar / voor hem. */
  doc.querySelectorAll('[role="tablist"]').forEach(function (lijst) {
    var tabs = Array.prototype.slice.call(lijst.querySelectorAll('[role="tab"]'));
    function kies(tab) {
      tabs.forEach(function (t) {
        var aan = t === tab;
        t.setAttribute('aria-selected', String(aan));
        t.tabIndex = aan ? 0 : -1;
        doc.getElementById(t.getAttribute('aria-controls')).hidden = !aan;
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { kies(t); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
          kies(n); n.focus();
        }
      });
    });
  });

  /* Menu "Voor haar" en "Voor hem": open de juiste rij bekende geuren. */
  function volgHash() {
    var m = /^#voor-(haar|hem)$/.exec(location.hash);
    var tab = m && doc.getElementById('tab-' + m[1]);
    if (!tab) return;
    tab.click();
    doc.getElementById('bekend').scrollIntoView();
  }
  volgHash();
  window.addEventListener('hashchange', volgHash);

  /* Pijlen bij een rij producten. */
  doc.querySelectorAll('[data-rij]').forEach(function (knop) {
    knop.addEventListener('click', function () {
      var rij = Array.prototype.find.call(doc.querySelectorAll('.producten'), function (r) { return !r.hidden; });
      if (!rij) return;
      var stap = rij.clientWidth * 0.75 * Number(knop.dataset.rij);
      rij.scrollBy({ left: stap, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  });

  /* Maat kiezen in de uitslag. */
  doc.querySelectorAll('.maten').forEach(function (groep) {
    var maten = Array.prototype.slice.call(groep.querySelectorAll('.maat'));
    var prijs = doc.querySelector('[data-prijs]');
    function kies(m) {
      maten.forEach(function (x) { x.setAttribute('aria-checked', String(x === m)); x.tabIndex = x === m ? 0 : -1; });
      if (prijs) prijs.innerHTML = m.dataset.prijs + '<small>' + m.dataset.ml + '</small>';
    }
    maten.forEach(function (m, i) {
      m.addEventListener('click', function () { kies(m); });
      m.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var n = maten[(i + (e.key === 'ArrowRight' ? 1 : maten.length - 1)) % maten.length];
          kies(n); n.focus();
        }
      });
    });
  });

  /* Link kopiëren. */
  doc.querySelectorAll('[data-kopieer]').forEach(function (k) {
    k.addEventListener('click', function () {
      var klaar = function () { var oud = k.textContent; k.textContent = 'Link gekopieerd'; setTimeout(function () { k.textContent = oud; }, 2200); };
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(klaar, klaar); else klaar();
    });
  });

  /* Vraag 4: kiezen laat de zin meegroeien. */
  var groep = doc.querySelector('[data-vraag]');
  if (groep) {
    var opties = Array.prototype.slice.call(groep.querySelectorAll('[role="radio"]'));
    var nieuw = doc.querySelector('[data-zin-nieuw]');
    var volgende = doc.querySelector('[data-volgende]');
    var kies = function (o) {
      opties.forEach(function (x) { x.setAttribute('aria-checked', String(x === o)); x.tabIndex = x === o ? 0 : -1; });
      if (nieuw) nieuw.textContent = o.dataset.zin ? ', ' + o.dataset.zin + '.' : '.';
      if (volgende) { volgende.removeAttribute('aria-disabled'); volgende.setAttribute('href', 'rekenen.html'); }
    };
    opties.forEach(function (o, i) {
      o.addEventListener('click', function () { kies(o); });
      o.addEventListener('keydown', function (e) {
        if (['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].indexOf(e.key) > -1) {
          e.preventDefault();
          var vooruit = e.key === 'ArrowDown' || e.key === 'ArrowRight';
          var n = opties[(i + (vooruit ? 1 : opties.length - 1)) % opties.length];
          kies(n); n.focus();
        }
      });
    });
    var weetNiet = doc.querySelector('[data-weet-niet]');
    if (weetNiet) weetNiet.addEventListener('click', function () { location.href = 'rekenen.html'; });
    if (volgende) volgende.addEventListener('click', function (e) { if (volgende.getAttribute('aria-disabled') === 'true') e.preventDefault(); });
    var gekozen = new URLSearchParams(location.search).get('keuze');
    var voor = gekozen && opties.find(function (o) { return o.dataset.waarde === gekozen; });
    if (voor) kies(voor);
  }

  /* Het rekenmoment: drie zinnen, dan door naar de uitslag. */
  var reken = doc.querySelector('[data-reken]');
  if (reken) {
    var stil = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var regels = reken.querySelectorAll('li');
    var blijf = new URLSearchParams(location.search).has('blijf');
    var tijden = stil ? [0, 0, 0] : [250, 1150, 2150];
    regels.forEach(function (li, i) { setTimeout(function () { li.classList.add('aan'); }, tijden[i]); });
    if (!blijf) setTimeout(function () { location.href = 'uitslag.html'; }, stil ? 1600 : 3300);
  }
})();
