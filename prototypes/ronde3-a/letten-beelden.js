/* Waar we op letten, optie "Zes beelden": lijn en foto's komen op als de sectie in beeld komt.
   Zonder dit script, of bij prefers-reduced-motion, staat het eindbeeld er meteen. */
(() => {
  const sectie = document.querySelector('[data-letten="beelden"]');
  if (!sectie || !('IntersectionObserver' in window)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const blad = sectie.querySelector('.l-beelden-blad');
  if (!blad) return;
  sectie.classList.add('l-beelden-wacht');
  const kijker = new IntersectionObserver((items) => {
    if (!items.some((i) => i.isIntersecting)) return;
    kijker.disconnect();
    requestAnimationFrame(() => sectie.classList.add('l-beelden-in'));
  }, { rootMargin: '0px 0px -12% 0px' });
  kijker.observe(blad);
})();
