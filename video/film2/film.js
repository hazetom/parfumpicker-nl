/* De klok van de productfilm. zet(t) zet elk element op tijdstip t (seconden); geen CSS-overgangen, dus elk frame ligt vast.
   Elke beweging hangt aan een woord in de stem: CUES.zinnen[i] = { s, e } (begin en eind van zin i). */
(() => {
  const CU = window.CUES, C = CU.zinnen, EIND = CU.eind, TIK = window.TIK;
  // indeling: staand is de standaard, de liggende versie geeft window.LAYOUT mee
  const L = Object.assign({ eenRegel: false, P: null, merkGroot: [540, 250, 1.7], merkKleinY: 150, merkEind: [540, 212, 1.7], url: [540, 296],
    slot: null, trechter: [540, 330], kolX: [30, 250, 470, 690, 905], kolV: [34, 58, 26, 47, 38], kolO: [.10, .15, .07, .13, .09], kolB: [0, 1.5, 3.5, 0, 2] },
    window.LAYOUT || {});
  const $ = id => document.getElementById(id);
  const woord = (i, f) => C[i].s + (C[i].e - C[i].s) * f;

  // ---------- easing ----------
  function bezier(x1, y1, x2, y2) {
    const A = (a, b) => 1 - 3 * b + 3 * a, B = (a, b) => 3 * b - 6 * a, K = a => 3 * a;
    const f = (t, a, b) => ((A(a, b) * t + B(a, b)) * t + K(a)) * t, d = (t, a, b) => 3 * A(a, b) * t * t + 2 * B(a, b) * t + K(a);
    return x => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x;
      for (let i = 0; i < 10; i++) { const g = d(t, x1, x2); if (Math.abs(g) < 1e-6) break; t -= (f(t, x1, x2) - x) / g; }
      return f(Math.min(1, Math.max(0, t)), y1, y2); };
  }
  const uit = bezier(.22, 1, .36, 1), inuit = bezier(.65, 0, .35, 1), naar = bezier(.55, 0, .85, .3), zacht = bezier(.4, 0, .2, 1);
  const p = (t, s, d) => Math.min(1, Math.max(0, (t - s) / d));
  const mx = (a, b, f) => a + (b - a) * f;

  const maat = new Map();
  const grootte = el => { if (!maat.has(el)) { const r = el.getBoundingClientRect(); maat.set(el, [r.width, r.height]); } return maat.get(el); };
  function zet2d(el, cx, cy, s = 1, o = 1, extra = '', blur = 0) {
    const [w, h] = grootte(el);
    el.style.transform = `translate(${cx - w / 2}px, ${cy - h / 2}px) scale(${s})${extra}`;
    el.style.opacity = o; el.style.filter = blur > .05 ? `blur(${blur}px)` : 'none';
  }
  // verschijnen: dekking, verschuiving en onscherpte in één
  function erin(el, f, dy = 40, blur = 12, dx = 0) {
    el.style.opacity = f; el.style.transform = `translate(${dx * (1 - f)}px, ${dy * (1 - f)}px)`;
    el.style.filter = (1 - f) * blur > .05 ? `blur(${(1 - f) * blur}px)` : 'none';
  }

  // ---------- momenten ----------
  const T_NIET = C[2].s, T_MERK = CU.merk, T3 = C[3].s - .25;
  const t0 = C[3].s + .25, tEind = C[5].s - .25, DELTA = (tEind - t0) / 6;
  const TK = [0, 1, 2, 3, 4, 5].map(k => t0 + k * DELTA);
  const D0 = C[5].s - .15, E0 = C[6].s - .15, F0 = C[8].s - .3;

  // ---------- telefoon ----------
  const P = L.P || {
    in: { x: 540, y: 2550, rx: 38, ry: -14, rz: -14, s: 1 },
    held: { x: 540, y: 880, rx: 5, ry: -11, rz: 2, s: .9 },
    zij: { x: 700, y: 850, rx: 6, ry: -17, rz: 3, s: .86 },
    duik: { x: 600, y: 800, rx: 0, ry: 0, rz: 0, s: 3.4 },
    laag: { x: 540, y: 2550, rx: 30, ry: 14, rz: 10, s: .94 },
    eind: { x: 540, y: 880, rx: 4, ry: 11, rz: -2, s: .84 },
  };
  const SLEUTELS = [
    [T_NIET + .05, P.in, null], [T_NIET + 1.05, P.held, uit], [T3, P.held, null], [T3 + .85, P.zij, inuit],
    [E0, P.zij, null], [E0 + .55, P.duik, naar], [F0 + .19, P.duik, null], [F0 + .2, P.laag, null], [F0 + 1.15, P.eind, uit],
  ];
  function pose(t) {
    let a = SLEUTELS[0], b = null;
    for (let i = 0; i < SLEUTELS.length; i++) { if (SLEUTELS[i][0] <= t) a = SLEUTELS[i]; else { b = SLEUTELS[i]; break; } }
    let q = a[1];
    if (b && b[2]) { const f = b[2](p(t, a[0], b[0] - a[0])); q = {}; for (const k in a[1]) q[k] = mx(a[1][k], b[1][k], f); }
    const rust = t < E0 || t > F0 + .5 ? 1 : 0;
    return { ...q, ry: q.ry + rust * 1.6 * Math.sin(t * .55), rx: q.rx + rust * .9 * Math.sin(t * .42 + 1), y: q.y + rust * 8 * Math.sin(t * .5 + .3) };
  }
  const telEl = $('tel'), schermEl = $('scherm');
  const SCHAAL = 1075 / 844, XOFF = (482 - 390 * SCHAAL) / 2;
  const opScherm = ([x, y]) => [x * SCHAAL + XOFF, y * SCHAAL];

  // alle schermen vooraf laden en stapelen
  const NAMEN = ['start', 'v1', 'v1k', 'v2', 'v2k', 'v3', 'v3k', 'v4', 'v4k', 'v5', 'v5k', 'v6', 'v6k', 'reken1', 'reken2', 'reken3'];
  const img = {};
  const voor = $('sA');
  NAMEN.forEach(n => { const i = document.createElement('img'); i.src = `/film2/schermen/${n}.png`; i.style.opacity = 0; schermEl.insertBefore(i, voor); img[n] = i; });
  $('sA').remove(); $('sB').remove();
  const SCHERMEN = [[-99, 'start', 'glij']];
  TK.forEach((T, k) => { SCHERMEN.push([T, 'v' + (k + 1), k === 0 ? 'vaag' : 'glij']); SCHERMEN.push([T + .5 * DELTA, 'v' + (k + 1) + 'k', 'vaag']); });
  SCHERMEN.push([D0 + .18, 'reken1', 'glij'], [D0 + .8, 'reken2', 'vaag'], [D0 + 1.4, 'reken3', 'vaag'], [F0 + .1, 'start', 'direct']);
  const TIKKEN = TK.map((T, k) => [T + .38 * DELTA, TIK['v' + (k + 1)]]).concat([[D0, TIK.v6k]]);
  // merktekens op de tikplekken, om de zwevende antwoorden vanaf de goede plek te laten vertrekken
  const MERK = TK.map((T, k) => { const m = document.createElement('div'); m.className = 'mark'; const [x, y] = opScherm(TIK['v' + (k + 1)]);
    m.style.left = x + 'px'; m.style.top = y + 'px'; schermEl.appendChild(m); return m; });
  const midden = $('mMidden');
  const plek = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  function schermen(t) {
    let i = 0; for (let j = 0; j < SCHERMEN.length; j++) if (SCHERMEN[j][0] <= t) i = j;
    const [ts, naam, soort] = SCHERMEN[i], vorig = i > 0 ? SCHERMEN[i - 1][1] : null;
    const duur = soort === 'glij' ? .3 : soort === 'vaag' ? .14 : .001, f = p(t, ts, duur);
    NAMEN.forEach(n => { img[n].style.opacity = 0; });
    const nu = img[naam];
    if (f < 1 && vorig && vorig !== naam) {
      const v = img[vorig], g = uit(f);
      v.style.opacity = 1; v.style.transform = `translateX(calc(-50% + ${soort === 'glij' ? -90 * g : 0}px))`;
      nu.style.opacity = soort === 'glij' ? g : f; nu.style.transform = `translateX(calc(-50% + ${soort === 'glij' ? 170 * (1 - g) : 0}px))`;
      v.style.zIndex = 1; nu.style.zIndex = 2;
    } else { nu.style.opacity = 1; nu.style.transform = 'translateX(-50%)'; nu.style.zIndex = 2; }
    // tik
    const tik = $('tik'); tik.style.opacity = 0;
    TIKKEN.forEach(([tt, pos]) => { const f2 = p(t, tt - .06, .42); if (f2 > 0 && f2 < 1) {
      const [x, y] = opScherm(pos); tik.style.left = x + 'px'; tik.style.top = y + 'px';
      tik.style.opacity = f2 < .2 ? f2 / .2 : 1 - (f2 - .2) / .8; tik.style.transform = `scale(${mx(.35, 1.35, uit(f2))})`; } });
  }

  const PIL = [0, 1, 2, 3, 4, 5].map(k => $('pil' + k));
  // ---------- muur van parfumnamen ----------
  const KOL = L.kolX.map((x, i) => ({ x, v: L.kolV[i], o: L.kolO[i], b: L.kolB[i] }));
  // meten pas bij het eerste frame, als de letters geladen zijn
  let SLOT = null;
  function klaarMaken() {
    KOL.forEach((k, i) => { const el = $('kol' + i); el.style.left = k.x + 'px'; el.style.opacity = k.o; if (k.b) el.style.filter = `blur(${k.b}px)`; k.el = el; k.h = el.scrollHeight / 2; });
    SLOT = PIL.map((el, k) => { const [w] = grootte(el); return L.slot ? [L.slot.rechts - w / 2, L.slot.y0 + k * L.slot.dy] : [70 + w / 2, 340 + k * 108]; });
  }

  // ---------- zwevende antwoorden ----------
  const DRAAI = [-3, 2, -2, 3, -1.5, 2.2];

  // ---------- ondertitels: korte blokken op de stem ----------
  const OT = CU.ondertitels.map((o, i, a) => { const n = a[i + 1];
    const tot = n && n.t - o.e < .6 ? n.t - .04 : Math.min(o.e + .4, n ? n.t - .04 : 1e9); return { ...o, van: o.t - .04, tot }; });
  let otNu = null;
  function ondertitel(t) {
    const el = $('ot'), o = OT.find(o => t >= o.van && t < o.tot);
    if (o !== otNu) { el.innerHTML = o ? (L.eenRegel ? o.tekst.replace(/<br>/g, ' ') : o.tekst) : ''; el.className = o && o.groot ? 'groot' : ''; otNu = o; maat.delete(el); }
    if (!o) { el.style.opacity = 0; return; }
    const f = uit(p(t, o.van, .22)), weg = p(t, o.tot - .1, .1), slot = o.groot ? p(t, EIND - .5, .5) : 0;
    const [w, h] = grootte(el);
    el.style.transform = `translate(${-w / 2}px, ${-h / 2 + 18 * (1 - f)}px) scale(${mx(.94, 1, f)})`;
    el.style.opacity = Math.min(f, 1 - weg) * (1 - slot);
  }

  // ================= zet(t) =================
  window.zet = function (t) {
    if (!SLOT) klaarMaken();
    // ---- opening: parfumnamen en grote letters ----
    const muurWeg = naar(p(t, T_NIET, .5));
    KOL.forEach((k, i) => {
      const y = -((k.v * t + 260 * uit(p(t, C[1].s, .9)) * (1 + i * .25)) % k.h) - 1600 * muurWeg * (1 + i * .1);
      k.el.style.transform = `translateY(${y}px)`;
    });
    $('muur').style.opacity = uit(p(t, 0, .8)) * (1 - muurWeg);
    $('zacht').style.opacity = 1 - muurWeg;
    const fr = [0, .1, .3, .5, .6, .8], zinWeg = naar(p(t, C[1].s - .08, .38));
    CU.a_woorden.forEach((w, i) => erin($('z' + i), uit(p(t, w - .05, .5)), 50, 14));
    $('zin1').style.transform = `translateY(${-150 * zinWeg}px)`; $('zin1').style.opacity = 1 - zinWeg;
    $('zin1').style.filter = zinWeg > .01 ? `blur(${10 * zinWeg}px)` : 'none';
    const fl = uit(p(t, C[1].s, .55)), lastigWeg = naar(p(t, T_NIET, .42));
    $('l0').style.opacity = fl; $('l0').style.transform = `scale(${mx(1.08, 1, fl)})`; $('l0').style.filter = fl < .99 ? `blur(${14 * (1 - fl)}px)` : 'none';
    const fq = uit(p(t, C[1].s + .16, .5));
    $('l1').style.opacity = fq; $('l1').style.transform = `rotate(${-14 * (1 - fq)}deg) translateY(${30 * (1 - fq)}px)`;
    $('lastig').style.transform = `translateY(${-1150 * lastigWeg}px)`; $('lastig').style.opacity = 1 - p(t, T_NIET + .1, .3); $('lastig').style.filter = lastigWeg > .01 ? `blur(${22 * lastigWeg}px)` : 'none';

    // ---- het merk: verschijnt op "ParfumPicker", gaat weg als de telefoon komt (daar staat het logo in de wizard), en komt terug op de eindkaart ----
    const fm = uit(p(t, T_MERK, .5)), merkWeg = naar(p(t, T3, .45)), fe = uit(p(t, F0 + .15, .55)), eind = t >= F0;
    const [gx, gy, gs] = L.merkGroot, [ex, ey, es] = L.merkEind;
    if (!eind) zet2d($('merk'), gx, gy + 24 * (1 - fm) - 50 * merkWeg, gs, fm * (1 - merkWeg), '', 10 * (1 - fm) + 8 * merkWeg);
    else zet2d($('merk'), ex, ey + 24 * (1 - fe), es, fe, '', 10 * (1 - fe));
    // de gouden golfjes na het blok: binnenste, buitenste, dan de puntjes (rond het midden van de golfjes)
    const t0 = eind ? F0 + .15 : T_MERK;
    [['mg0', .22, .32], ['mg1', .32, .32], ['mp0', .40, .26], ['mp1', .44, .26]].forEach(([id, v, d]) => {
      const f = uit(p(t, t0 + v, d)), el = $(id);
      el.style.opacity = f; el.setAttribute('transform', `translate(61 3) scale(${(.72 + .28 * f).toFixed(4)}) translate(-61 -3)`);
    });
    const fu = uit(p(t, F0 + .5, .5));
    zet2d($('url'), L.url[0], L.url[1] + 16 * (1 - fu), 1, fu);

    // ---- de telefoon ----
    const q = pose(t);
    const zicht = t < T_NIET + .05 ? 0 : (t < E0 + .4 ? 1 : (t < F0 + .2 ? Math.max(0, 1 - p(t, E0 + .4, .15)) : 1));
    telEl.style.transform = `translate(${q.x - 255}px, ${q.y - 551.5}px) rotateX(${q.rx}deg) rotateY(${q.ry}deg) rotateZ(${q.rz}deg) scale(${q.s})`;
    telEl.style.opacity = zicht;
    $('glans').style.background = `linear-gradient(${118 + q.ry * 2.2}deg, rgba(255,255,255,.20) 0%, rgba(255,255,255,0) 36%, rgba(255,255,255,0) 72%, rgba(255,255,255,.09) 100%)`;
    const vl = $('vloer'), vloerO = zicht * Math.max(0, 1 - Math.abs(q.y - 1050) / 900) * (q.s < 1.3 ? 1 : 0);
    vl.style.transform = `translate(${q.x - 310 + q.ry * 3}px, ${q.y + 520 * q.s}px) scale(${q.s * .95})`; vl.style.opacity = vloerO;
    if (zicht > 0) schermen(t);

    $('kop').style.opacity = 0;

    // ---- zwevende antwoorden ----
    PIL.forEach((el, k) => {
      const L = TK[k] + .5 * DELTA, f = uit(p(t, L, .62));
      if (t < L) { el.style.opacity = 0; return; }
      const [sx, sy] = plek(MERK[k]);
      let [x, y] = SLOT[k]; x = mx(sx, x, f); y = mx(sy, y, f) - 70 * Math.sin(Math.PI * f);
      y += 4 * Math.sin(t * 1.3 + k) * f;
      let s = mx(.5, 1, f), o = Math.min(1, f * 4), r = DRAAI[k] * f;
      const fa = naar(p(t, D0 + .12 + k * .06, .5));
      if (fa > 0) { const [cx, cy] = plek(midden); x = mx(x, cx, fa); y = mx(y, cy, fa); s *= mx(1, .3, fa); o *= 1 - fa; }
      zet2d(el, x, y, s, o, ` rotate(${r}deg)`, fa > 0 ? 3 * fa : 0);
    });

    // ---- de trechter: echte getallen uit de engine ----
    const trWeg = naar(p(t, E0, .3));
    for (let i = 0; i < 4; i++) {
      const f = uit(p(t, D0 + .45 + i * .36, .5)), el = $('tel' + i);
      erin(el, f, 36, 10);
      const pijl = el.previousElementSibling; if (pijl) pijl.style.opacity = f;
    }
    zet2d($('trechter'), L.trechter[0], L.trechter[1] - 40 * trWeg, 1, 1 - trWeg);

    // ---- de uitslag in grote letters ----
    const flits = Math.min(naar(p(t, E0 + .28, .27)), 1 - uit(p(t, E0 + .55, .45)));
    const eindFlits = p(t, EIND - .45, .45);
    $('flits').style.opacity = Math.max(t > E0 + .28 && t < E0 + 1.1 ? flits : 0, eindFlits);
    const uAan = t >= E0 + .55 ? 1 : 0, uWeg = naar(p(t, F0, .45));
    const fles = $('fles');
    fles.style.opacity = uAan * (1 - uWeg);
    fles.style.transform = `translateX(${90 * uWeg}px) scale(${mx(1.07, 1, uit(p(t, E0 + .55, 1.4))) + .03 * p(t, E0 + .55, 7)})`;
    fles.style.transformOrigin = '75% 75%';
    const uit1 = (el, s, dy, dx = 0) => { const f = uit(p(t, s, .6)); erin(el, f * (1 - uWeg), dy, 14, dx);
      if (uWeg > 0) el.style.transform = `translate(0, ${-70 * uWeg}px)`; };
    uit1($('u-label'), E0 + .65, 0, -30);
    uit1($('u-n1'), woord(6, .5), 70); uit1($('u-n2'), C[7].s + .05, 70);
    uit1($('u-sub'), C[7].s + .45, 24);
    $('u-red').style.opacity = 0;

    // ---- eindkaart ----
    $('epil0').style.opacity = 0; $('epil1').style.opacity = 0;

    // ---- filmkorrel ----
    const n = Math.floor(t * 30);
    $('korrel').style.backgroundPosition = `${(n * 397) % 113}px ${(n * 211) % 97}px`;
    ondertitel(t);
  };
  window.EIND = EIND;
})();
