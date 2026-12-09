/* Rekenmoment B: de weging (zoals prototypes/b-weging na ronde 3b).
   1. De trechter: dezelfde vier aantallen als op de uitkomst, in één keer (binnen 0,4 s).
   2. De eerste acht uit `uitvoer.top` als rijen (zes op een laag scherm), meteen in de volgorde van de
      eindscore, hoogste boven. Er wordt niet gesorteerd: wat je ziet vullen, is de echte volgorde.
      Eén regel eronder zegt welk vak van de balk wat is, net als op de kaart.
   3. Twee weegfases van 0,8 s: eerst de gelijkenis met de bekende geur, dan de rest samen.
      Zonder bekende geur: eerst het zwaarste criterium, dan de rest. Per fase één korte regel.
   4. De percentages verschijnen op hun plek, de bovenste rij licht op en de andere vervagen.
   5. Die rij loopt door in de hoofdkaart: via View Transitions waar dat kan (voorVT), anders schuift
      hij naar de kaart terwijl de uitkomst al opkomt.
   Dit bestand start ook de wizard (het laatste kleine script in de rij). */
(function () {
  'use strict';
  const W = window.PPW;

  W.maakWeging = function (pp) {
    const { el, eng, clamp, ease, easeIO, lerp } = pp;
    let u, rij, n, crit, groepen, G, groepVan, plek;
    let sGroep, PCT, LICHT, OVERGANG_START, DUUR;
    const TR_STAP = 30, TR_DUUR = 300;            // trechter klaar binnen 0,4 s
    const RIJ_IN = 200, FASE = 450, P = 800;      // elke weegfase 0,8 s
    const LICHT_DUUR = 300;

    let podium, trStappen = [], trBalken = [], regels = [], rijEls = [], vulEls = [], pctEls = [], bgEls = [];
    let rijenBox, legendaEl, rijH = 48, doelY = null, laatsteT = 0;

    const kort = c => { const s = W.criteriumNaam(c); return s.charAt(0).toLowerCase() + s.slice(1); };
    const groepNaam = g => (g.length === 1 ? W.criteriumNaam(crit[g[0]])
      : g.slice(0, -1).map((i, k) => (k ? kort(crit[i]) : W.criteriumNaam(crit[i]))).join(', ') + ' en ' + kort(crit[g[g.length - 1]]));

    function plan() {
      u = pp.pp.uitvoer;
      rij = u.top.slice(0, window.innerHeight < 760 ? 6 : 8);
      n = rij.length;
      crit = n ? rij[0].criteria : [];
      groepen = [];
      if (crit.length) {
        let eerste = crit.findIndex(c => c.sleutel === 'gelijkenis');
        if (eerste < 0) eerste = crit.reduce((b, c, i) => (c.gewicht > crit[b].gewicht ? i : b), 0);
        groepen.push([eerste]);
        const rest = crit.map((c, i) => i).filter(i => i !== eerste);
        if (rest.length) groepen.push(rest);
      }
      G = groepen.length;
      groepVan = []; groepen.forEach((g, gi) => g.forEach(i => { groepVan[i] = gi; }));
      plek = rij.map((t, r) => r);   // de volgorde van de engine
      sGroep = g => FASE + g * P;
      PCT = FASE + G * P;                         // percentages op hun plek
      LICHT = PCT + 200;                          // hoogste rij licht op, de rest vervaagt
      OVERGANG_START = LICHT + LICHT_DUUR + 150;
      DUUR = OVERGANG_START + 500;
    }

    function opbouw(p) {
      plan();
      podium = p;
      p.textContent = '';
      const trBox = el('ol', 'trechter');
      trBox.setAttribute('aria-label', 'Van alle parfums naar wat direct te koop is');
      trStappen = []; trBalken = [];
      const totaal = u.trechter.totaal;
      W.trechterReeks().forEach(([pad, lbl]) => {
        const balk = el('span', 'tr-balk', el('i'));
        balk.firstChild.style.width = (W.waarde(pad) / totaal) * 100 + '%';
        const li = el('li', 'tr-stap', eng(pad, 'int', 'tr-getal'), el('span', 'tr-label', lbl), balk);
        trBox.append(li); trStappen.push(li); trBalken.push(balk.firstChild);
      });

      const bsBox = el('div', 'bijschrift');
      bsBox.setAttribute('aria-hidden', 'true');
      regels = groepen.map(g => el('p', 'bs', groepNaam(g)));
      regels.push(el('p', 'bs', 'Hoogste score, direct te koop'));
      bsBox.append(...regels);
      legendaEl = n ? W.balkLegenda(crit) : el('p');

      rijenBox = el('div', 'rijen-w');
      rijenBox.setAttribute('role', 'list');
      rijEls = []; vulEls = []; pctEls = []; bgEls = [];
      rij.forEach((t, r) => {
        const pf = pp.pp.parfums[t.id];
        const seg = el('div', 'seg');
        const vul = [];
        t.criteria.forEach(c => {
          const v = el('span', 'seg-vak');
          v.style.setProperty('--g', c.gewicht);
          const i = el('i');
          i.style.transform = 'scaleX(0)';
          v.append(i); seg.append(v); vul.push(i);
        });
        const pct = u.weinigInfo
          ? el('span', 'wr-pct wr-pct--pnt', el('span', 'pnt', eng('top.' + r + '.punten', 'punten'), ' van ', eng('maximum'), ' punten'))
          : el('span', 'wr-pct', eng('top.' + r + '.percentage', 'pct'), el('span', 'pnt', eng('top.' + r + '.punten', 'punten'), ' van ', eng('maximum'), ' punten'));
        const bg = el('div', 'wr-bg');
        const e = el('div', 'wr', bg, el('div', 'wr-in',
          el('span', 'wr-naam', eng('parfums.' + t.id + '.naam', 'tekst'), el('small', '', pf.merk)), seg, pct));
        e.setAttribute('role', 'listitem');
        rijenBox.append(e);
        rijEls.push(e); vulEls.push(vul); pctEls.push(pct); bgEls.push(bg);
      });

      p.append(el('div', 'weging', trBox, bsBox, legendaEl, rijenBox));
      laatsteT = 0;
      layout();
    }

    function layout() {
      if (!rijEls.length) { render(laatsteT); return; }
      rijH = Math.ceil(rijEls[0].getBoundingClientRect().height) + 2;
      rijenBox.style.height = n * rijH + 'px';
      const h = document.querySelector('.uitkomst .kaart--eerste .kaart-naam');
      const naam = rijEls[0].querySelector('.wr-naam');
      if (h && naam) {
        const b = h.getBoundingClientRect(), box = rijenBox.getBoundingClientRect();
        // de uitkomst staat nog 16 px lager (hij komt omhoog); dat verschil rekenen we niet mee
        doelY = b.top - 16 - box.top - naam.offsetTop;
      }
      render(laatsteT);
    }

    function render(t) {
      laatsteT = t;
      if (!podium) return;
      const ov = clamp((t - OVERGANG_START) / (DUUR - OVERGANG_START));
      const weg = 1 - clamp(ov * 2.5);

      trStappen.forEach((s, i) => {
        const a = ease(clamp((t - i * TR_STAP) / TR_DUUR));
        s.style.opacity = String(a * weg);
        trBalken[i].style.transform = 'scaleX(' + a.toFixed(4) + ')';
      });

      if (legendaEl) legendaEl.style.opacity = String(ease(clamp((t - RIJ_IN) / 200)) * weg);
      regels.forEach((b, i) => {
        const van = i < G ? sGroep(i) : PCT;
        const tot = i < G ? sGroep(i + 1) : Infinity;
        const aIn = clamp((t - van) / 160);
        const aUit = i < G ? 1 - clamp((t - (tot - 100)) / 100) : 1;
        b.style.opacity = String(Math.min(aIn, aUit) * weg);
      });

      const pct = ease(clamp((t - PCT) / 220));
      const licht = ease(clamp((t - LICHT) / LICHT_DUUR));
      rij.forEach((tt, r) => {
        const e = rijEls[r];
        let y = plek[r] * rijH;
        let a = ease(clamp((t - RIJ_IN - plek[r] * 20) / 200));
        if (r === 0) {
          if (ov > 0 && doelY != null) y = lerp(y, doelY, easeIO(clamp(ov / 0.7)));
          a *= 1 - clamp((ov - 0.55) / 0.35);
        } else {
          a *= (1 - 0.72 * licht) * weg;
        }
        e.style.opacity = String(a);
        e.style.transform = 'translateY(' + y.toFixed(2) + 'px)';
        tt.criteria.forEach((c, i) => {
          const s = sGroep(groepVan[i]) + plek[r] * 15;
          const f = ease(clamp((t - s) / (0.6 * P)));
          vulEls[r][i].style.transform = 'scaleX(' + (f * c.score).toFixed(4) + ')';
        });
        pctEls[r].style.opacity = String(pct);
        bgEls[r].style.opacity = r === 0 ? String(licht) : '0';
      });
    }

    function statisch() { render(OVERGANG_START - 1); }

    return {
      titel: 'We wegen',
      opbouw, render, statisch, layout,
      duur: () => DUUR,
      overgangStart: () => OVERGANG_START,
      // de uitkomst komt al op terwijl de rij naar de kaart loopt: geen leeg tussenscherm
      menging: { res: 0.12, bg: 0.05 },
      // De winnende rij krijgt dezelfde naam als straks de kern van de hoofdkaart; de browser morpht ze in elkaar.
      voorVT() { if (rijEls[0]) rijEls[0].querySelector('.wr-in').style.viewTransitionName = 'winnaar'; },
      opruimen() { podium = null; }
    };
  };

  W.init();
})();
