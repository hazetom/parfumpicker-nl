/* Een lijstje (/lijstjes/{slug}/): het filter (Allebei / Voor haar / Voor hem, of op prijs), de keuze tussen "Goedkoopste eerst"
   en "Bekende namen eerst", en "Toon er nog ...". Filter, volgorde en "Toon er nog" werken samen: eerst filteren, dan sorteren,
   dan de eerste twaalf tonen. Zonder JavaScript staan alle geuren er, de goedkoopste eerst, en staat de balk niet in beeld.
   Meten: sorteren (op: prijs of bekend) en filter-gebruikt (filter: voor of prijs, waarde, plek: lijstje), zie docs/metingen.md. */
(function () {
  'use strict';
  var lijst = document.querySelector('[data-lk-lijst]');
  if (!lijst) return;
  var meer = document.querySelector('[data-lk-meer]');
  var sorteerKnoppen = Array.prototype.slice.call(document.querySelectorAll('[data-lk-sort]'));
  var filterKnoppen = Array.prototype.slice.call(document.querySelectorAll('[data-lk-filter]'));
  var zichtbaar = parseInt(lijst.getAttribute('data-zichtbaar'), 10) || 12;
  var alles = false;
  var filter = { soort: '', waarde: '' };
  var items = Array.prototype.slice.call(lijst.children);
  var getal = function (li, veld) { return parseFloat(li.getAttribute('data-' + veld)) || 0; };

  function past(li) {
    if (!filter.waarde) return true;
    if (filter.soort === 'voor') {
      var voor = li.getAttribute('data-voor');
      return voor === filter.waarde || voor === 'beide';
    }
    if (filter.soort === 'prijs') return getal(li, 'prijs') <= parseFloat(filter.waarde);
    return true;
  }

  function toon() {
    var n = 0;
    items.forEach(function (li) {
      var ok = past(li);
      li.hidden = !ok || (!alles && n >= zichtbaar);
      if (ok) n++;
    });
    var rest = n - zichtbaar;
    if (meer) {
      meer.hidden = alles || rest <= 0;
      meer.textContent = 'Toon er nog ' + Math.max(rest, 0);
    }
  }

  function sorteer(op) {
    items.sort(function (a, b) {
      if (op === 'bekend') return getal(a, 'bekend') - getal(b, 'bekend') || getal(a, 'i') - getal(b, 'i');
      return getal(a, 'i') - getal(b, 'i');   // de volgorde van de bouw: de goedkoopste eerst
    });
    items.forEach(function (li) { lijst.appendChild(li); });
    sorteerKnoppen.forEach(function (k) { k.setAttribute('aria-pressed', String(k.getAttribute('data-lk-sort') === op)); });
    toon();
  }

  sorteerKnoppen.forEach(function (k) {
    k.addEventListener('click', function () {
      var op = k.getAttribute('data-lk-sort');
      if (k.getAttribute('aria-pressed') === 'true') return;
      sorteer(op);
      if (window.PPMeet) window.PPMeet.event('sorteren', { op: op });
    });
  });
  filterKnoppen.forEach(function (k) {
    k.addEventListener('click', function () {
      if (k.getAttribute('aria-pressed') === 'true') return;
      filter = { soort: k.getAttribute('data-lk-filter'), waarde: k.getAttribute('data-waarde') || '' };
      filterKnoppen.forEach(function (x) { x.setAttribute('aria-pressed', String(x === k)); });
      toon();
      if (window.PPMeet) window.PPMeet.event('filter-gebruikt', { filter: filter.soort, waarde: filter.waarde || 'alle', plek: 'lijstje' });
    });
  });
  if (meer) meer.addEventListener('click', function () {
    var eersteNieuw = items.filter(function (li) { return past(li); })[zichtbaar];
    alles = true;
    toon();
    var a = eersteNieuw && eersteNieuw.querySelector('.pk-naam a');
    if (a) a.focus({ preventScroll: false });
  });
  // De balk met filter en volgorde staat al in de HTML (build.py kiest welke knoppen erin staan); zonder JavaScript verbergt de CSS hem.
  toon();
})();
