/* Een maat kiezen op de uitslag of de parfumpagina: de prijs en de koopknop volgen de gekozen maat.
   Luistert op het hele document, zodat het ook werkt voor wat de uitslag pas na het laden tekent. */
(function () {
  'use strict';
  document.addEventListener('change', function (e) {
    var inp = e.target;
    if (!inp || !inp.matches || !inp.matches('.maat input')) return;
    var blok = inp.closest('[data-koop]');
    if (!blok) return;
    var prijs = blok.querySelector('.prijs');
    if (prijs) {
      prijs.textContent = inp.dataset.prijs + ' ';
      var klein = document.createElement('small');
      klein.textContent = inp.dataset.ml + ' ml';
      prijs.append(klein);
    }
    var knop = blok.querySelector('[data-maat-knop]');
    if (knop && inp.dataset.url) knop.href = inp.dataset.url;
  });
})();
