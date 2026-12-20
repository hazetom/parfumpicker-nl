/* De klok van de uitlegvideo's. zet(t) zet elk element op tijdstip t (seconden); geen CSS-overgangen, dus elk frame ligt vast
   en elk frame is los te maken (de render werkt met meerdere browsers tegelijk).
   window.FILM komt uit pagina.py: formaat, scènes met hun tijden en inhoud, woorden, ondertitels, eind.
   Scènes registreren zich in window.SCENES (scenes.js); hier staan de gedeelde onderdelen. */
(() => {
  const F = window.FILM, LIG = F.formaat === 'liggend';
  const K = window.KERN = {};
  K.F = F; K.LIG = LIG; K.B = LIG ? 1920 : 1080; K.H = LIG ? 1080 : 1920;
  const $ = K.$ = id => document.getElementById(id);
  K.maak = (tag, cls, html, ouder) => { const el = document.createElement(tag); if (cls) el.className = cls; if (html != null) el.innerHTML = html; if (ouder) ouder.appendChild(el); return el; };

  // ---------- easing (dezelfde krommes als de productfilm) ----------
  function bezier(x1, y1, x2, y2) {
    const A = (a, b) => 1 - 3 * b + 3 * a, B = (a, b) => 3 * b - 6 * a, C = a => 3 * a;
    const f = (t, a, b) => ((A(a, b) * t + B(a, b)) * t + C(a)) * t, d = (t, a, b) => 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a);
    return x => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x;
      for (let i = 0; i < 10; i++) { const g = d(t, x1, x2); if (Math.abs(g) < 1e-6) break; t -= (f(t, x1, x2) - x) / g; }
      return f(Math.min(1, Math.max(0, t)), y1, y2); };
  }
  K.uit = bezier(.22, 1, .36, 1); K.inuit = bezier(.65, 0, .35, 1); K.naar = bezier(.55, 0, .85, .3); K.zacht = bezier(.4, 0, .2, 1);
  K.p = (t, s, d) => Math.min(1, Math.max(0, (t - s) / d));
  K.mx = (a, b, f) => a + (b - a) * f;

  // ---------- maten en plaatsen ----------
  const maat = new Map();
  K.grootte = el => { if (!maat.has(el)) maat.set(el, [el.offsetWidth, el.offsetHeight]); return maat.get(el); };   // zonder transform
  K.vergeet = el => maat.delete(el);
  K.zet2d = (el, cx, cy, s = 1, o = 1, extra = '', blur = 0) => {
    const [w, h] = K.grootte(el);
    el.style.transform = `translate(${cx - w / 2}px, ${cy - h / 2}px) scale(${s})${extra}`;
    el.style.opacity = o; el.style.filter = blur > .05 ? `blur(${blur}px)` : 'none';
  };
  // verschijnen: dekking, verschuiving en onscherpte in één (zoals in de productfilm)
  K.erin = (el, f, dy = 40, blur = 12, dx = 0, s0 = 1) => {
    el.style.opacity = f;
    el.style.transform = `translate(${dx * (1 - f)}px, ${dy * (1 - f)}px)` + (s0 !== 1 ? ` scale(${K.mx(s0, 1, f)})` : '');
    el.style.filter = (1 - f) * blur > .05 ? `blur(${(1 - f) * blur}px)` : 'none';
  };
  // weggaan aan het eind van een scène: omhoog, onscherp, doorzichtig. Geeft de voortgang terug.
  K.weg = (el, t, e, dy = -90, blur = 12, duur = .42) => {
    const w = K.naar(K.p(t, e - .06, duur));
    if (w > 0) { el.style.transform = `translateY(${dy * w}px)`; el.style.filter = `blur(${blur * w}px)`; el.style.opacity = 1 - w; }
    else { el.style.transform = 'none'; el.style.filter = 'none'; el.style.opacity = 1; }
    return w;
  };
  // pas een lettergrootte aan tot het element binnen de breedte past
  K.pasIn = (el, max, min, breed) => {
    const oud = [el.style.width, el.style.whiteSpace];
    el.style.width = 'max-content'; el.style.whiteSpace = 'nowrap';
    let s = max; el.style.fontSize = s + 'px';
    while (s > min && el.offsetWidth > breed) { s -= 2; el.style.fontSize = s + 'px'; }
    [el.style.width, el.style.whiteSpace] = oud;
    return s;
  };

  // ---------- geluidsmomenten: de scènes zetten hier hun effecten in; geluid.py leest ze uit ----------
  window.GELUID = [];
  K.geluid = (t, soort, db, pan = 0, extra = {}) => window.GELUID.push({ t: +t.toFixed(3), soort, db, pan, ...extra });

  // ---------- woorden en ankers ----------
  K.woord = i => F.woorden[Math.max(0, Math.min(F.woorden.length - 1, i))];

  // ---------- icoontjes (lucide, ISC) ----------
  K.icoon = (naam, maat, kleur, dikte = 2) => {
    const s = (F.iconen || {})[naam]; if (!s) return '';
    return s.replace(/width="\d+"/, `width="${maat}"`).replace(/height="\d+"/, `height="${maat}"`)
      .replace(/stroke="currentColor"/, `stroke="${kleur}"`).replace(/stroke-width="[\d.]+"/g, `stroke-width="${dikte}"`);
  };

  // ---------- logo (het echte logo van de site, met de golfjes los zodat ze kunnen verschijnen) ----------
  K.maakMerk = (id, ouder) => {
    const el = K.maak('div', 'merk abs', F.logo.replace(/id="(m[gp]\d|mblok)"/g, `id="${id}-$1"`) + '<span>ParfumPicker</span>', ouder);
    el.id = id; return el;
  };
  K.golfjes = (id, t, t0) => {
    [['mg0', .22, .32], ['mg1', .32, .32], ['mp0', .40, .26], ['mp1', .44, .26]].forEach(([g, v, d]) => {
      const f = K.uit(K.p(t, t0 + v, d)), el = document.getElementById(`${id}-${g}`); if (!el) return;
      el.style.opacity = f; el.setAttribute('transform', `translate(61 3) scale(${(.72 + .28 * f).toFixed(4)}) translate(-61 -3)`);
    });
  };

  // ---------- ondertitels: korte blokken op de stem ----------
  const OT = F.ondertitels.map((o, i, a) => { const n = a[i + 1];
    const tot = n && n.t - o.e < .6 ? n.t - .04 : Math.min(o.e + .4, n ? n.t - .04 : 1e9); return { ...o, van: o.t - .04, tot: o.groot ? 1e9 : tot }; });
  const OTY = LIG ? 955 : 1430, OTX = LIG ? 960 : 540;
  let otNu;
  function ondertitel(t) {
    const el = $('ot'), o = OT.find(o => t >= o.van && t < o.tot);
    if (o !== otNu) { el.innerHTML = o ? (LIG ? o.html.replace(/<br>/g, ' ') : o.html).replace(/([tfrvwy])([,.])/g, '$1<span class="kn">$2</span>') : ''; el.className = o && o.groot ? 'groot' : ''; otNu = o;
      el.style.fontSize = ''; let fs = parseFloat(getComputedStyle(el).fontSize);   // te breed: kleiner
      while (o && el.offsetWidth > (LIG ? 1680 : 1000) && fs > 40) { fs -= 2; el.style.fontSize = fs + 'px'; }
      K.vergeet(el); }
    if (!o) { el.style.opacity = 0; return; }
    const f = K.uit(K.p(t, o.van, .22)), weg = K.p(t, o.tot - .1, .1), slot = o.groot ? K.p(t, F.eind - .5, .5) : 0;
    const [w, h] = K.grootte(el);
    el.style.transform = `translate(${OTX - w / 2}px, ${OTY - h / 2 + 18 * (1 - f)}px) scale(${K.mx(.94, 1, f)})`;
    el.style.opacity = Math.min(f, 1 - weg) * (1 - slot);
  }

  // ---------- klein logo bovenin, in de middelste scènes ----------
  let klein = null;
  function kleinLogo(t) {
    if (!klein) return;
    let o = 0;
    for (const sc of F.scenes) {
      if (!sc.logo) continue;
      const aan = K.uit(K.p(t, sc.s + .15, .5)), uit = K.naar(K.p(t, sc.e - .1, .35));
      const vorigAan = F.scenes[sc.i - 1] && F.scenes[sc.i - 1].logo, volgAan = F.scenes[sc.i + 1] && F.scenes[sc.i + 1].logo;
      if (t >= sc.s - .2 && t < sc.e + .5) o = Math.max(o, (vorigAan ? 1 : aan) * (volgAan ? 1 : 1 - uit));
    }
    const [x, y] = LIG ? [120 + K.grootte(klein)[0] / 2, 76] : [540, 112];
    K.zet2d(klein, x, y, 1, o);
    K.golfjes('klein', t, -10);
  }

  // ================= opbouw =================
  const SC = [];
  K.start = () => {
    document.body.classList.add(F.formaat);
    // alle scènes opbouwen; elke scène krijgt een eigen laag
    F.scenes.forEach((sc, i) => {
      sc.i = i;
      const laag = K.maak('div', 'scene', null, $('lagen')); laag.dataset.soort = sc.soort;
      const def = window.SCENES[sc.soort]; if (!def) throw new Error('onbekende scène: ' + sc.soort);
      const zet = def(sc, laag, K);
      SC.push({ sc, laag, zet });
      if (i > 0 && sc.soort !== 'eind') K.geluid(sc.s - .04, 'swoosh', -27, 0, { d: .6, f0: 300, f1: 3200, piek: .5 });
    });
    if (F.scenes.some(s => s.logo)) { klein = K.maakMerk('klein', $('vast')); }
    window.EIND = F.eind;
  };

  window.zet = function (t) {
    for (const { sc, laag, zet } of SC) {
      const actief = t >= sc.s - .05 && t < sc.e + .7;
      laag.style.display = actief ? 'block' : 'none';
      if (actief) zet(t);
    }
    if (window.TELEFOON) window.TELEFOON(t);
    kleinLogo(t);
    // flits naar crème aan het eind
    $('flits').style.opacity = K.p(t, F.eind - .45, .45);
    // filmkorrel
    const n = Math.floor(t * 30);
    $('korrel').style.backgroundPosition = `${(n * 397) % 113}px ${(n * 211) % 97}px`;
    ondertitel(t);
  };
})();
