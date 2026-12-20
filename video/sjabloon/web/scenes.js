/* De scènebibliotheek. Elke scène krijgt (sc, laag, K): sc komt uit het script (via pagina.py, met de tijden al ingevuld),
   laag is de div van de scène, K de gedeelde onderdelen uit kern.js. Een scène bouwt zijn DOM en geeft zet(t) terug.
   Tekst in beeld komt altijd uit het script; hier staat alleen de vorm. */
(() => {
  const S = window.SCENES = {};

  // ======================= TITEL: grote letters, woord voor woord op de stem =======================
  S.titel = (sc, laag, K) => {
    const { LIG, maak } = K;
    const rel = t => t - sc.s;
    // optioneel: de muur van echte parfumnamen, zoals aan het begin van de productfilm
    let KOL = [];
    if (sc.muur) {
      const muur = maak('div', 'muur', null, laag), NK = LIG ? 8 : 5, PK = LIG ? 90 : 150, namen = K.F.namen;
      const X = LIG ? [20, 255, 490, 725, 960, 1195, 1430, 1665] : [30, 250, 470, 690, 905];
      const V = LIG ? [34, 58, 26, 47, 38, 52, 30, 44] : [34, 58, 26, 47, 38];
      const O = LIG ? [.10, .15, .07, .13, .09, .12, .08, .11] : [.10, .15, .07, .13, .09];
      const BL = LIG ? [0, 1.5, 3.5, 0, 2, 0, 3, 1] : [0, 1.5, 3.5, 0, 2];
      for (let k = 0; k < NK; k++) {
        const el = maak('div', 'kol', namen.slice(k * PK, (k + 1) * PK).concat(namen.slice(k * PK, (k + 1) * PK)).map(n => `<p>${n}</p>`).join(''), muur);
        el.style.left = X[k] + 'px'; el.style.opacity = O[k]; if (BL[k]) el.style.filter = `blur(${BL[k]}px)`;
        KOL.push({ el, v: V[k], h: 0 });
      }
      KOL.muur = muur;
      maak('div', 'zacht', null, laag).id = 'zacht' + sc.i;
    }
    const h1 = maak('h1', 'groot', null, laag);
    const W = [];
    sc.kop.forEach((regel, r) => {
      if (r) h1.appendChild(document.createElement('br'));
      regel.forEach((w, j) => {
        if (j) h1.appendChild(document.createTextNode(' '));
        const sp = maak('span', null, w.em ? `<i>${w.w}</i>` : w.w, h1); W.push({ el: sp, t: w.t });
      });
    });
    const breed = LIG ? 1640 : 912, kort = sc.kop.length === 1 && sc.kop[0].map(w => w.w).join(' ').length <= 9;
    let klaar = false;
    function meet() {
      K.pasIn(h1, kort ? (LIG ? 340 : 330) : (LIG ? 196 : 176), 60, breed);
      const h = h1.getBoundingClientRect().height;
      h1.style.top = ((LIG ? 470 : 790) - h / 2) + 'px';
      KOL.forEach(k => { k.h = k.el.scrollHeight / 2; });
      klaar = true;
    }
    if (kort) K.geluid(W[0].t - .02, 'dof', -21);
    return t => {
      if (!klaar) meet();
      W.forEach(w => K.erin(w.el, K.uit(K.p(t, w.t - .05, .5)), 50, 14));
      const weg = K.naar(K.p(t, sc.e - .08, .38));
      h1.style.transform = `translateY(${-150 * weg}px)`; h1.style.opacity = 1 - weg;
      h1.style.filter = weg > .01 ? `blur(${10 * weg}px)` : 'none';
      if (KOL.length) {
        const muurWeg = K.naar(K.p(t, sc.e, .5)), r = rel(t);
        KOL.forEach((k, i) => {
          const y = -((k.v * r + 260 * K.uit(K.p(r, .8, .9)) * (1 + i * .25)) % k.h) - 1600 * muurWeg * (1 + i * .1);
          k.el.style.transform = `translateY(${y}px)`;
        });
        KOL.muur.style.opacity = K.uit(K.p(t, sc.s, .8)) * (1 - muurWeg);
        document.getElementById('zacht' + sc.i).style.opacity = 1 - muurWeg;
      }
    };
  };

  // ======================= NAAST ELKAAR: twee kolommen vergelijken =======================
  S.naast = (sc, laag, K) => {
    const { LIG, maak } = K;
    const M = LIG ? { x: [190, 990], w: 740, top: 150, h: 690, kop: [26, 150], rij0: 200, rijH: 456 }
                  : { x: [60, 555], w: 465, top: 260, h: 940, kop: [40, 200], rij0: 270, rijH: 640 };
    const kaarten = [sc.links, sc.rechts].map((kop, k) => {
      const el = maak('div', 'kaart', null, laag);
      Object.assign(el.style, { left: M.x[k] + 'px', top: M.top + 'px', width: M.w + 'px', height: M.h + 'px' });
      const h2 = maak('h2', null, kop, el);
      return { el, h2 };
    });
    const of = maak('div', 'of', 'of', laag);
    const n = sc.rijen.length, rijH = M.rijH / n;
    const strepen = [], rijen = sc.rijen.map((r, j) => {
      const y = M.rij0 + j * rijH;
      const cellen = [r.links, r.rechts].map((tekst, k) => {
        if (j === 0) strepen.push(Object.assign(maak('div', 'streep', null, kaarten[k].el).style, { top: (y - 1) + 'px' }));
        const c = maak('div', 'cel', (r.label ? `<b>${r.label}</b>` : '') + `<span>${tekst}</span>`, kaarten[k].el);
        Object.assign(c.style, { top: y + 'px', height: rijH + 'px' });
        if (j < n - 1) Object.assign(maak('div', 'streep', null, kaarten[k].el).style, { top: (y + rijH - 1) + 'px' });
        return c;
      });
      K.geluid(r.t, 'tik', -28, -.25, { f: 2300 + 140 * j }); K.geluid(r.t + .14, 'tik', -29, .25, { f: 2450 + 140 * j });
      return { cellen, t: r.t };
    });
    let klaar = false;
    function meet() {
      kaarten.forEach(({ h2 }) => {
        K.pasIn(h2, LIG ? 104 : 112, 48, M.w - 80);
        const h = h2.getBoundingClientRect().height; h2.style.top = (M.kop[0] + (M.kop[1] - M.kop[0]) / 2 + 10 - h / 2) + 'px';
      });
      rijen.forEach(r => r.cellen.forEach(c => { const sp = c.querySelector('span'); K.pasIn(sp, LIG ? 52 : 56, 28, M.w - 70); sp.style.whiteSpace = 'nowrap'; }));
      klaar = true;
    }
    K.geluid(sc.s + .1, 'swoosh', -31, -.2, { d: .5, f0: 500, f1: 1800, piek: .5 });
    return t => {
      if (!klaar) meet();
      kaarten.forEach(({ el }, k) => K.erin(el, K.uit(K.p(t, sc.s + .1 + k * .12, .6)), 70, 14));
      const fo = K.uit(K.p(t, sc.s + .4, .5)), [ow, oh] = K.grootte(of);
      of.style.left = (LIG ? 960 : 540) - ow / 2 + 'px'; of.style.top = (M.top + (M.kop[0] + M.kop[1]) / 2 + 10 - oh / 2) + 'px';
      K.erin(of, fo, 0, 8, 0, .5);
      rijen.forEach(r => r.cellen.forEach((c, k) => K.erin(c, K.uit(K.p(t, r.t - .05 + k * .14, .5)), 26, 10)));
      K.weg(laag, t, sc.e);
    };
  };

  // ======================= TIJD: topnoten, hartnoten, basisnoten op een tijdbalk =======================
  S.tijd = (sc, laag, K) => {
    const { LIG, maak } = K;
    const M = LIG ? { x: 140, w: 1640, balkY: 176, faseX: 140, faseY: 330, kop: 200, breed: 1640 }
                  : { x: 90, w: 900, balkY: 330, faseX: 84, faseY: 620, kop: 200, breed: 912 };
    const n = sc.fases.length, seg = M.w / n;
    const balk = maak('div', 'balk', null, laag);
    Object.assign(balk.style, { left: M.x + 'px', top: M.balkY + 'px', width: M.w + 'px' });
    const vul = maak('div', 'vul', null, balk);
    for (let k = 1; k < n; k++) maak('div', 'knip', null, balk).style.left = (k * seg - 1.5) + 'px';
    const labels = sc.fases.map((f, k) => { const l = maak('div', 'blabel', f.wanneer, balk); l.style.left = (k * seg) + 'px'; l.style.width = seg + 'px'; return l; });
    const punt = maak('div', 'kop-punt', null, balk);
    const fases = sc.fases.map((f, k) => {
      const el = maak('div', 'fase', null, laag);
      Object.assign(el.style, { left: M.faseX + 'px', top: M.faseY + 'px', width: M.breed + 'px' });
      const h2 = maak('h2', null, f.naam, el);
      const noten = maak('div', 'noten', null, el);
      const chips = f.noten.map(nt => maak('div', 'noot' + (nt.icoon ? '' : ' zonder'), (nt.icoon ? K.icoon(nt.icoon, 46, '#A06B1C', 2.1) : '') + `<span>${nt.tekst}</span>`, noten));
      K.geluid(f.t - .02, 'plop', -28, -.2, { f0: 700 + 40 * k, f1: 300 + 20 * k });
      chips.forEach((c, j) => K.geluid(f.t + .3 + j * .16, 'tik', -32, .3, { f: 2600 + 150 * j, d: .04 }));
      return { el, h2, chips, t: f.t, tot: k < n - 1 ? sc.fases[k + 1].t : sc.e };
    });
    let klaar = false;
    function meet() { fases.forEach(f => K.pasIn(f.h2, M.kop, 80, M.breed)); klaar = true; }
    return t => {
      if (!klaar) meet();
      K.erin(balk, K.uit(K.p(t, sc.s + .1, .6)), 24, 10);
      // de balk loopt mee met de tijd: per fase van het begin tot het eind van zijn stuk
      let x = 0;
      fases.forEach((f, k) => { if (t >= f.t - .1) x = k * seg + seg * K.zacht(K.p(t, f.t - .1, Math.max(.6, f.tot - f.t))); });
      vul.style.width = x + 'px'; punt.style.left = x + 'px'; punt.style.opacity = K.uit(K.p(t, fases[0].t - .2, .4));
      labels.forEach((l, k) => { l.style.opacity = .42 + .58 * K.uit(K.p(t, fases[k].t - .1, .4)); l.style.color = t >= fases[k].t - .1 && t < fases[k].tot - .1 ? '#1B2340' : '#565B70'; });
      fases.forEach((f, k) => {
        const aan = K.uit(K.p(t, f.t - .08, .55)), af = k < n - 1 ? K.naar(K.p(t, f.tot - .08, .4)) : 0;
        if (aan <= 0 || af >= 1) { f.el.style.opacity = 0; return; }
        f.el.style.opacity = Math.min(aan, 1 - af);
        f.el.style.transform = `translateX(${140 * (1 - aan) - 140 * af}px)`;
        const b = 14 * (1 - aan) + 14 * af; f.el.style.filter = b > .05 ? `blur(${b}px)` : 'none';
        f.chips.forEach((c, j) => K.erin(c, K.uit(K.p(t, f.t + .28 + j * .16, .5)), 30, 10));
      });
      K.weg(laag, t, sc.e);
    };
  };

  // ======================= FLESSEN: twee tot vier parfums met naam, merk en prijs =======================
  S.flessen = (sc, laag, K) => {
    const { LIG, maak } = K;
    const n = sc.flessen.length;
    let plek;   // [cx, top, kolombreedte, flessenhoogte] per fles; het blok (fles plus ongeveer 200 px tekst) staat midden in het beeld
    if (LIG) {
      const kb = Math.min(560, 1600 / n), bh = n <= 2 ? 540 : n === 3 ? 480 : 400, x0 = 960 - kb * n / 2;
      plek = sc.flessen.map((_, k) => [x0 + kb * (k + .5), 450 - (bh + 200) / 2, kb - 40, bh]);
    } else if (n <= 3) {
      const kb = n === 2 ? 470 : 330, bh = n === 2 ? 600 : 460, x0 = 540 - kb * n / 2;
      plek = sc.flessen.map((_, k) => [x0 + kb * (k + .5), 740 - (bh + 200) / 2, kb - 24, bh]);
    } else {
      plek = sc.flessen.map((_, k) => [k % 2 ? 790 : 290, k < 2 ? 200 : 720, 460, 330]);
    }
    const items = sc.flessen.map((f, k) => {
      const [cx, top, kb, bh] = plek[k];
      const el = maak('div', 'fles', null, laag);
      Object.assign(el.style, { left: (cx - kb / 2) + 'px', top: top + 'px', width: kb + 'px' });
      const img = maak('img', null, null, el); img.src = f.beeld; img.style.height = bh + 'px';
      const h3 = maak('h3', null, f.naam, el), sub = maak('div', 'sub', f.sub, el);
      const prijs = f.prijs ? maak('div', 'prijs', f.prijs, el) : null;
      K.geluid(f.t - .02, 'plop', -27, (k / Math.max(1, n - 1) - .5) * .6, { f0: 760 - 40 * k, f1: 330 - 15 * k });
      return { el, img, h3, sub, prijs, kb, t: f.t };
    });
    let klaar = false;
    function meet() { items.forEach(i => { K.pasIn(i.h3, LIG ? 70 : (n === 2 ? 76 : 62), 36, i.kb); K.pasIn(i.sub, 25, 17, i.kb); }); klaar = true; }
    return t => {
      if (!klaar) meet();
      items.forEach((i, k) => {
        K.erin(i.img, K.uit(K.p(t, i.t - .06, .7)), 80, 14, 0, .94);
        K.erin(i.h3, K.uit(K.p(t, i.t + .14, .55)), 30, 10);
        K.erin(i.sub, K.uit(K.p(t, i.t + .24, .55)), 24, 8);
        if (i.prijs) K.erin(i.prijs, K.uit(K.p(t, i.t + .32, .55)), 24, 8);
        i.el.style.opacity = t < i.t - .1 ? 0 : 1;
      });
      K.weg(laag, t, sc.e);
    };
  };

  // ======================= LIJST: drie korte punten, één voor één =======================
  S.lijst = (sc, laag, K) => {
    const { LIG, maak } = K;
    const kop = sc.kop ? maak('div', 'lkop', sc.kop, laag) : null;
    const punten = sc.punten.map((p, k) => {
      const el = maak('div', 'punt', `<div class="nr">${k + 1}</div><span>${p.html}</span>`, laag);
      K.geluid(p.t - .02, 'tik', -27, (k - 1) * .2, { f: 2200 + 240 * k });
      return { el, nr: el.querySelector('.nr'), tekst: el.querySelector('span'), t: p.t };
    });
    let klaar = false;
    function meet() {
      const x = LIG ? 140 : 84, breed = LIG ? 1600 : 912;
      let y = LIG ? 150 : 300;
      if (kop) { K.pasIn(kop, LIG ? 150 : 150, 70, breed); Object.assign(kop.style, { left: x + 'px', top: y + 'px' }); y += kop.getBoundingClientRect().height + (LIG ? 70 : 110); }
      else y = LIG ? 220 : 470;
      const gap = LIG ? 150 : 210;
      punten.forEach((p, k) => { Object.assign(p.el.style, { left: x + 'px', top: (y + k * gap) + 'px', width: breed + 'px' });
        K.pasIn(p.tekst, LIG ? 50 : 54, 32, breed - 150); });
      klaar = true;
    }
    return t => {
      if (!klaar) meet();
      if (kop) K.erin(kop, K.uit(K.p(t, sc.kop_t - .05, .6)), 40, 12);
      punten.forEach(p => { K.erin(p.nr, K.uit(K.p(t, p.t - .08, .5)), 0, 6, 0, .55); K.erin(p.tekst, K.uit(K.p(t, p.t, .55)), 0, 10, -40); });
      K.weg(laag, t, sc.e);
    };
  };

  // ======================= TELEFOON en EINDKAART =======================
  // De telefoon is één element voor alle scènes; telefoon- en eindscènes zetten er sleutelstanden in.
  let T = null;
  function telefoon(K) {
    if (T) return T;
    const { LIG, maak, F, $ } = K;
    const vast = $('vast');
    const P = LIG ? {
      in: { x: 1500, y: 1750, rx: 38, ry: -14, rz: -14, s: .78 }, held: { x: 1240, y: 520, rx: 5, ry: -13, rz: 2, s: .8 },
      zij: { x: 1290, y: 520, rx: 6, ry: -18, rz: 3, s: .78 }, laag: { x: 1320, y: 1750, rx: 30, ry: 14, rz: 10, s: .76 },
      eind: { x: 1320, y: 500, rx: 4, ry: 12, rz: -2, s: .76 } } : {
      in: { x: 540, y: 2550, rx: 38, ry: -14, rz: -14, s: 1 }, held: { x: 540, y: 880, rx: 5, ry: -11, rz: 2, s: .9 },
      zij: { x: 700, y: 850, rx: 6, ry: -17, rz: 3, s: .86 }, laag: { x: 540, y: 2550, rx: 30, ry: 14, rz: 10, s: .94 },
      eind: { x: 540, y: 880, rx: 4, ry: 11, rz: -2, s: .84 } };
    const vloer = maak('div', null, null, vast); vloer.id = 'vloer'; vloer.className = 'abs';
    const ruimte = maak('div', null, null, vast); ruimte.id = 'ruimte';
    const tel = maak('div', null, null, ruimte); tel.id = 'tel';
    const scherm = maak('div', 'scherm', null, tel);
    const NAMEN = ['start', 'v1', 'v1k', 'v2', 'v2k', 'v3', 'v3k', 'v4', 'v4k', 'v5', 'v5k', 'v6', 'v6k', 'reken1', 'reken2', 'reken3'];
    const img = {};
    NAMEN.forEach(nm => { const i = maak('img', null, null, scherm); i.src = `/media/schermen/${nm}.png`; i.style.opacity = 0; img[nm] = i; });
    maak('div', 'eiland', null, scherm);
    maak('div', 'status', `<span>9:41</span><span class="rechts">${K.icoon('signal', 26, '#1B2340', 2.4)}${K.icoon('wifi', 26, '#1B2340', 2.4)}${K.icoon('battery-full', 30, '#1B2340', 2)}</span>`, scherm);
    const tik = maak('div', null, null, scherm); tik.id = 'tik';
    const midden = maak('div', 'mark', null, scherm); Object.assign(midden.style, { left: '241px', top: '520px' });
    const glans = maak('div', null, null, scherm); glans.id = 'glans';
    const SCHAAL = 1075 / 844, XOFF = (482 - 390 * SCHAAL) / 2, TIK = F.tikken;
    const opScherm = ([x, y]) => [x * SCHAAL + XOFF, y * SCHAAL];
    const PILLEN = [['gift', 'Voor haar'], ['spray-can', 'La Vie Est Belle'], ['heart', 'Elegant, speels'], ['feather', 'Subtiel'], ['calendar-days', 'Elke dag'], ['wallet', 'Tot € 80']];
    T = { P, sleutels: [], schermen: [[-99, 'start', 'direct']], tikken: [], pillen: [], img, NAMEN, tel, vloer, glans, tik, scherm, midden, opScherm, TIK, PILLEN,
      merk: (k) => { const m = maak('div', 'mark', null, scherm); const [x, y] = opScherm(TIK['v' + (k + 1)]); m.style.left = x + 'px'; m.style.top = y + 'px'; return m; } };

    const plek = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    function pose(t) {
      const SL = T.sleutels; let a = SL[0], b = null;
      for (let i = 0; i < SL.length; i++) { if (SL[i][0] <= t) a = SL[i]; else { b = SL[i]; break; } }
      let q = a[1];
      if (b && b[2]) { const f = b[2](K.p(t, a[0], b[0] - a[0])); q = {}; for (const k in a[1]) q[k] = K.mx(a[1][k], b[1][k], f); }
      return { ...q, ry: q.ry + 1.6 * Math.sin(t * .55), rx: q.rx + .9 * Math.sin(t * .42 + 1), y: q.y + 8 * Math.sin(t * .5 + .3) };
    }
    function schermen(t) {
      const SCH = T.schermen; let i = 0; for (let j = 0; j < SCH.length; j++) if (SCH[j][0] <= t) i = j;
      const [ts, naam, soort] = SCH[i], vorig = i > 0 ? SCH[i - 1][1] : null;
      const duur = soort === 'glij' ? .3 : soort === 'vaag' ? .14 : .001, f = K.p(t, ts, duur);
      NAMEN.forEach(nm => { img[nm].style.opacity = 0; });
      const nu = img[naam];
      if (f < 1 && vorig && vorig !== naam) {
        const v = img[vorig], g = K.uit(f);
        v.style.opacity = 1; v.style.transform = `translateX(calc(-50% + ${soort === 'glij' ? -90 * g : 0}px))`;
        nu.style.opacity = soort === 'glij' ? g : f; nu.style.transform = `translateX(calc(-50% + ${soort === 'glij' ? 170 * (1 - g) : 0}px))`;
        v.style.zIndex = 1; nu.style.zIndex = 2;
      } else { nu.style.opacity = 1; nu.style.transform = 'translateX(-50%)'; nu.style.zIndex = 2; }
      tik.style.opacity = 0;
      T.tikken.forEach(([tt, pos]) => { const f2 = K.p(t, tt - .06, .42); if (f2 > 0 && f2 < 1) {
        const [x, y] = opScherm(pos); tik.style.left = x + 'px'; tik.style.top = y + 'px';
        tik.style.opacity = f2 < .2 ? f2 / .2 : 1 - (f2 - .2) / .8; tik.style.transform = `scale(${K.mx(.35, 1.35, K.uit(f2))})`; } });
    }
    window.TELEFOON = t => {
      const SL = T.sleutels; if (!SL.length) return;
      const q = pose(t), zicht = t >= SL[0][0] && t <= T.tot ? 1 : 0;
      tel.style.transform = `translate(${q.x - 255}px, ${q.y - 551.5}px) rotateX(${q.rx}deg) rotateY(${q.ry}deg) rotateZ(${q.rz}deg) scale(${q.s})`;
      tel.style.opacity = zicht;
      glans.style.background = `linear-gradient(${118 + q.ry * 2.2}deg, rgba(255,255,255,.20) 0%, rgba(255,255,255,0) 36%, rgba(255,255,255,0) 72%, rgba(255,255,255,.09) 100%)`;
      const vo = zicht * Math.max(0, 1 - Math.abs(q.y - (LIG ? 560 : 1050)) / 900);
      vloer.style.transform = `translate(${q.x - 310 + q.ry * 3}px, ${q.y + 520 * q.s}px) scale(${q.s * .95})`; vloer.style.opacity = vo;
      if (zicht) schermen(t);
      T.pillen.forEach(pl => {
        const L = pl.t, f = K.uit(K.p(t, L, .62));
        if (t < L || t > pl.tot + .6) { pl.el.style.opacity = 0; return; }
        const [sx, sy] = plek(pl.merk);
        let [x, y] = pl.slot(); x = K.mx(sx, x, f); y = K.mx(sy, y, f) - 70 * Math.sin(Math.PI * f);
        y += 4 * Math.sin(t * 1.3 + pl.k) * f;
        let s = K.mx(.5, 1, f), o = Math.min(1, f * 4), blur = 0;
        const r = [-3, 2, -2, 3, -1.5, 2.2][pl.k] * f;
        if (pl.naarBinnen) {
          const fa = K.naar(K.p(t, pl.tot + pl.k * .06, .5));
          if (fa > 0) { const [cx, cy] = plek(midden); x = K.mx(x, cx, fa); y = K.mx(y, cy, fa); s *= K.mx(1, .3, fa); o *= 1 - fa; blur = 3 * fa; }
        } else {
          const fa = K.naar(K.p(t, pl.tot - .05, .4)); if (fa > 0) { y -= 90 * fa; o *= 1 - fa; blur = 12 * fa; }
        }
        K.zet2d(pl.el, x, y, s, o, ` rotate(${r}deg)`, blur);
      });
    };
    T.tot = -1;
    return T;
  }

  S.telefoon = (sc, laag, K) => {
    const T = telefoon(K), { P } = T, { LIG, maak } = K;
    const volgende = K.F.scenes[sc.i + 1];
    const n = Math.max(1, Math.min(6, sc.vragen || 6));
    const tIn = sc.s + .05, tHeld = tIn + 1.0, tZij = tHeld + .85;
    T.sleutels.push([tIn, P.in, null], [tHeld, P.held, K.uit], [tHeld + .05, P.held, null], [tZij, P.zij, K.inuit]);
    K.geluid(tIn + .2, 'swoosh', -27, -.1, { d: .8, f0: 220, f1: 1500, piek: .35 });
    K.geluid(tHeld + .1, 'swoosh', -31, .15, { d: .5, f0: 500, f1: 1800, piek: .5 });
    // de vragen: gelijk verdeeld over de tijd die er is
    const reken = !!sc.reken, t0 = tHeld + .5, ruimte = sc.e - t0 - (reken ? 2.0 : .7), D = Math.max(.45, Math.min(1.05, ruimte / n));
    const TK = Array.from({ length: n }, (_, k) => t0 + k * D);
    TK.forEach((t, k) => {
      T.schermen.push([t, 'v' + (k + 1), k === 0 ? 'glij' : 'glij'], [t + .5 * D, 'v' + (k + 1) + 'k', 'vaag']);
      T.tikken.push([t + .38 * D, T.TIK['v' + (k + 1)]]);
      K.geluid(t + .38 * D, 'tik', -27, .25, { f: 2500 + 120 * k });
      K.geluid(t + .5 * D, 'plop', -27, -.35, { f0: 700 + 40 * k, f1: 300 + 20 * k });
      const [ic, tekst] = T.PILLEN[k];
      const el = maak('div', 'pil', `${K.icoon(ic, 34, '#EBCB8B', 2)}<span>${tekst}</span>`, K.$('vast'));
      const pl = { el, k, t: t + .5 * D, tot: reken ? TK[n - 1] + D : sc.e, naarBinnen: reken, merk: T.merk(k) };
      pl.slot = () => { const [w] = K.grootte(el); return LIG ? [1030 - w / 2, 210 + k * 104] : [70 + w / 2, 340 + k * 108]; };
      T.pillen.push(pl);
    });
    if (reken) {
      const D0 = TK[n - 1] + D;
      if (n === 6) T.tikken.push([D0, T.TIK.v6k]);
      T.schermen.push([D0 + .18, 'reken1', 'glij'], [D0 + .8, 'reken2', 'vaag'], [D0 + 1.4, 'reken3', 'vaag']);
      K.geluid(D0 + .1, 'zuig', -27, 0, { d: .5 });
    }
    if (volgende && volgende.soort === 'eind') {
      T.sleutels.push([sc.e - .1, P.zij, null], [sc.e + .9, P.eind, K.inuit]);
      T.schermen.push([sc.e + .1, 'start', 'glij']);
    } else {
      T.sleutels.push([sc.e - .1, P.zij, null], [sc.e + .5, P.laag, K.naar]);
      T.tot = Math.max(T.tot, sc.e + .5);
      K.geluid(sc.e - .05, 'swoosh', -27, 0, { d: .7, f0: 260, f1: 2600, piek: .45 });
    }
    return t => {};
  };

  S.eind = (sc, laag, K) => {
    const T = telefoon(K), { P } = T, { LIG } = K;
    const vorige = K.F.scenes[sc.i - 1];
    if (!vorige || vorige.soort !== 'telefoon') {
      T.sleutels.push([sc.s + .05, P.laag, null], [sc.s + 1.05, P.eind, K.uit]);
      T.schermen.push([sc.s, 'start', 'direct']);
      K.geluid(sc.s - .02, 'swoosh', -26, 0, { d: .75, f0: 260, f1: 2600, piek: .45 });
    }
    T.tot = 1e9;
    const merk = K.maakMerk('merk' + sc.i, laag), url = K.maak('div', 'abs', 'parfumpicker.nl', laag); url.id = 'url';
    const [ex, ey, es] = LIG ? [560, 450, 1.9] : [540, 212, 1.7], [ux, uy] = LIG ? [560, 540] : [540, 296];
    K.geluid(sc.oproep_t - .04, 'plop', -26, 0, { f0: 620, f1: 280, d: .16 });
    return t => {
      const fe = K.uit(K.p(t, sc.s + .15, .55));
      K.zet2d(merk, ex, ey + 24 * (1 - fe), es, fe, '', 10 * (1 - fe));
      K.golfjes('merk' + sc.i, t, sc.s + .15);
      const fu = K.uit(K.p(t, sc.s + .5, .5));
      K.zet2d(url, ux, uy + 16 * (1 - fu), 1, fu);
    };
  };
})();
