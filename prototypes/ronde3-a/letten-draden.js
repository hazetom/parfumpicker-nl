// Waar we op letten, optie "Zes draden, één strik".
// Laat de draden zich tekenen als ze in beeld komen. Zonder JavaScript, of met
// een voorkeur voor minder beweging, staat het eindbeeld er meteen.
(() => {
  const sectie = document.querySelector('[data-letten="draden"]');
  if (!sectie || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const doelen = [...sectie.querySelectorAll('[data-l-draden-teken]')];
  const punten = doelen.filter(d => d.classList.contains('l-draden-punt'));
  const slot = sectie.querySelector('.l-draden-slot');
  sectie.classList.add('l-draden-wacht');

  // Op mobiel loopt de kantlijn onderdeel na onderdeel naar beneden vol, en daarna
  // buigt de bundel af naar het pakje. Een onderdeel begint pas als het vorige net
  // begonnen is, zodat de lijn van boven naar beneden doorloopt.
  const rij = [...punten, slot].filter(Boolean);
  const zichtbaar = new Set();
  let volgende = 0;
  let wacht = false;
  function verder() {
    if (wacht) return;
    const el = rij[volgende];
    if (!el || !zichtbaar.has(el)) return;
    el.classList.add('l-draden-aan');
    volgende += 1;
    wacht = true;
    setTimeout(() => { wacht = false; verder(); }, 110);
  }

  const kijker = new IntersectionObserver((items) => {
    for (const it of items) {
      // in beeld, of al voorbij (bijvoorbeeld na een sprong naar een anker verderop)
      const voorbij = it.boundingClientRect.bottom < 0;
      if (!it.isIntersecting && !voorbij) continue;
      kijker.unobserve(it.target);
      if (rij.includes(it.target)) {
        zichtbaar.add(it.target);
        verder();
      } else {
        it.target.classList.add('l-draden-aan');
      }
    }
  }, { threshold: 0.2, rootMargin: '0px 0px -5% 0px' });
  doelen.forEach(d => kijker.observe(d));
})();
