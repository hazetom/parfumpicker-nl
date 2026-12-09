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
