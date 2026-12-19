/* De uitlegvideo op Home.
   - Speelt zonder geluid zodra hij voor de helft in beeld is, en pauzeert als hij uit beeld gaat.
   - Laadt pas als hij bijna in beeld is (preload="none" in de HTML).
   - Knop "Geluid aan" bovenin de video; de gewone bediening blijft zichtbaar.
   - Bij "minder beweging" (of databesparing): niets automatisch, alleen de poster met een afspeelknop.
   Zonder JavaScript is het een gewone video met bediening. */
(function () {
  'use strict';
  var vak = document.querySelector('[data-uitleg]');
  if (!vak) return;
  var v = vak.querySelector('video');
  var speel = vak.querySelector('.uitleg-speel');
  var geluid = vak.querySelector('.uitleg-geluid');
  var tekst = geluid.querySelector('span');
  var rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !!(navigator.connection && navigator.connection.saveData);

  var zelfGepauzeerd = false;   // de bezoeker heeft zelf op pauze gedrukt: dan niet weer vanzelf starten
  var wijPauzeren = false;      // onze eigen pauze (uit beeld) telt niet als pauze van de bezoeker
  var inBeeld = false;
  var vanzelf = false;          // het afspelen werd door ons gestart (de video kwam in beeld), niet door de bezoeker

  function toonGeluid() {
    geluid.hidden = false;
    var aan = !v.muted;
    geluid.setAttribute('aria-pressed', String(aan));
    tekst.textContent = aan ? 'Geluid uit' : 'Geluid aan';
    vak.classList.toggle('uitleg-luid-aan', aan);
  }

  function start(metGeluid) {
    if (metGeluid) v.muted = false;
    var p = v.play();
    if (p && p.catch) p.catch(function () {
      vanzelf = false;
      // Afspelen geweigerd (bijvoorbeeld energiebesparing op een telefoon): dan de afspeelknop tonen.
      if (v.paused) { v.controls = false; speel.hidden = false; }
    });
  }

  geluid.addEventListener('click', function () {
    v.muted = !v.muted;
    if (!v.muted && v.paused) { zelfGepauzeerd = false; start(false); }
  });
  v.addEventListener('volumechange', toonGeluid);

  speel.addEventListener('click', function () {
    speel.hidden = true;
    v.controls = true;
    zelfGepauzeerd = false;
    start(true);
    v.focus({ preventScroll: true });
  });

  v.addEventListener('play', function () {
    zelfGepauzeerd = false; speel.hidden = true; v.controls = true; toonGeluid();
    // Meten: één keer per paginabezoek, en of de bezoeker zelf op afspelen drukte of de video vanzelf begon.
    if (window.PPMeet) window.PPMeet.eenmaal('video-afgespeeld', { start: vanzelf ? 'vanzelf' : 'zelf' });
    vanzelf = false;
  });
  v.addEventListener('pause', function () {
    if (wijPauzeren) { wijPauzeren = false; return; }
    if (!v.ended) zelfGepauzeerd = true;
  });

  if (rustig) {
    // Alleen de poster met onze eigen afspeelknop; de gewone bediening komt erbij zodra hij speelt.
    v.controls = false;
    speel.hidden = false;
    return;
  }

  if (!('IntersectionObserver' in window)) { toonGeluid(); return; }

  // Is iemand bezig met de keuzehulp (vraag 2 of verder)? Dan laat de video zich niet zien of horen:
  // niet laden, niet vanzelf spelen. De keuzehulp is dan het belangrijkste op de pagina.
  var wz = document.getElementById('vak');
  function wizardBezig() { return !!(wz && wz.dataset.stap && wz.dataset.stap !== '1'); }

  // Bijna in beeld: alvast laden. Pas na de eerste keer scrollen, zodat wie alleen de keuzehulp invult
  // de video niet voor niets binnenhaalt.
  function laadBijna() {
    window.removeEventListener('scroll', laadBijna);
    new IntersectionObserver(function (items, obs) {
      if (wizardBezig()) return;
      if (items.some(function (i) { return i.isIntersecting; })) {
        v.preload = 'auto';
        obs.disconnect();
      }
    }, { rootMargin: '250px 0px' }).observe(vak);
  }
  if (window.scrollY > 0) laadBijna(); else window.addEventListener('scroll', laadBijna, { passive: true });

  // Voor de helft in beeld: spelen. Uit beeld: pauzeren.
  new IntersectionObserver(function (items) {
    var i = items[items.length - 1];
    if (i.intersectionRatio >= 0.5 && !inBeeld) {
      inBeeld = true;
      if (v.paused && !v.ended && !zelfGepauzeerd && !wizardBezig()) { vanzelf = true; start(false); }
    } else if (!i.isIntersecting && inBeeld) {
      inBeeld = false;
      if (!v.paused) { wijPauzeren = true; v.pause(); }
    }
  }, { threshold: [0, 0.5] }).observe(vak);

  // Begint iemand aan de keuzehulp terwijl de video speelt: video op pauze.
  if (wz && 'MutationObserver' in window) {
    new MutationObserver(function () {
      if (wizardBezig() && !v.paused && v.muted) { wijPauzeren = true; v.pause(); }
    }).observe(wz, { attributes: true, attributeFilter: ['data-stap'] });
  }

  toonGeluid();
})();
