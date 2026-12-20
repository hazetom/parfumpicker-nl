/* Een lijstje (/lijstjes/{slug}/): de keuze tussen "Goedkoopste eerst" en "Bekende namen eerst", en "Toon er nog ...".
   Zonder JavaScript staan alle geuren er, de goedkoopste eerst. Meten: sorteren (op: prijs of bekend), zie docs/metingen.md. */
(function () {
  'use strict';
  var lijst = document.querySelector('[data-lk-lijst]');
  if (!lijst) return;
  var bediening = document.querySelector('[data-lk-bediening]');
  var meer = document.querySelector('[data-lk-meer]');
  var knoppen = Array.prototype.slice.call(document.querySelectorAll('[data-lk-sort]'));
  var zichtbaar = parseInt(lijst.getAttribute('data-zichtbaar'), 10) || 12;
  var alles = false;
  var items = Array.prototype.slice.call(lijst.children);
  var getal = function (li, veld) { return parseFloat(li.getAttribute('data-' + veld)) || 0; };

  function toon() {
    items.forEach(function (li, i) { li.hidden = !alles && i >= zichtbaar; });
    var rest = items.length - zichtbaar;
    if (meer) {
      meer.hidden = alles || rest <= 0;
      meer.textContent = 'Toon er nog ' + rest;
    }
  }

  function sorteer(op) {
    items.sort(function (a, b) {
      if (op === 'bekend') return getal(a, 'bekend') - getal(b, 'bekend') || getal(a, 'i') - getal(b, 'i');
      return getal(a, 'i') - getal(b, 'i');   // de volgorde van de bouw: de goedkoopste eerst
    });
    items.forEach(function (li) { lijst.appendChild(li); });
    knoppen.forEach(function (k) { k.setAttribute('aria-pressed', String(k.getAttribute('data-lk-sort') === op)); });
    toon();
  }

  knoppen.forEach(function (k) {
    k.addEventListener('click', function () {
      var op = k.getAttribute('data-lk-sort');
      if (k.getAttribute('aria-pressed') === 'true') return;
      sorteer(op);
      if (window.PPMeet) window.PPMeet.event('sorteren', { op: op });
    });
  });
  if (meer) meer.addEventListener('click', function () {
    var eersteNieuw = items[zichtbaar];
    alles = true;
    toon();
    var a = eersteNieuw && eersteNieuw.querySelector('.pk-naam a');
    if (a) a.focus({ preventScroll: false });
  });
  // Bij twee of meer bekende namen heeft de keuze zin; anders blijft de volgorde op prijs en tonen we de knoppen niet.
  var bekend = items.filter(function (li) { return getal(li, 'bekend') < 10000; }).length;
  if (bediening && bekend >= 2 && items.length > 3) bediening.hidden = false;
  toon();
})();
