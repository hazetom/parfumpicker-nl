(function(){
  "use strict";
  // Productfoto die niet laadt: vervang door de lokale fallbackfoto (data-fallback), één keer, met het bestaande label.
  function useFallback(img){
    var fb = img.getAttribute("data-fallback");
    if (!fb || img.getAttribute("data-fallback-done")) return;
    img.setAttribute("data-fallback-done", "1");
    img.removeAttribute("srcset");
    img.alt = "";
    img.classList.add("bottle-photo-fallback");
    img.src = fb;
    var parent = img.parentNode;
    if (parent && !img.hasAttribute("data-fallback-nolabel") && !parent.querySelector(".photo-label")) {
      var label = document.createElement("span");
      label.className = "photo-label";
      label.textContent = "Geen productfoto gevonden";
      parent.insertBefore(label, img.nextSibling);
    }
  }
  // error bubbelt niet: luister in de capture-fase, dan dekt dit ook foto's die de wizard later toevoegt.
  document.addEventListener("error", function(e){
    if (e.target && e.target.tagName === "IMG") useFallback(e.target);
  }, true);
  // Foto's die al mislukt waren voordat dit script draaide.
  Array.prototype.forEach.call(document.querySelectorAll("img[data-fallback]"), function(img){
    if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) useFallback(img);
  });
})();
(function(){
  "use strict";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var items = document.querySelectorAll(".reveal");
  if (!items.length) return;
  if (reduceMotion || !("IntersectionObserver" in window)) {
    items.forEach(function(el){ el.classList.add("is-visible"); });
    return;
  }
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  items.forEach(function(el){ io.observe(el); });
})();
/* De wizard op de homepage. Bij binnenkomst laadt de homepage geen engine, wizardcode of gegevens.
   Die komen bij de eerste interactie met de hero, of eerder op een rustig moment (niet bij Save-Data).
   Staat er al een toestand in het adres (een gedeelde link, of terug in de browser), dan meteen. */
(function(){
  "use strict";
  var cfg = window.PP_CONFIG && window.PP_CONFIG.laad;
  var hero = document.getElementById("hero");
  if (!cfg || !hero) return;
  var html = document.documentElement;
  var code = null, data = null;

  function script(src){
    return new Promise(function(ok, fout){
      var s = document.createElement("script");
      s.src = src; s.async = false;
      s.onload = ok; s.onerror = fout;
      document.head.appendChild(s);
    });
  }
  function laadCode(){
    if (code) return code;
    var css = new Promise(function(ok){
      var l = document.createElement("link");
      l.rel = "stylesheet"; l.href = cfg.css;
      l.onload = ok; l.onerror = ok;
      document.head.appendChild(l);
    });
    // async=false: de scripts draaien in volgorde, ook al laden ze tegelijk.
    var js = Promise.all(cfg.js.map(script));
    data = script(cfg.data).then(function(){
      window.dispatchEvent(new Event("pp-bronnen"));
    }, function(){
      window.dispatchEvent(new Event("pp-bronnen-fout"));
    });
    code = Promise.all([css, js]);
    return code;
  }
  function klaar(){ return !!(window.PPW && window.PPW.klaarVoorStart); }

  function open(keuze){
    var start = function(){ window.PPW.start(keuze); };
    if (klaar()) {
      var vt = document.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (vt) document.startViewTransition(start); else start();
      return;
    }
    // Nog niet geladen: het vak wisselt meteen (binnen de tik), de vraag volgt zodra de code er is.
    // De sitekop en de rest van de pagina blijven staan.
    html.classList.add("wz-aan", "wz-laadt");
    hero.hidden = true;
    var balk = document.getElementById("wz-balk"); if (balk) balk.hidden = false;
    laadCode().then(start, function(){
      html.classList.remove("wz-laadt");
      var wz = document.getElementById("wz");
      if (wz) { wz.hidden = false; wz.innerHTML = '<p class="wz-fout">De keuzehulp kon niet laden. Controleer je verbinding en <a href="">probeer het opnieuw</a>.</p>'; }
    });
  }

  // Vraag 1 bestaat uit gewone knoppen: klik, tik, Enter en spatie kiezen; pijltjes kiezen niets.
  hero.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("button[data-voor]");
    if (b) open(b.getAttribute("data-voor"));
  });
  // Eerste teken van interesse: alvast laden, zodat de tik direct reageert.
  ["pointerdown", "pointerover", "focusin", "touchstart"].forEach(function(ev){
    hero.addEventListener(ev, function(){ laadCode(); }, { once: true, passive: true });
  });

  if (/[?&](stap|voor)=/.test(location.search)) {
    laadCode().then(function(){ window.PPW.start(null); });
    return;
  }
  // Rustig moment: na het laden, als de browser niets te doen heeft. Niet bij Save-Data.
  var c = navigator.connection;
  if (c && (c.saveData || /2g/.test(c.effectiveType || ""))) return;
  window.addEventListener("load", function(){
    setTimeout(function(){
      var ric = window.requestIdleCallback || function(f){ return setTimeout(f, 1); };
      ric(function(){ laadCode(); }, { timeout: 4000 });
    }, 2500);
  });
})();
/* "Start ParfumPicker": op de homepage naar de hero en de focus op vraag 1, zonder herladen.
   Elders gewoon de link naar /. Staat de wizard al open, dan blijft hij open. */
(function(){
  "use strict";
  var hero = document.getElementById("hero");
  if (!hero) return;
  // Zolang het vak in beeld staat, is "Start ParfumPicker" in de kop overbodig. De CSS verbergt hem
  // dan (zonder verspringen) als de wizard bezig is.
  var vak = document.getElementById("wizard");
  if (vak && "IntersectionObserver" in window) {
    new IntersectionObserver(function(es){
      document.documentElement.classList.toggle("vak-in-beeld", es[0].isIntersecting);
    }, { rootMargin: "-80px 0px -35% 0px" }).observe(vak);
  }
  document.addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest("a[data-start]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    var nav = document.getElementById("mobileNav");
    if (nav) nav.classList.remove("open");
    var stil = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var podium = document.getElementById("wizard") || hero;
    podium.scrollIntoView({ behavior: stil ? "auto" : "smooth", block: "start" });
    // Staat de wizard al open, dan alleen terug naar het vak; de antwoorden blijven staan.
    if (document.documentElement.classList.contains("wz-aan")) return;
    var eerste = hero.querySelector("button[data-voor]");
    if (eerste) eerste.focus({ preventScroll: true });
  });
})();
/* Bekende geuren: tabbladen Voor haar en Voor hem (pijltjes, Home en End), en per rij een pijlknop
   die een stuk verder schuift. Zonder js staan beide rijen gewoon onder elkaar. */
(function(){
  "use strict";
  document.querySelectorAll("[data-tabs]").forEach(function(sec){
    var lijst = sec.querySelector("[role=tablist]");
    if (!lijst) return;
    var tabs = [].slice.call(lijst.querySelectorAll("[role=tab]"));
    var panelen = tabs.map(function(t){ return document.getElementById(t.getAttribute("aria-controls")); });
    panelen.forEach(function(p){ p.setAttribute("role", "tabpanel"); });
    function kies(i, focus){
      tabs.forEach(function(t, j){
        var aan = j === i;
        t.setAttribute("aria-selected", aan ? "true" : "false");
        t.tabIndex = aan ? 0 : -1;
        panelen[j].hidden = !aan;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function(t, i){
      t.addEventListener("click", function(){ kies(i, false); });
      t.addEventListener("keydown", function(e){
        var n = tabs.length, j = null;
        if (e.key === "ArrowRight") j = (i + 1) % n;
        else if (e.key === "ArrowLeft") j = (i - 1 + n) % n;
        else if (e.key === "Home") j = 0;
        else if (e.key === "End") j = n - 1;
        if (j === null) return;
        e.preventDefault();
        kies(j, true);
      });
    });
    lijst.hidden = false;
    sec.classList.add("tabs-aan");
    kies(0, false);
  });
  document.querySelectorAll(".scroll-next").forEach(function(b){
    var rij = document.getElementById(b.getAttribute("aria-controls"));
    if (!rij) return;
    var wrap = b.parentElement;
    function stand(){
      var eind = rij.scrollLeft + rij.clientWidth >= rij.scrollWidth - 4;
      wrap.classList.toggle("aan-eind", eind);
      b.disabled = eind;
    }
    b.addEventListener("click", function(){
      var stil = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      rij.scrollBy({ left: Math.max(240, rij.clientWidth * 0.8), behavior: stil ? "auto" : "smooth" });
    });
    rij.addEventListener("scroll", stand, { passive: true });
    window.addEventListener("resize", stand);
    stand();
  });
})();
