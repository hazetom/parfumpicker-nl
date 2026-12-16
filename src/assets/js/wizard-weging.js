/* Rekenmoment B: de weging, in de stijl "Glas en licht".
   1. De trechter: dezelfde vier aantallen als op de uitkomst, als glazen tegels.
   2. De beste vijf uit `uitvoer.top`, meteen in de volgorde van de eindscore, hoogste boven.
      Er wordt niets gesorteerd en niets telt af: wat je ziet vullen is de echte volgorde.
   3. Per criterium vult elk glazen buisje zich met de kleur van zijn geurfamilie; de sleutel
      (criterium met zijn gewicht in punten) licht mee op.
   4. De scores verschijnen, de bovenste rij krijgt het licht en de andere treden terug.
   5. Die rij vloeit in de hoofdkaart: foto, naam en buisje via View Transitions waar dat kan,
      anders vervaagt het rekenmoment terwijl de uitkomst opkomt.
   Alles hangt aan één tijdlijn (render(t)), zodat de controle elk moment kan vastzetten.
   Alleen transform en opacity bewegen. Dit bestand start ook de wizard (het laatste script in de rij). */
(function () {
  'use strict';
  const W = window.PPW;

  W.maakWeging = function (pp) {
    const { el, eng, clamp, ease } = pp;
    let u, rij, n, crit, C;
    let STAP, PCT, LICHT, OVERGANG_START, DUUR;
    const TR_IN = 110, TR_DUUR = 420;      // trechter: tegels na elkaar
    const RIJ_START = 220, RIJ_TUSSEN = 55, RIJ_DUUR = 420;
    const VUL_START = 600, VUL = 520, RIJ_VERSCHUIF = 35;

    let podium, wegingEl, gloedEl, trStappen = [], rijEls = [], vulEls = [], pctEls = [], ringEls = [], sleutels = [], nuEl, laatsteT = 0, nuIndex = -2;

    function plan() {
      u = pp.pp.uitvoer;
      rij = u.top.slice(0, 5);
      n = rij.length;
      crit = n ? rij[0].criteria : [];
      C = crit.length || 1;
      // Elk criterium een eigen moment; samen nooit langer dan een seconde.
      STAP = C > 1 ? Math.min(400, 1000 / (C - 1)) : 0;
      PCT = VUL_START + (C - 1) * STAP + VUL;
      LICHT = PCT + 120;
      OVERGANG_START = LICHT + 300;
      DUUR = OVERGANG_START + 550;
    }

    function miniFoto(id) {
      const p = pp.pp.parfums[id] || {};
      const box = el('span', 'mini-stage ' + W.famKlasse(p.familie_hoofd));
      const img = el('img');
      img.alt = '';
      img.width = 80; img.height = 100;
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      const fb = (W.cfg.img || '../assets/img/') + (p.geslacht === 'heren' ? 'fallback-heren.jpg' : 'fallback-dames.jpg');
      img.addEventListener('error', () => { if (!img.dataset.fb) { img.dataset.fb = '1'; img.src = fb; } });
      img.src = p.foto || fb;
      box.append(img);
      return box;
    }

    function opbouw(p) {
      plan();
      podium = p;
      p.textContent = '';
      nuIndex = -2;
      const win = rij[0] ? pp.pp.parfums[rij[0].id] || {} : {};
      gloedEl = el('div', 'reken-gloed ' + W.famKlasse(win.familie_hoofd));
      gloedEl.setAttribute('aria-hidden', 'true');

      const kop = el('h2', 'reken-kop', 'We wegen ', eng('trechter.kandidaten', 'int', 'reken-getal'), ' parfums ' + W.voorWie());

      const trBox = el('ol', 'trechter');
      trBox.setAttribute('aria-label', 'Van alle parfums naar wat direct te koop is');
      trStappen = [];
      W.trechterReeks().forEach(([pad, lbl]) => {
        const li = el('li', 'tr-stap', eng(pad, 'int', 'tr-getal'), el('span', 'tr-label', lbl));
        trBox.append(li); trStappen.push(li);
      });

      nuEl = el('span', 'nu');
      nuEl.setAttribute('aria-hidden', 'true');
      const lijstKop = el('p', 'kand-kop', el('span', 'kand-kop-tekst', 'De beste ' + W.woord(n)), nuEl);

      const ol = el('ol', 'kandidaten');
      rijEls = []; vulEls = []; pctEls = []; ringEls = [];
      rij.forEach((t, r) => {
        const pf = pp.pp.parfums[t.id] || {};
        const b = W.buis(t, 'buis--rij');
        const vul = [...b.querySelectorAll('.buis-vak i')];
        const pct = u.weinigInfo
          ? el('span', 'wr-pct wr-pct--pnt', el('span', 'pnt', eng('top.' + r + '.puntenTonen', 'punten'), ' van ', eng('maximum'), ' punten'))
          : el('span', 'wr-pct', eng('top.' + r + '.percentage', 'pct', 'wr-pct-getal'), el('span', 'pnt', eng('top.' + r + '.puntenTonen', 'punten'), ' van ', eng('maximum'), ' punten'));
        const ring = el('span', 'wr-ring');
        ring.setAttribute('aria-hidden', 'true');
        const rang = el('span', 'wr-rang', String(r + 1));
        rang.dataset.vast = 'rang';
        // De score staat in het tekstblok: op mobiel naast het merk, zodat de naam de hele breedte heeft.
        const tekst = el('span', 'wr-tekst', eng('parfums.' + t.id + '.naam', 'tekst', 'wr-naam'), eng('parfums.' + t.id + '.merk', 'tekst', 'wr-merk'), pct);
        const li = el('li', 'wr ' + W.famKlasse(pf.familie_hoofd) + (r === 0 ? ' wr--eerste' : ''), ring, rang, miniFoto(t.id), tekst, b);
        ol.append(li);
        rijEls.push(li); vulEls.push(vul); pctEls.push(pct); ringEls.push(ring);
      });

      const sl = el('ul', 'sleutel');
      sl.setAttribute('aria-label', 'Zo wegen we');
      sleutels = crit.map((c, i) => {
        const li = el('li', '', el('span', 'sleutel-naam', W.criteriumNaam(c)), el('span', 'sleutel-gew', eng('top.0.criteria.' + i + '.gewicht', 'int'), ' pt'));
        sl.append(li);
        return li;
      });

      // De onderdelen met hun punten staan boven de lijst, in de volgorde van de vakken in elk buisje.
      wegingEl = el('div', 'weging',
        el('div', 'weging-links', kop, trBox),
        el('div', 'weging-rechts', lijstKop, sl, ol));
      p.append(gloedEl, wegingEl);
      laatsteT = 0;
      render(0);
    }

    function layout() { render(laatsteT); }

    function zetNu(i) {
      if (i === nuIndex) return;
      nuIndex = i;
      sleutels.forEach((s, j) => { s.classList.toggle('actief', j === i); s.classList.toggle('gedaan', i === -1 || j < i); });
      // Het vak dat nu weegt, licht in elk buisje op.
      podium.querySelectorAll('.wr .buis').forEach(b => [...b.children].forEach((v, j) => v.classList.toggle('vak-nu', j === i)));
      nuEl.textContent = '';
      if (i === -1) nuEl.textContent = 'Alle onderdelen gewogen';
      else if (i >= 0 && crit[i]) {
        const g = crit[i].gewicht;
        nuEl.append('Nu weegt: ' + W.criteriumNaam(crit[i]).replace(/^\S/, x => x.toLowerCase()) + ' (', eng('top.0.criteria.' + i + '.gewicht', 'int'), g === 1 ? ' punt)' : ' punten)');
      }
    }

    function render(t) {
      laatsteT = t;
      if (!podium) return;
      const ov = clamp((t - OVERGANG_START) / (DUUR - OVERGANG_START));
      wegingEl.style.opacity = String(1 - clamp(ov * 2.2));

      trStappen.forEach((s, i) => {
        const a = ease(clamp((t - i * TR_IN) / TR_DUUR));
        s.style.opacity = String(a);
        s.style.transform = 'translateY(' + ((1 - a) * 10).toFixed(2) + 'px)';
      });

      const pct = ease(clamp((t - PCT) / 240));
      const licht = ease(clamp((t - LICHT) / 300));
      // Het licht van de winnaar blijft staan tot de uitkomst er is: die heeft hetzelfde licht (podium.gloeit).
      gloedEl.style.opacity = String(licht);
      rij.forEach((tt, r) => {
        const e = rijEls[r];
        const a = ease(clamp((t - RIJ_START - r * RIJ_TUSSEN) / RIJ_DUUR));
        e.style.opacity = String(a * (r === 0 ? 1 : 1 - 0.55 * licht));
        e.style.transform = 'translateY(' + ((1 - a) * 12).toFixed(2) + 'px)';
        tt.criteria.forEach((c, i) => {
          const s = VUL_START + i * STAP + r * RIJ_VERSCHUIF;
          const f = ease(clamp((t - s) / VUL));
          if (vulEls[r][i]) vulEls[r][i].style.transform = 'scaleX(' + (f * c.score).toFixed(4) + ')';
        });
        pctEls[r].style.opacity = String(pct);
        pctEls[r].style.transform = 'translateY(' + ((1 - pct) * 4).toFixed(2) + 'px)';
        ringEls[r].style.opacity = r === 0 ? String(licht) : '0';
      });

      if (t < VUL_START) zetNu(-2);
      else if (t < PCT) zetNu(Math.min(C - 1, Math.floor((t - VUL_START) / (STAP || VUL))));
      else zetNu(-1);
    }

    function statisch() { render(OVERGANG_START - 1); }

    return {
      titel: 'We wegen',
      opbouw, render, statisch, layout,
      duur: () => DUUR,
      overgangStart: () => OVERGANG_START,
      // de uitkomst komt al op terwijl het rekenmoment wegvloeit: geen leeg tussenscherm
      menging: { res: 0.2, bg: 0.1 },
      // De winnende rij krijgt dezelfde namen als straks de hoofdkaart; de browser morpht ze in elkaar.
      voorVT() {
        const r = rijEls[0];
        if (!r) return;
        r.querySelector('.wr-tekst').style.viewTransitionName = 'winnaar';
        r.querySelector('.mini-stage').style.viewTransitionName = 'win-foto';
        r.querySelector('.buis').style.viewTransitionName = 'win-buis';
      },
      opruimen() { podium = null; }
    };
  };

  W.init();
})();
