/* Prototype B: de weging (ronde 3).
   1. De trechter: vier echte aantallen in één keer (binnen 0,4 s), als reeks met balkjes
      die de echte verhouding tonen. Geen tussenwaarden.
   2. De eerste acht uit `uitvoer.top` als rijen, alfabetisch zodat er vooraf niets wordt
      verklapt, met de legenda erbij.
   3. Weinig stappen, elk minstens een halve seconde: de zware criteria (gewicht 3 of meer)
      die verschil maken elk apart, de rest samen. De vakjes vullen zich op hun plek met de
      echte score.
   4. Eén keer sorteren, aan het eind, naar precies de volgorde van de engine.
   5. De bovenste rij wordt de hoofdkaart: via View Transitions waar dat kan (zie voorVT),
      anders schuift hij omhoog en vloeit over in het resultaat. */
(function () {
  'use strict';
  PP.start(function (pp) {
    const { el, eng, clamp, ease, easeIO, lerp } = pp;
    const d = pp.data, u = d.uitvoer, tr = u.trechter;
    const rij = u.top.slice(0, 8);
    const n = rij.length;
    const crit = n ? rij[0].criteria : [];

    const onderscheidt = i => new Set(rij.map(t => t.criteria[i].score)).size > 1;
    const groepen = [];
    const rest = [];
    // hooguit twee zware criteria apart (de zwaarste die verschil maken), de rest samen: hooguit drie stappen
    const apart = crit.map((c, i) => i).filter(i => crit[i].gewicht >= 3 && onderscheidt(i))
      .sort((a, b) => crit[b].gewicht - crit[a].gewicht || a - b).slice(0, 2).sort((a, b) => a - b);
    crit.forEach((c, i) => { if (apart.includes(i)) groepen.push([i]); else rest.push(i); });
    if (rest.length) groepen.push(rest);
    const G = groepen.length;
    const groepVan = []; groepen.forEach((g, gi) => g.forEach(i => { groepVan[i] = gi; }));

    const begin = rij.map((t, r) => r).sort((a, b) => pp.parfum(rij[a].id).naam.localeCompare(pp.parfum(rij[b].id).naam, 'nl'));
    const plekBegin = []; begin.forEach((r, i) => { plekBegin[r] = i; });

    // tijdlijn (ms)
    const TR_STAP = 60, TR_DUUR = 300;           // trechter klaar binnen 0,4 s
    const RIJ_IN = 250, CRIT = 520, P = 560;     // elke weegstap 0,56 s
    const sGroep = g => CRIT + g * P;
    const SORT = CRIT + G * P + 20, SORT_DUUR = 420;
    const EIND = SORT + SORT_DUUR;
    const OVERGANG_START = EIND + 120, DUUR = OVERGANG_START + 480;

    let podium, trStappen = [], trBalken = [], bijschriften = [], rijEls = [], vulEls = [], pctEls = [], bgEls = [];
    let legenda, rijenBox, rijH = 48, doel = null, laatsteT = 0;

    const kort = c => { const s = pp.criteriumNaam(c); return s.charAt(0).toLowerCase() + s.slice(1); };

    function opbouw(p) {
      podium = p;
      p.textContent = '';
      const trBox = el('ol', 'trechter');
      trBox.setAttribute('aria-label', 'Van alle parfums naar wat direct te koop is');
      trStappen = []; trBalken = [];
      [['trechter.totaal', 'alle parfums'], ['trechter.voorWie', pp.voorWie()], ['trechter.binnenBudget', 'binnen budget'], ['trechter.teKoop', 'direct te koop']]
        .forEach(([pad, lbl]) => {
          const balk = el('span', 'tr-balk', el('i'));
          balk.firstChild.style.width = (pp.waarde(pad) / tr.totaal) * 100 + '%';
          const li = el('li', 'tr-stap', eng(pad, 'int', 'tr-getal'), el('span', 'tr-label', lbl), balk);
          trBox.append(li); trStappen.push(li); trBalken.push(balk.firstChild);
        });

      legenda = el('p', 'w-legenda');
      if (n === tr.teKoop) legenda.append('Alle ', eng('trechter.teKoop'), ' die direct te koop zijn. ');
      else legenda.append('De ' + pp.woord(n) + ' hoogste scores van de ', eng('trechter.teKoop'), ' die direct te koop zijn. ');
      legenda.append('Vakjes van links naar rechts: ');
      crit.forEach((c, i) => { if (i) legenda.append(', '); legenda.append(kort(c) + ' ', eng('top.0.criteria.' + i + '.gewicht')); });
      legenda.append(' punten.');

      const bsBox = el('div', 'bijschrift');
      bsBox.setAttribute('aria-hidden', 'true');
      bijschriften = groepen.map(g => {
        const naam = g.length === 1 ? pp.criteriumNaam(crit[g[0]]) : g.slice(0, -1).map((i, k) => (k ? kort(crit[i]) : pp.criteriumNaam(crit[i]))).join(', ') + ' en ' + kort(crit[g[g.length - 1]]);
        const sub = el('span', 'bs-gewicht', 'telt ');
        g.forEach((i, k) => { if (k) sub.append(k === g.length - 1 ? ' en ' : ', '); sub.append(eng('top.0.criteria.' + i + '.gewicht')); });
        sub.append(' van de ', eng('maximum'), ' punten');
        if (!g.some(onderscheidt)) sub.append(', voor iedereen gelijk');
        return el('div', 'bs', el('span', 'bs-naam', naam), sub);
      });
      bijschriften.push(el('div', 'bs', el('span', 'bs-naam', 'Gesorteerd. De hoogste score staat boven.'),
        el('span', 'bs-gewicht', 'percentage: deel van de ', eng('maximum'), ' punten')));
      bsBox.append(...bijschriften);

      rijenBox = el('div', 'rijen-w');
      rijenBox.setAttribute('role', 'list');
      rijEls = []; vulEls = []; pctEls = []; bgEls = [];
      rij.forEach((t, r) => {
        const pf = pp.parfum(t.id);
        const seg = el('div', 'seg');
        const vul = [];
        t.criteria.forEach(c => {
          const v = el('span', 'seg-vak');
          v.style.setProperty('--g', c.gewicht);
          const i = el('i');
          i.style.transform = 'scaleX(0)';
          v.append(i); seg.append(v); vul.push(i);
        });
        const pct = el('span', 'wr-pct', eng('top.' + r + '.percentage', 'pct'),
          el('small', '', eng('top.' + r + '.punten', 'punten'), ' van ', eng('maximum'), ' punten'));
        const bg = el('div', 'wr-bg');
        const e = el('div', 'wr', bg, el('div', 'wr-in',
          el('span', 'wr-naam', eng('parfums.' + t.id + '.naam', 'tekst'), el('small', '', pf.merk)), seg, pct));
        e.setAttribute('role', 'listitem');
        rijenBox.append(e);
        rijEls.push(e); vulEls.push(vul); pctEls.push(pct); bgEls.push(bg);
      });

      p.append(el('div', 'weging', trBox, legenda, bsBox, rijenBox));
      laatsteT = 0;
      layout();
    }

    function layout() {
      if (!rijEls.length) { render(laatsteT); return; }
      rijH = Math.ceil(rijEls[0].getBoundingClientRect().height) + 2;
      rijenBox.style.height = n * rijH + 'px';
      const h = document.querySelector('#resultaat .kaart--eerste h3');
      const naam = rijEls[0].querySelector('.wr-naam');
      if (h && naam) {
        const b = h.getBoundingClientRect(), box = rijenBox.getBoundingClientRect();
        doel = { dy: Math.min(0, b.top - 16 - box.top - naam.offsetTop) };
      }
      render(laatsteT);
    }

    function render(t) {
      laatsteT = t;
      if (!podium) return;
      const ov = clamp((t - OVERGANG_START) / (DUUR - OVERGANG_START));
      const weg = 1 - clamp(ov * 3);

      trStappen.forEach((s, i) => {
        const a = ease(clamp((t - i * TR_STAP) / TR_DUUR));
        s.style.opacity = String(a * weg);
        trBalken[i].style.transform = 'scaleX(' + a.toFixed(4) + ')';
      });
      legenda.style.opacity = String(ease(clamp((t - RIJ_IN) / 220)) * weg);

      bijschriften.forEach((b, i) => {
        const van = i < G ? sGroep(i) : SORT;
        const tot = i < G ? sGroep(i + 1) : Infinity;
        const aIn = clamp((t - van) / 140);
        const aUit = i < G ? 1 - clamp((t - (tot - 90)) / 90) : 1;
        b.style.opacity = String(Math.min(aIn, aUit) * weg);
      });

      const qRuw = clamp((t - SORT) / SORT_DUUR);
      const q = easeIO(qRuw);
      const eind = ease(clamp((t - EIND + 60) / 220));
      rij.forEach((tt, r) => {
        const e = rijEls[r];
        let y = lerp(plekBegin[r] * rijH, r * rijH, q);
        let a = ease(clamp((t - RIJ_IN - plekBegin[r] * 25) / 200));
        // rijen die van plek wisselen worden halverwege even lichter, zodat het kruisen rustig blijft
        if (r !== plekBegin[r]) a *= 1 - 0.7 * Math.sin(Math.PI * qRuw);
        if (r === 0) {
          if (ov > 0 && doel) y = lerp(y, doel.dy, easeIO(clamp(ov / 0.6)));
          a *= 1 - clamp((ov - 0.5) / 0.35);
        } else a *= weg;
        e.style.opacity = String(a);
        e.style.transform = 'translateY(' + y.toFixed(2) + 'px)';
        tt.criteria.forEach((c, i) => {
          const s = sGroep(groepVan[i]) + plekBegin[r] * 20;
          const f = ease(clamp((t - s) / (0.55 * P)));
          vulEls[r][i].style.transform = 'scaleX(' + (f * c.score).toFixed(4) + ')';
        });
        pctEls[r].style.opacity = String(eind);
        bgEls[r].style.opacity = r === 0 ? String(eind) : '0';
      });
    }

    function statisch() { render(OVERGANG_START - 1); }

    return {
      titel: 'We wegen',
      opbouw, render, statisch, layout,
      duur: () => DUUR,
      overgangStart: () => OVERGANG_START,
      // De winnende rij krijgt dezelfde naam als straks de hoofdkaart; de browser morpht ze in elkaar.
      voorVT() { if (rijEls[0]) rijEls[0].querySelector('.wr-in').style.viewTransitionName = 'winnaar'; },
      opruimen() { podium = null; }
    };
  });
})();
