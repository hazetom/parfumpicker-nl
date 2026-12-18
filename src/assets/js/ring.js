// Waar we op letten: de ring. De bogen tekenen zich als de ring in beeld komt.
// Zonder JavaScript, of met prefers-reduced-motion, staat het eindbeeld er meteen.
(() => {
  const sectie = document.querySelector('[data-letten="ring"]');
  if (!sectie || !('IntersectionObserver' in window)) return;
  if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
  const ring = sectie.querySelector('.l-ring-beeld');
  sectie.classList.add('l-ring-js');
  sectie.getBoundingClientRect();
  const kijker = new IntersectionObserver((items) => {
    if (!items.some((i) => i.isIntersecting)) return;
    requestAnimationFrame(() => sectie.classList.add('l-ring-aan'));
    kijker.disconnect();
  }, { threshold: 0.4 });
  kijker.observe(ring);
})();
