/* "Waar we op letten", optie Zes geurstrips.
   Elke strip komt erbij als hij in beeld komt; strips die samen in beeld komen, volgen elkaar kort op.
   Zonder JavaScript, of met een voorkeur voor minder beweging, staat het eindbeeld er meteen. */
(function () {
  var sectie = document.querySelector('[data-letten="strips"]');
  if (!sectie || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var items = sectie.querySelectorAll('.l-strips-item');
  if (!items.length) return;

  sectie.setAttribute('data-l-strips', 'wacht');
  void sectie.offsetWidth;

  var kijker = new IntersectionObserver(function (gezien) {
    var nieuw = [];
    for (var i = 0; i < gezien.length; i++) {
      if (gezien[i].isIntersecting) { nieuw.push(gezien[i].target); kijker.unobserve(gezien[i].target); }
    }
    nieuw.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
    requestAnimationFrame(function () {
      nieuw.forEach(function (li, n) {
        li.style.setProperty('--l-strips-i', n);
        li.setAttribute('data-l-strips-zien', '');
      });
    });
  }, { threshold: 0.35 });

  for (var j = 0; j < items.length; j++) kijker.observe(items[j]);
})();
