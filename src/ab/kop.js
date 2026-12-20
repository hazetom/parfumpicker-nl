/* A/B-test in de kop van elke pagina (alleen als een test in data/tests.json op "aan": true staat; build.py plakt dit dan inline in <head>,
   vóór de CSS, zodat de pagina meteen goed getekend wordt en niet verspringt). __AB_TESTS__ wordt door build.py vervangen door
   [[naam, [varianten], [gewichten] of null], ...]. Hier niets veranderen zonder docs/tests.md en tests/ab.test.js te lezen.
   Per test: de variant staat voor deze bezoeker vast in localStorage (sleutel pp-ab-<naam>), zonder cookie en zonder iets persoonlijks.
   Kan de browser niets bewaren, dan krijgt de bezoeker altijd de eerste variant (a): geen verdeling, geen verschil tussen pagina's.
   Resultaat: <html data-ab-<naam>="<variant>"> en window.PPAB = { naam: variant } (meet.js stuurt dat mee naar Umami). */
(function (T, w) {
  try {
    var d = w.document.documentElement, s = null, uit = {};
    try { s = w.localStorage; } catch (e) { s = null; }
    for (var i = 0; i < T.length; i++) {
      var naam = T[i][0], v = T[i][1], g = T[i][2], sleutel = 'pp-ab-' + naam, keuze = null;
      try { keuze = s ? s.getItem(sleutel) : null; } catch (e) { keuze = null; }
      if (v.indexOf(keuze) < 0) {
        keuze = v[0];                                   // kan er niets bewaard worden, dan blijft het variant a
        if (s) {
          var tot = 0, j;
          for (j = 0; j < v.length; j++) tot += g ? g[j] : 1;
          var r = Math.random() * tot, wie = v[v.length - 1];
          for (j = 0; j < v.length; j++) { r -= g ? g[j] : 1; if (r < 0) { wie = v[j]; break; } }
          try { s.setItem(sleutel, wie); keuze = wie; } catch (e) { keuze = v[0]; }
        }
      }
      d.setAttribute('data-ab-' + naam, keuze);
      uit[naam] = keuze;
    }
    w.PPAB = uit;
  } catch (e) { /* een test mag de pagina nooit stukmaken: dan geen attribuut, dus de gewone pagina */ }
})(__AB_TESTS__, window);
