/* Prototype B: de weging (ronde 2).
   1. De trechter: vier echte aantallen, elk even in beeld, meteen op hun eindwaarde.
   2. De eerste acht uit `uitvoer.top` als rijen, in alfabetische volgorde zodat er
      vooraf niets wordt verklapt. De legenda staat er vanaf het eerste frame bij.
   3. Per criterium vullen de vakjes zich op hun plek met de echte score
      (`criteria[].punten` van `gewicht`). Criteria waarop alle rijen gelijk scoren
      komen samen in één stap.
   4. Eén keer sorteren, aan het eind, naar precies de volgorde van de engine.
   5. De bovenste rij schuift omhoog naar de kop van de eerste kaart. */
(function () {
  'use strict';
  PP.start(function (pp) {
    const { el, eng, clamp, ease, easeIO, lerp } = pp;
    const d = pp.data, u = d.uitvoer;
    const rij = u.top.slice(0, 8);
    const n = rij.length;
    const crit = n ? rij[0].criteria : [];

    // stappen: criteria die verschil maken elk apart, de rest samen
    const onderscheidt = i => new Set(rij.map(t => t.criteria[i].score)).size > 1;
    const groepen = [];
    const samen = [];
    crit.forEach((c, i) => { if (onderscheidt(i)) groepen.push([i]); else samen.push(i); });
    if (samen.length) groepen.push(samen);
    const G = groepen.length;
    const groepVan = []; groepen.forEach((g, gi) => g.forEach(i => { groepVan[i] = gi; }));

    // begin alfabetisch, eind = volgorde van de engine
    const begin = rij.map((t, r) => r).sort((a, b) => pp.parfum(rij[a].id).naam.localeCompare(pp.parfum(rij[b].id).naam, 'nl'));
    const plekBegin = []; begin.forEach((r, i) => { plekBegin[r] = i; });

    // tijdlijn
    const TR = [0, 300, 600, 900], TR_DUUR = 260;
    const RIJ_IN = 1100, CRIT = 1300;
    const P = G ? Math.min(700, 1400 / G) : 0;
    const sGroep = g => CRIT + g * P;
    const SORT = CRIT + G * P + 60, SORT_DUUR = 560;
    const EIND = SORT + SORT_DUUR;
    const OVERGANG_START = EIND + 280, DUUR = OVERGANG_START + 500;

    let podium, trStappen = [], bijschriften = [], rijEls = [], vulEls = [], vakEls = [], pctEls = [], bgEls = [];
    let legenda, rijenBox, rijH = 48, doel = null, laatsteT = 0, nuGroep = -2;

    function criteriumKort(c) { const s = pp.criteriumNaam(c); return s.charAt(0).toLowerCase() + s.slice(1); }

    function opbouw(p) {
      podium = p;
      p.textContent = '';
      const trBox = el('div', 'trechter');
      trStappen = [
        ['trechter.totaal', 'alle parfums'],
        ['trechter.voorWie', pp.voorWie()],
        ['trechter.binnenBudget', 'binnen budget'],
        ['trechter.teKoop', 'direct te koop']
      ].map(([pad, lbl]) => { const s = el('div', 'tr-stap', eng(pad, 'int', 'tr-getal'), el('span', 'tr-label', lbl)); trBox.append(s); return s; });

      // legenda: wat de rijen zijn en wat de vakjes betekenen
      legenda = el('p', 'w-legenda');
      const tk = u.trechter.teKoop;
      if (n === tk) legenda.append('Alle ', eng('trechter.teKoop'), ' die direct te koop zijn. ');
      else legenda.append('De ' + pp.woord(n) + ' hoogste scores van de ', eng('trechter.teKoop'), ' die direct te koop zijn. ');
      legenda.append('Vakjes van links naar rechts: ');
      crit.forEach((c, i) => {
        if (i) legenda.append(', ');
        legenda.append(criteriumKort(c) + ' ', eng('top.0.criteria.' + i + '.gewicht'));
      });
      legenda.append(' punten.');

      const bsBox = el('div', 'bijschrift');
      bsBox.setAttribute('aria-hidden', 'true');
      bijschriften = groepen.map(g => {
        const namen = g.map(i => pp.criteriumNaam(crit[i]));
        const naam = namen.length === 1 ? namen[0] : namen.slice(0, -1).join(', ') + ' en ' + criteriumKort(crit[g[g.length - 1]]);
        const sub = el('span', 'bs-gewicht', 'telt ');
        g.forEach((i, k) => { if (k) sub.append(k === g.length - 1 ? ' en ' : ', '); sub.append(eng('top.0.criteria.' + i + '.gewicht')); });
        sub.append(' van de ', eng('maximum'), ' punten');
        if (g.length > 1 || !onderscheidt(g[0])) sub.append(', voor iedereen gelijk');
        return el('div', 'bs', el('span', 'bs-naam', naam), sub);
      });
      bijschriften.push(el('div', 'bs', el('span', 'bs-naam', 'Gesorteerd. De hoogste score staat boven.'),
        el('span', 'bs-gewicht', 'percentage: deel van de ', eng('maximum'), ' punten')));
      bsBox.append(...bijschriften);

      rijenBox = el('div', 'rijen-w');
      rijenBox.setAttribute('role', 'list');
      rijEls = []; vulEls = []; vakEls = []; pctEls = []; bgEls = [];
      rij.forEach((t, r) => {
        const pf = pp.parfum(t.id);
        const seg = el('div', 'seg');
        const vul = [], vak = [];
        t.criteria.forEach(c => {
          const v = el('span', 'seg-vak');
          v.style.setProperty('--g', c.gewicht);
          const i = el('i');
          i.style.transform = 'scaleX(0)';
          v.append(i); seg.append(v); vul.push(i); vak.push(v);
        });
        const pct = el('span', 'wr-pct', eng('top.' + r + '.percentage', 'pct'));
        if (t.gelijkeStand) pct.append(el('small', '', 'gelijk'));
        const bg = el('div', 'wr-bg');
        const e = el('div', 'wr', bg, el('div', 'wr-in', el('span', 'wr-naam', eng('parfums.' + t.id + '.naam', 'tekst'), el('small', '', pf.merk)), seg, pct));
        e.setAttribute('role', 'listitem');
        rijenBox.append(e);
        rijEls.push(e); vulEls.push(vul); vakEls.push(vak); pctEls.push(pct); bgEls.push(bg);
      });

      p.append(el('div', 'weging', trBox, legenda, bsBox, rijenBox));
      laatsteT = 0; nuGroep = -2;
      layout();
    }

    function layout() {
      if (!rijEls.length) { render(laatsteT); return; }
      rijH = Math.ceil(rijEls[0].getBoundingClientRect().height) + 2;
      rijenBox.style.height = n * rijH + 'px';
      // doel voor de overgang: de naam op de eerste kaart (eindpositie, zonder de 16px aanloop)
      const h = document.querySelector('#resultaat .kaart--eerste h3');
      const naam = rijEls[0].querySelector('.wr-naam');
      if (h && naam) {
        const b = h.getBoundingClientRect(), box = rijenBox.getBoundingClientRect();
        const offY = naam.offsetTop;
        // alleen omhoog of op zijn plek blijven, nooit eerst naar beneden of naar het midden
        doel = { dx: 0, dy: Math.min(0, b.top - 16 - box.top - offY) };
      }
      render(laatsteT);
    }

    function render(t) {
      laatsteT = t;
      if (!podium) return;
      const ov = clamp((t - OVERGANG_START) / (DUUR - OVERGANG_START));
      const weg = 1 - clamp(ov * 3);

      // trechter: elke stap even het middelpunt, daarna rustig wat terug (de laatste blijft vol)
      trStappen.forEach((s, i) => {
        const a = ease(clamp((t - TR[i]) / TR_DUUR));
        const terug = i < 3 ? clamp((t - TR[i + 1]) / 300) * 0.45 : 0;
        s.style.opacity = String(a * (1 - terug) * weg);
        s.style.transform = 'translateY(' + ((1 - a) * 6).toFixed(2) + 'px)';
      });

      const rijA = r => ease(clamp((t - RIJ_IN - plekBegin[r] * 30) / 260));
      legenda.style.opacity = String(ease(clamp((t - RIJ_IN) / 260)) * weg);

      bijschriften.forEach((b, i) => {
        const van = i < G ? sGroep(i) : SORT;
        const tot = i < G ? sGroep(i + 1) : Infinity;
        const aIn = clamp((t - van) / 140);
        const aUit = i < G ? 1 - clamp((t - (tot - 100)) / 100) : 1;
        b.style.opacity = String(Math.min(aIn, aUit) * weg);
        b.style.transform = 'translateY(' + ((1 - aIn) * 6).toFixed(2) + 'px)';
      });

      let nu = -1;
      for (let g = 0; g < G; g++) if (t >= sGroep(g) && t < sGroep(g + 1)) nu = g;
      if (nu !== nuGroep) {
        vakEls.forEach(vs => vs.forEach((v, i) => v.classList.toggle('is-nu', nu >= 0 && groepVan[i] === nu)));
        nuGroep = nu;
      }

      const q = easeIO(clamp((t - SORT) / SORT_DUUR));
      const qRuw = clamp((t - SORT) / SORT_DUUR);
      const eind = ease(clamp((t - EIND) / 260));
      rij.forEach((tt, r) => {
        const e = rijEls[r];
        let y = lerp(plekBegin[r] * rijH, r * rijH, q), x = 0;
        let a = rijA(r);
        const beweegt = r !== plekBegin[r];
        if (r === 0) {
          if (ov > 0 && doel) { const k = easeIO(clamp(ov / 0.6)); x = doel.dx * k; y = lerp(y, doel.dy, k); }
          a *= 1 - clamp((ov - 0.5) / 0.35);
        } else a *= weg;
        e.style.opacity = String(a);
        e.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)';
        e.style.zIndex = String(beweegt ? 20 - r : 1);
        // vulling op de plek, per stap
        tt.criteria.forEach((c, i) => {
          const s = sGroep(groepVan[i]) + plekBegin[r] * 22;
          const f = ease(clamp((t - s) / (0.6 * P)));
          vulEls[r][i].style.transform = 'scaleX(' + (f * c.score).toFixed(4) + ')';
        });
        pctEls[r].style.opacity = String(eind);
        // rijen die van plek wisselen krijgen even een kaartje (de betere bovenop), zodat er nooit tekst over tekst schuift
        const til = beweegt ? clamp(Math.sin(Math.PI * qRuw) * 3) : 0;
        bgEls[r].style.opacity = String(r === 0 ? Math.max(til, eind) : til);
      });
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
