/* Prototype B: de weging.
   De eerste acht uit `uitvoer.top` als rijen. Per criterium vullen de vakjes zich
   met de echte punten (`criteria[].punten` van `gewicht`, dus de vulling is `score`).
   Na elk criterium staan de rijen op volgorde van de punten tot dan toe; na het
   laatste criterium is dat precies de volgorde van de engine. De begin-volgorde is
   alfabetisch, zodat er vooraf niets wordt verklapt. Er staan geen tussenstanden
   als getal in beeld: alleen de echte criteria en aan het eind het echte percentage. */
(function () {
  'use strict';
  PP.start(function (pp) {
    const { el, eng, clamp, ease, easeIO, lerp } = pp;
    const d = pp.data, u = d.uitvoer;
    const rij = u.top.slice(0, 8);
    const n = rij.length;
    const crit = n ? rij[0].criteria : [];
    const m = crit.length;

    // volgordes per stap
    const cum = [rij.map(() => 0)];
    for (let k = 1; k <= m; k++) cum[k] = rij.map((t, r) => cum[k - 1][r] + (t.criteria[k - 1] ? t.criteria[k - 1].punten : 0));
    const volg = [rij.map((t, r) => r).sort((a, b) => pp.parfum(rij[a].id).naam.localeCompare(pp.parfum(rij[b].id).naam, 'nl'))];
    for (let k = 1; k <= m; k++) {
      const vorige = volg[k - 1];
      if (k === m) { volg[k] = rij.map((t, r) => r); break; }
      volg[k] = vorige.slice().sort((a, b) => (cum[k][b] - cum[k][a]) || (vorige.indexOf(a) - vorige.indexOf(b)));
    }
    if (m === 0) volg[0] = rij.map((t, r) => r);
    const plek = volg.map(o => { const p = []; o.forEach((r, i) => { p[r] = i; }); return p; });

    // tijdlijn
    const TR = [0, 170, 340, 510], TR_DUUR = 260;
    const RIJ_IN = 600, CRIT_START = 1000;
    const P = m ? Math.min(900, 2300 / m) : 0;
    const sCrit = i => CRIT_START + i * P;
    const E = CRIT_START + m * P;
    const OVERGANG_START = E + 340, DUUR = OVERGANG_START + 560;

    let podium, trStappen = [], bijschriften = [], rijEls = [], vulEls = [], vakEls = [], pctEls = [], bgEls = [];
    let legenda, rijenBox, trBox, bsBox, rijH = 56, doel = null, laatsteT = 0, nuVak = -2;

    function opbouw(p) {
      podium = p;
      p.textContent = '';
      const tr = u.trechter;
      const vw = pp.voorWie();
      trBox = el('div', 'trechter');
      trBox.setAttribute('aria-label', 'Van alle parfums naar wat direct te koop is');
      trStappen = [
        ['trechter.totaal', 'alle parfums'],
        ['trechter.voorWie', vw],
        ['trechter.binnenBudget', 'binnen budget'],
        ['trechter.teKoop', 'direct te koop']
      ].map(([pad, lbl]) => { const s = el('div', 'tr-stap', eng(pad, 'int', 'tr-getal'), el('span', 'tr-label', lbl)); trBox.append(s); return s; });

      bsBox = el('div', 'bijschrift');
      bsBox.setAttribute('aria-hidden', 'true');
      bijschriften = crit.map((c, i) => el('div', 'bs',
        el('span', 'bs-naam', pp.criteriumNaam(c)),
        el('span', 'bs-gewicht', 'telt ', eng('top.0.criteria.' + i + '.gewicht'), ' van de ', eng('maximum'), ' punten')));
      bijschriften.push(el('div', 'bs',
        el('span', 'bs-naam', 'Gewogen. De hoogste score staat boven.'),
        el('span', 'bs-gewicht', 'percentage: deel van de ', eng('maximum'), ' punten')));
      bsBox.append(...bijschriften);

      rijenBox = el('div', 'rijen-w');
      rijenBox.setAttribute('role', 'list');
      rijEls = []; vulEls = []; vakEls = []; pctEls = []; bgEls = [];
      rij.forEach((t, r) => {
        const pf = pp.parfum(t.id);
        const vakken = el('div', 'vakken');
        const vul = [], vak = [];
        t.criteria.forEach(c => {
          const v = el('span', 'vak');
          v.style.setProperty('--g', c.gewicht);
          const i = el('i');
          v.append(i); vakken.append(v); vul.push(i); vak.push(v);
        });
        const pct = el('span', 'wr-pct', eng('top.' + r + '.percentage', 'pct'));
        if (t.gelijkMetVorige) pct.append(el('small', '', 'gelijk'));
        const bg = el('div', 'wr-bg');
        const naam = el('span', 'wr-naam', eng('parfums.' + t.id + '.naam', 'tekst'), el('small', '', pf.merk));
        const e = el('div', 'wr', bg, el('div', 'wr-in', naam, vakken, pct));
        e.setAttribute('role', 'listitem');
        rijenBox.append(e);
        rijEls.push(e); vulEls.push(vul); vakEls.push(vak); pctEls.push(pct); bgEls.push(bg);
      });
      // Uitleg van de vakjes, in de volgorde waarin ze staan, met het gewicht erbij.
      legenda = el('p', 'w-legenda', 'De vakjes van links naar rechts: ');
      crit.forEach((c, i) => {
        if (i) legenda.append(i === m - 1 ? ' en ' : ', ');
        const naam = pp.criteriumNaam(c);
        legenda.append(naam.charAt(0).toLowerCase() + naam.slice(1), ' (', eng('top.0.criteria.' + i + '.gewicht'), ')');
      });
      legenda.append('. Hoe voller, hoe beter het past.');

      p.append(el('div', 'weging', trBox, bsBox, rijenBox, legenda));
      laatsteT = 0; nuVak = -2;
      layout();
    }

    function layout() {
      if (!rijEls.length) { render(laatsteT); return; }
      rijEls[0].style.transform = 'none';
      rijH = Math.ceil(rijEls[0].getBoundingClientRect().height) + 2;
      rijenBox.style.height = n * rijH + 'px';
      const w = document.querySelector('#resultaat .kaart--eerste .kaart-kop');
      if (w) {
        const b = w.getBoundingClientRect(), a = rijenBox.getBoundingClientRect();
        doel = { dx: b.left - a.left, dy: b.top - 16 - a.top };
      }
      render(laatsteT);
    }

    function yVoor(r, t) {
      let y = plek[0][r] * rijH;
      for (let k = 1; k <= m; k++) {
        const s = sCrit(k - 1);
        const q = clamp((t - (s + 0.58 * P)) / (0.42 * P));
        if (q <= 0) break;
        y = lerp(plek[k - 1][r] * rijH, plek[k][r] * rijH, easeIO(q));
      }
      return y;
    }

    function render(t) {
      laatsteT = t;
      if (!podium) return;
      const ov = clamp((t - OVERGANG_START) / (DUUR - OVERGANG_START));

      trStappen.forEach((s, i) => {
        const a = ease(clamp((t - TR[i]) / TR_DUUR));
        s.style.opacity = String(a * (1 - clamp(ov * 3)));
        s.style.transform = 'translateY(' + ((1 - a) * 6).toFixed(2) + 'px)';
      });

      // bijschrift: het criterium dat nu weegt
      bijschriften.forEach((b, i) => {
        const van = i < m ? sCrit(i) : E;
        const tot = i < m ? sCrit(i + 1) : Infinity;
        const aIn = clamp((t - van) / 140);
        const aUit = 1 - clamp((t - (tot - 100)) / 100);
        const a = Math.min(aIn, aUit) * (1 - clamp(ov * 3));
        b.style.opacity = String(a);
        b.style.transform = 'translateY(' + ((1 - aIn) * 6).toFixed(2) + 'px)';
      });

      // welk vak is nu aan de beurt
      let nu = -1;
      for (let i = 0; i < m; i++) if (t >= sCrit(i) && t < sCrit(i + 1)) nu = i;
      if (nu !== nuVak) {
        vakEls.forEach(vs => vs.forEach((v, i) => v.classList.toggle('is-nu', i === nu)));
        nuVak = nu;
      }

      const eind = ease(clamp((t - E) / 300));
      rij.forEach((tt, r) => {
        const e = rijEls[r];
        const vis = plek[0][r];
        let a = ease(clamp((t - RIJ_IN - vis * 45) / 280));
        let y = yVoor(r, t), x = 0;
        if (r === 0) {
          // de winnaar schuift naar de kop van de eerste kaart en gaat daarin op
          if (ov > 0 && doel) { const q = easeIO(clamp(ov / 0.6)); x = doel.dx * q; y = lerp(y, doel.dy, q); }
          a *= 1 - clamp((ov - 0.5) / 0.35);
        } else a *= 1 - clamp(ov * 3);
        e.style.opacity = String(a);
        e.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)';
        // vulling per criterium, getrapt van boven naar beneden op de huidige plek
        tt.criteria.forEach((c, i) => {
          const s = sCrit(i) + plek[i][r] * 16;
          const q = ease(clamp((t - s) / (0.42 * P)));
          vulEls[r][i].style.transform = 'scaleX(' + (q * c.score).toFixed(4) + ')';
        });
        pctEls[r].style.opacity = String(eind);
        bgEls[r].style.opacity = r === 0 ? String(eind) : '0';
      });
      legenda.style.opacity = String(eind * (1 - clamp(ov * 3)));
    }

    function statisch() { render(OVERGANG_START - 1); }

    return {
      titel: 'We wegen',
      opbouw, render, statisch, layout,
      duur: () => DUUR,
      overgangStart: () => OVERGANG_START,
      opruimen() { podium = null; }
    };
  });
})();
