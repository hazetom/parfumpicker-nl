/* Prototype A: de zeef.
   752 punten, één per echt parfum, getint naar hoofdfamilie (`families`).
   Per echte stap uit `uitvoer.trechterLeden` doven precies de parfums die afvallen;
   de rest schuift dichter op. De teller telt de punten die nog branden, dus loopt
   van het ene echte aantal naar het volgende. De laatste drie (`top`) worden de kaarten. */
(function () {
  'use strict';
  const KLEUR = { Fris: '#4E9C9A', Bloemig: '#CF8A9C', Amber: '#C79A46', Houtachtig: '#8B7658' };
  const GEEST = 'rgba(28,32,36,0.085)';
  // Ronde 3: alles op 0,76 van de oorspronkelijke tijd, zodat de eerste keer binnen 3,5 s blijft.
  const S = 0.76;
  const INTRO = 480 * S, STAP = 800 * S, FADE_SPREIDING = 240 * S, FADE = 220 * S, RUST = 160 * S, OVERGANG = 540 * S;
  // De beste drie groeien al terwijl de rest dooft; bij de andere stappen schuift het veld pas daarna op.
  const BEWEEG_START = k => (k === 4 ? 140 : 360) * S, BEWEEG = k => (k === 4 ? 620 : 440) * S;
  const GOUDEN_HOEK = Math.PI * (3 - Math.sqrt(5));

  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  PP.start(function (pp) {
    const { el, eng, clamp, ease, easeIO, lerp } = pp;
    const d = pp.data, u = d.uitvoer, L = u.trechterLeden;
    const top3 = u.top.slice(0, 3).map(t => t.id);
    const sets = [null, new Set(L.kandidaten), new Set(L.binnenBudget), new Set(L.teKoop), new Set(top3)];
    const ids = Object.keys(d.families).sort((a, b) => hash(a) - hash(b));
    const punten = ids.map(id => {
      let lvl = 0;
      for (let k = 1; k <= 4 && sets[k].has(id); k++) lvl = k;
      const h = hash(id + '#');
      return { id, kleur: KLEUR[d.families[id]] || '#9AA1AB', lvl, vertraging: (h % 1000) / 1000, rang: top3.indexOf(id), pos: [] };
    });
    // Stap 1 zijn de kandidaten (om te wegen): voor wie het is, zonder wat apart staat.
    const aantal = [punten.length, L.kandidaten.length, L.binnenBudget.length, L.teKoop.length, top3.length];
    const start = k => (k === 0 ? 0 : INTRO + (k - 1) * STAP);
    const OVERGANG_START = INTRO + 4 * STAP + RUST;
    const DUUR = OVERGANG_START + OVERGANG;

    let canvas, ctx, veld, kant, legenda, rijen = [], getallen = [], dpr = 1, W = 0, H = 0;
    let geo = null, doelen = [], laatsteT = 0;

    function layout() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const r = veld.getBoundingClientRect();
      const F = r.width;
      const R = F * 0.47;
      const c0 = R / Math.sqrt(punten.length);
      const r0 = c0 * 0.43;
      geo = { cx: r.left + F / 2, cy: r.top + F / 2, F, R, r: [] };
      for (let k = 0; k <= 4; k++) {
        const lijst = punten.filter(p => p.lvl >= k);
        if (k < 4) {
          const N = lijst.length || 1;
          const Rk = Math.max(R * Math.sqrt(N / punten.length), R * 0.16);
          const c = Rk / Math.sqrt(N);
          geo.r[k] = Math.min(c * 0.43, r0 * 2.6);
          lijst.forEach((p, i) => {
            const rr = c * Math.sqrt(i + 0.5), th = i * GOUDEN_HOEK;
            p.pos[k] = [geo.cx + rr * Math.cos(th), geo.cy + rr * Math.sin(th)];
          });
        } else {
          geo.r[4] = F * 0.032;
          const gap = F * 0.2, n = lijst.length;
          lijst.forEach(p => { p.pos[4] = [geo.cx + (p.rang - (n - 1) / 2) * gap, geo.cy]; });
        }
      }
      // Doelen voor de overgang: het midden van de foto op elke kaart (eindpositie, zonder de 16px aanloop).
      doelen = [...document.querySelectorAll('#resultaat .kaart .kaart-foto')].map(f => {
        const b = f.getBoundingClientRect();
        return { x: b.left + b.width / 2, y: b.top + b.height / 2 - 16, r: Math.min(b.width, b.height) * 0.22 };
      });
      render(laatsteT);
    }

    function opbouw(podium) {
      podium.textContent = '';
      canvas = el('canvas', 'zeef-canvas');
      canvas.setAttribute('aria-hidden', 'true');
      ctx = canvas.getContext('2d');
      veld = el('div', 'veld');
      veld.setAttribute('role', 'img');
      veld.setAttribute('aria-label', 'Elk punt is een parfum. Bij elke stap doven de parfums die afvallen.');
      legenda = el('div', 'legenda');
      for (const [fam, kl] of Object.entries(KLEUR)) { const i = el('i'); i.style.background = kl; legenda.append(el('span', '', i, fam.toLowerCase())); }

      const a = d.scenario.antwoorden, tr = u.trechter;
      const subBudget = el('span', 'stap-sub');
      if (a.budgetMax != null) { subBudget.append('tot '); subBudget.append(eng('scenario.antwoorden.budgetMax', 'euro0')); }
      else subBudget.append('geen budgetgrens');
      const vw = pp.voorWie();
      const subWegen = el('span', 'stap-sub', vw);
      const apart = [];
      if (u.referenties.length) apart.push(['de bekende geur']);
      if (tr.apartGezet.zelfdeGeur > 0) apart.push([eng('trechter.apartGezet.zelfdeGeur'), tr.apartGezet.zelfdeGeur === 1 ? ' andere concentratie' : ' andere concentraties']);
      if (tr.apartGezet.alternatieven > 0) apart.push([eng('trechter.apartGezet.alternatieven'), ' alternatieven']);
      if (apart.length) {
        subWegen.append(', zonder ');
        apart.forEach((x, i) => { if (i) subWegen.append(i === apart.length - 1 ? ' en ' : ', '); subWegen.append(...x); });
      }
      const winkel = u.top[0] && u.top[0].koop ? eng('top.0.koop.winkel', 'tekst') : 'een winkel';
      const defs = [
        ['Alle parfums', el('span', 'stap-sub', 'onze hele database'), 'trechter.totaal'],
        ['Om te wegen', subWegen, 'trechter.kandidaten'],
        ['Binnen budget', subBudget, 'trechter.binnenBudget'],
        ['Direct te koop', el('span', 'stap-sub', 'met een prijs bij ', winkel), 'trechter.teKoop'],
        ['De beste ' + pp.woord(top3.length), el('span', 'stap-sub', 'hoogste score van wat te koop is'), null]
      ];
      const ul = el('ul', 'stappen');
      rijen = []; getallen = [];
      defs.forEach(([lbl, sub, pad]) => {
        const g = el('span', 'stap-getal');
        if (pad) { g.dataset.engine = pad; g.dataset.fmt = 'int'; }
        const li = el('li', 'stap', el('span', 'stap-punt'), el('span', 'stap-label', lbl), g, sub);
        rijen.push(li); getallen.push(g); ul.append(li);
      });
      const live = el('p', 'sr-only', 'Van ', String(tr.totaal), ' naar ', String(tr.kandidaten), ' om te wegen ', vw, ', ', String(tr.binnenBudget), ' binnen budget en ', String(tr.teKoop), ' direct te koop.');
      kant = el('div', 'zeef-kant', legenda, ul, live);
      podium.append(canvas, el('div', 'zeef', veld, kant));
      laatsteT = 0;
      layout();
    }

    function render(t) {
      laatsteT = t;
      if (!ctx || !geo) return;
      const ov = clamp((t - OVERGANG_START) / OVERGANG);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const geestA = 1 - clamp(ov * 2);
      const tellers = [0, 0, 0, 0, 0];

      for (const p of punten) {
        // intro: van binnen naar buiten opkomen
        const p0 = p.pos[0];
        const afstand = Math.hypot(p0[0] - geo.cx, p0[1] - geo.cy) / geo.R;
        const inA = clamp((t - afstand * 260 * S) / (260 * S));
        // positie en straal door de stappen heen
        let x = p0[0], y = p0[1], r = geo.r[0];
        const tot = Math.min(p.lvl, 4);
        for (let k = 1; k <= tot; k++) {
          const m = clamp((t - start(k) - BEWEEG_START(k)) / BEWEEG(k));
          if (m <= 0) break;
          const e = k === 4 ? ease(m) : easeIO(m);
          x = lerp(p.pos[k - 1][0], p.pos[k][0], e); y = lerp(p.pos[k - 1][1], p.pos[k][1], e);
          r = lerp(geo.r[k - 1], geo.r[k], e);
        }
        if (p.lvl < 4) {
          const f = p.lvl + 1;
          const fp = clamp((t - start(f) - p.vertraging * FADE_SPREIDING) / FADE);
          if (fp < 0.5) tellers[f]++;
          if (fp > 0 && geestA > 0) {
            ctx.globalAlpha = geestA * fp;
            ctx.fillStyle = GEEST;
            ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, 6.2832); ctx.fill();
          }
          const a = (1 - fp) * inA;
          if (a > 0) {
            ctx.globalAlpha = a;
            ctx.fillStyle = p.kleur;
            ctx.beginPath(); ctx.arc(x, y, r * (1 - 0.25 * fp), 0, 6.2832); ctx.fill();
          }
        } else {
          // een van de beste drie: vliegt in de overgang naar zijn kaart
          let a = inA;
          if (ov > 0) {
            const doel = doelen[p.rang];
            if (doel) {
              const e = easeIO(clamp(ov / 0.7));
              x = lerp(x, doel.x, e); y = lerp(y, doel.y, e); r = lerp(r, doel.r, e);
            }
            a *= 1 - clamp((ov - 0.45) / 0.4);
          }
          if (a > 0) {
            ctx.globalAlpha = a;
            ctx.fillStyle = p.kleur;
            ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;

      // stappenlijst en tellers
      for (let k = 0; k <= 4; k++) {
        const actief = t >= start(k) && (k === 4 || t < start(k + 1));
        const klaar = k < 4 && t >= start(k + 1);
        const rij = rijen[k];
        rij.style.opacity = String(actief ? 1 : klaar ? 0.5 : 0.28);
        rij.firstChild.style.opacity = actief ? '1' : '0';
        if (k === 4) continue;
        const g = getallen[k];
        if (t < start(k)) { g.textContent = ''; continue; }
        const n = k === 0 ? aantal[0] : aantal[k] + tellers[k];
        g.textContent = String(n);
      }
      kant.style.opacity = String(1 - clamp(ov * 3));
    }

    function statisch() { render(OVERGANG_START - 1); }

    return {
      titel: 'We zeven',
      opbouw, render, statisch, layout,
      duur: () => DUUR,
      overgangStart: () => OVERGANG_START,
      opruimen() { ctx = null; }
    };
  });
})();
