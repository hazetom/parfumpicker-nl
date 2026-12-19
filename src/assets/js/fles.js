/* fles-6.js: het getekende parfumflesje van ParfumPicker (ronde 3, ontwerp A).

   window.PPFles.svg({ mix, vulling, titel })  geeft een SVG-tekst terug.
     mix      { fris, bloemig, warm, hout }, aandelen die samen 1 zijn. Zonder mix: alle vier gelijk.
              Een aandeel van 0 laat die laag weg. Ook "amber" en "houtachtig" worden begrepen.
     vulling  0 tot 1, standaard 0,8.
     titel    optioneel; dan role="img" met een <title>, anders aria-hidden.
   window.PPFles.zet(svg, { mix, vulling })     past een bestaande fles aan, met een zachte overgang
              van 550 ms; bij prefers-reduced-motion meteen.

   Extra opties bij svg(), niet nodig voor het kleine flesje:
     breedte  width-attribuut in pixels (standaard 48; CSS mag het overschrijven, de hoogte volgt).
     vorm     'facet' (standaard), of de verkende 'schouder' en 'rond'.
     detail   'groot' voor de platen: met etiket, facetranden en een zwaardere schaduwkant.
     id       vast voorvoegsel voor de id's (standaard uniek per fles).

   Geen afhankelijkheden. Kleuren komen uit de variabelen van stijl.css, met een vaste terugval.
   Lijnen zijn haarlijnen op elk formaat (vector-effect: non-scaling-stroke). */
(() => {
  const VOLG = ['hout', 'warm', 'bloemig', 'fris'];                  // van onder naar boven
  const KLEUR = {
    hout: 'var(--hout, #BD7D4E)', warm: 'var(--amber, #ECA846)',
    bloemig: 'var(--bloemig, #EC9AB3)', fris: 'var(--fris, #72CBB7)'
  };
  // doorschijnend; klein iets voller, zodat de kleurverschuiving op 44 tot 56 pixel zichtbaar blijft
  const DEKKING = { klein: { hout: .78, warm: .84, bloemig: .82, fris: .86 }, groot: { hout: .56, warm: .62, bloemig: .62, fris: .66 } };
  const OVERLOOP = { klein: .4, groot: .47 };   // hoeveel van de kleinste buurlaag meedoet in een overgang (max .5)
  const ALIAS = { fris: 'fris', bloemig: 'bloemig', warm: 'warm', amber: 'warm', hout: 'hout', houtachtig: 'hout' };
  const INKT = 'var(--ink, #1B2340)';
  const ST = k => `style="stop-color:${k}"`;   // kleuren via CSS-variabelen (in een attribuut werkt var() niet)
  const INKT_K = 'var(--ink, #1B2340)';
  const DUUR = 550;
  const HAAR = 'vector-effect="non-scaling-stroke"';

  /* De vorm van de fles, in de eenheden van de viewBox (48 bij 80).
     lijf: de buitenkant van het glas; holte: de binnenkant, met dikke wanden en een dikke bodem eronder. */
  const f = n => Math.round(n * 100) / 100;
  function bovenkant(cx, hals) {          // hals: y waar de kraag op het glas rust
    const kw = 11.6, kh = 4.2, nw = 7.8, nh = 6.8;
    return {
      kraag: [f(cx - kw / 2), f(hals - kh - 1.6), kw, kh],
      knop: [f(cx - nw / 2), f(hals - kh - 1.6 - nh), nw, nh],
      spuit: [f(cx + nw / 2), f(hals - kh - 1.6 - nh + 2.6)],
      nek: [f(cx - 4.4), f(cx + 4.4), f(hals - 1.6)]
    };
  }
  function facet() {
    const x0 = 6.5, x1 = 41.5, t = 26, b = 78.6, c = 3.4, r = 1.3;
    const w = 2.8, sch = 3.8, bo = 8, c2 = 2.6, r2_ = .9;
    const hx0 = x0 + w, hx1 = x1 - w, ht = t + sch, hb = b - bo;
    const top = bovenkant(24, t), [n0, n1, ny] = top.nek;
    return {
      lijf: `M${n0} ${ny}V${t}H${x0 + c}L${x0} ${t + c}V${b - r}Q${x0} ${b} ${x0 + r} ${b}H${x1 - r}Q${x1} ${b} ${x1} ${b - r}V${t + c}L${x1 - c} ${t}H${n1}V${ny}Z`,
      holte: `M${hx0 + c2} ${ht}H${hx1 - c2}L${hx1} ${f(ht + c2)}V${hb - r2_}Q${hx1} ${hb} ${f(hx1 - r2_)} ${hb}H${f(hx0 + r2_)}Q${hx0} ${hb} ${hx0} ${f(hb - r2_)}V${f(ht + c2)}Z`,
      x0: hx0, x1: hx1, top: ht, bodem: hb, voet: b, bx0: x0, bx1: x1,
      glans: [`M${hx0 + 1.9} ${ht + 4.5}V${hb - 3.5}`, `M${hx1 - 1.6} ${ht + 4}V${ht + 13}`],
      facet: [`M${x0 + c} ${t}L${hx0 + c2} ${ht}`, `M${x1 - c} ${t}L${hx1 - c2} ${ht}`],
      rand: `M${x1} ${t + c + 2}V${b - r}Q${x1} ${b} ${x1 - r} ${b}H${x0 + r + 3}`,
      ...top
    };
  }
  function schouder() {
    const x0 = 7, x1 = 41, b = 78.6, s = 40, t = 28.5, w = 2.6, bo = 8;
    const top = bovenkant(24, t), [n0, n1, ny] = top.nek;
    const hx0 = x0 + w, hx1 = x1 - w, hb = b - bo;
    return {
      lijf: `M${n0} ${ny}V${t}C${n0} ${t + 4} ${x0} ${t + 3.4} ${x0} ${s}V${b - 1.3}Q${x0} ${b} ${x0 + 1.3} ${b}H${x1 - 1.3}Q${x1} ${b} ${x1} ${b - 1.3}V${s}C${x1} ${t + 3.4} ${n1} ${t + 4} ${n1} ${t}V${ny}Z`,
      holte: `M${n0 + 1.6} ${t + 2.6}H${n1 - 1.6}C${n1 - 1.4} ${t + 6} ${hx1} ${t + 6} ${hx1} ${s + 1.4}V${hb - .9}Q${hx1} ${hb} ${hx1 - .9} ${hb}H${hx0 + .9}Q${hx0} ${hb} ${hx0} ${hb - .9}V${s + 1.4}C${hx0} ${t + 6} ${n0 + 1.4} ${t + 6} ${n0 + 1.6} ${t + 2.6}Z`,
      x0: hx0, x1: hx1, top: t + 4.2, bodem: hb, voet: b, bx0: x0, bx1: x1,
      glans: [`M${hx0 + 1.9} ${s + 4}V${hb - 3.5}`, `M${hx1 - 1.6} ${s + 3}V${s + 11}`],
      facet: [],
      ...top
    };
  }
  function rond() {
    const cx = 24, cy = 56.4, R = 21.6, b = 77.4, w = 2.8, bo = 6.6;
    const hw = 5.2, ht = cy - Math.sqrt(R * R - hw * hw) + .3;
    const top = bovenkant(24, f(ht - .4)), [n0, n1, ny] = top.nek;
    const vb = Math.sqrt(R * R - (b - cy) ** 2), r = R - w, hb = b - bo, hvb = Math.sqrt(r * r - (hb - cy) ** 2);
    return {
      lijf: `M${n0} ${ny}V${f(ht)}A${R} ${R} 0 0 0 ${f(cx - vb)} ${b}H${f(cx + vb)}A${R} ${R} 0 0 0 ${n1} ${f(ht)}V${ny}Z`,
      holte: `M${cx} ${f(cy - r)}A${r} ${r} 0 0 0 ${f(cx - hvb)} ${hb}H${f(cx + hvb)}A${r} ${r} 0 0 0 ${cx} ${f(cy - r)}Z`,
      x0: f(cx - r), x1: f(cx + r), top: f(cy - r), bodem: hb, voet: b, bx0: cx - R, bx1: cx + R,
      glans: [`M${f(cx - r + 3.4)} ${f(cy - 7)}Q${f(cx - r + 1.6)} ${cy + 2} ${f(cx - r + 4.6)} ${f(cy + 10)}`],
      facet: [],
      ...top
    };
  }
  const VORMEN = { facet: { vb: '0 0 48 80', ...facet() }, schouder: { vb: '0 0 48 80', ...schouder() }, rond: { vb: '0 0 48 80', ...rond() } };

  let teller = 0;
  const staat = new WeakMap();
  const stil = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r2 = n => Math.round(n * 100) / 100;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function normMix(mix) {
    const m = { hout: 0, warm: 0, bloemig: 0, fris: 0 };
    if (mix && typeof mix === 'object') {
      for (const [k, v] of Object.entries(mix)) {
        const a = ALIAS[String(k).toLowerCase()];
        if (a && Number.isFinite(+v) && +v > 0) m[a] += +v;
      }
    }
    const som = VOLG.reduce((s, k) => s + m[k], 0);
    return VOLG.map(k => som > 0 ? m[k] / som : .25);
  }
  const normVulling = v => (v == null || !Number.isFinite(+v)) ? .8 : Math.max(0, Math.min(1, +v));

  /* Kleurstops van de vloeistof, van de bodem (0) naar het oppervlak (1).
     Eén doorlopend verloop, als licht door gekleurd glas: elke kleur heeft een korte kern en loopt
     breed over in de volgende. De breedte van een overgang hangt af van de kleinste van de twee lagen,
     zodat een klein aandeel ook klein in beeld blijft. */
  function stops(mix, T = .45) {
    const lagen = [];
    let a = 0;
    VOLG.forEach((k, i) => { const s = mix[i]; if (s > .002) lagen.push({ k, a, b: a + s, s }); a += s; });
    const out = [];
    lagen.forEach((l, i) => {
      const onder = i ? Math.min(l.s, lagen[i - 1].s) * T : 0;
      const boven = i < lagen.length - 1 ? Math.min(l.s, lagen[i + 1].s) * T : 0;
      out.push([l.a + onder, l.k], [Math.min(1, l.b - boven), l.k]);
    });
    return out;
  }
  const stopTekst = (s, d) => s.map(([o, k]) => `<stop offset="${r2(o * 100)}%" style="stop-color:${KLEUR[k]};stop-opacity:${DEKKING[d][k]}"/>`).join('');

  function maat(vorm, v) {
    const g = VORMEN[vorm];
    const h = v * (g.bodem - g.top);
    return { g, h, y: g.bodem - h };
  }

  function svg(opties = {}) {
    const vorm = VORMEN[opties.vorm] ? opties.vorm : 'facet';
    const g = VORMEN[vorm];
    const id = opties.id || 'ppf' + (++teller) + Math.random().toString(36).slice(2, 6);
    const mix = normMix(opties.mix), v = normVulling(opties.vulling);
    const { h, y } = maat(vorm, v);
    const onderste = VOLG[mix.findIndex(s => s > .002)] || 'hout';
    const [kx, ky, kw, kh] = g.kraag, [nx, ny, nw, nh] = g.knop;
    const titel = opties.titel ? `<title id="${id}-t">${esc(opties.titel)}</title>` : '';
    const rol = opties.titel ? `role="img" aria-labelledby="${id}-t"` : 'aria-hidden="true"';
    const lijn = `fill="none" stroke="${INKT}" stroke-linejoin="round" ${HAAR}`;
    const breedte = opties.breedte || 48, groot = opties.detail === 'groot', d = groot ? 'groot' : 'klein';

    return `<svg xmlns="http://www.w3.org/2000/svg" class="pp-fles" viewBox="${g.vb}" width="${breedte}" height="${r2(breedte * 80 / 48)}" ${rol} focusable="false" style="overflow:visible" data-ppf-id="${id}" data-ppf-vorm="${vorm}" data-ppf-detail="${d}" data-ppf-staat="${mix.map(r2).join(',')},${r2(v)}">${titel}
<defs>
<clipPath id="${id}-h"><path d="${g.holte}"/></clipPath>
<clipPath id="${id}-l"><path d="${g.lijf}"/></clipPath>
<linearGradient id="${id}-v" gradientUnits="userSpaceOnUse" x1="0" y1="${g.bodem}" x2="0" y2="${r2(Math.min(y, g.bodem - .01))}">${stopTekst(stops(mix, OVERLOOP[d]), d)}</linearGradient>
<linearGradient id="${id}-r" x1="0" x2="1" y1="0" y2=".22"><stop offset="0" ${ST(INKT_K)} stop-opacity=".14"/><stop offset=".1" ${ST(INKT_K)} stop-opacity="0"/><stop offset=".17" ${ST('var(--white, #fff)')} stop-opacity=".26"/><stop offset=".36" ${ST('var(--white, #fff)')} stop-opacity="0"/><stop offset=".82" ${ST(INKT_K)} stop-opacity="0"/><stop offset="1" ${ST(INKT_K)} stop-opacity=".18"/></linearGradient>
<linearGradient id="${id}-g" gradientUnits="userSpaceOnUse" x1="${g.bx0}" x2="${g.bx1}" y1="0" y2="0"><stop offset="0" ${ST(INKT_K)} stop-opacity=".07"/><stop offset=".09" ${ST('var(--white, #fff)')} stop-opacity=".42"/><stop offset=".4" ${ST('var(--white, #fff)')} stop-opacity=".1"/><stop offset=".9" ${ST('var(--white, #fff)')} stop-opacity=".06"/><stop offset="1" ${ST(INKT_K)} stop-opacity=".08"/></linearGradient>
<linearGradient id="${id}-f" x1="0" x2="0" y1="0" y2="1"><stop offset="0" data-ppf="voetkleur" style="stop-color:${KLEUR[onderste]}" stop-opacity=".9"/><stop offset="1" data-ppf="voetkleur" style="stop-color:${KLEUR[onderste]}" stop-opacity=".12"/></linearGradient>
<linearGradient id="${id}-m" x1="0" x2="1" y1="0" y2="0"><stop offset="0" ${ST('var(--gold, #A06B1C)')}/><stop offset=".24" ${ST('var(--gold-light, #EBCB8B)')}/><stop offset=".55" ${ST('var(--gold, #A06B1C)')}/><stop offset="1" ${ST('var(--gold-dark, #74500F)')}/></linearGradient>
</defs>
<path d="${g.lijf}" fill="url(#${id}-g)"/>
<rect data-ppf="wand" x="0" y="${r2(y)}" width="48" height="${r2(h)}" fill="url(#${id}-v)" opacity=".34" clip-path="url(#${id}-l)"/>
<rect data-ppf="voet" x="0" y="${g.bodem}" width="48" height="${r2(g.voet - g.bodem)}" clip-path="url(#${id}-l)" fill="url(#${id}-f)" fill-opacity="${r2(.3 * Math.min(1, h / 6))}"/>
<g clip-path="url(#${id}-h)">
<rect data-ppf="vloeistof" x="0" y="${r2(y)}" width="48" height="${r2(h)}" fill="url(#${id}-v)"/>
<rect data-ppf="breking" x="${g.x0}" y="${r2(y)}" width="${r2(g.x1 - g.x0)}" height="${r2(h)}" fill="url(#${id}-r)"/>
<g data-ppf="spiegel" transform="translate(0 ${r2(y)})" opacity="${h > .6 ? 1 : r2(h / .6)}"><path d="M${g.x0} -1Q${g.x0 + 1} 0 ${g.x0 + 3} 0H${g.x1 - 3}Q${g.x1 - 1} 0 ${g.x1} -1" fill="none" stroke="#fff" stroke-opacity=".95" stroke-width="1" ${HAAR}/><path d="M${g.x0} 0H${g.x1}" fill="none" stroke="${INKT}" stroke-opacity=".1" stroke-width="1" transform="translate(0 .9)" ${HAAR}/></g>
${g.glans.map((d, i) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${i ? .55 : .9}" stroke-width="${i ? .9 : 1.25}" stroke-linecap="round" ${HAAR}/>`).join('')}
</g>
<path d="${g.holte}" ${lijn} stroke-opacity=".2" stroke-width=".8"/>
${g.facet.map(d => `<path d="${d}" ${lijn} stroke-opacity=".26" stroke-width=".8"/>`).join('')}
${groot && g.rand ? `<path d="${g.rand}" ${lijn} stroke-opacity=".34" stroke-width="1.9" stroke-linecap="round"/>` : ''}
<path d="${g.lijf}" ${lijn} stroke-opacity=".84" stroke-width="1"/>
<rect x="${kx}" y="${ky}" width="${kw}" height="${kh}" rx=".5" fill="url(#${id}-m)" stroke="${INKT}" stroke-opacity=".78" stroke-width="1" ${HAAR}/>
<path d="M${kx} ${r2(ky + kh * .32)}H${kx + kw}" fill="none" stroke="${INKT}" stroke-opacity=".26" stroke-width=".8" ${HAAR}/>
<path d="M${nx} ${ny + nh}V${ny + 1.2}Q${nx} ${ny} ${nx + 1.2} ${ny}H${nx + nw - 1.2}Q${nx + nw} ${ny} ${nx + nw} ${ny + 1.2}V${ny + nh}" fill="url(#${id}-m)" stroke="${INKT}" stroke-opacity=".78" stroke-width="1" stroke-linejoin="round" ${HAAR}/>
${groot ? `<path d="M${g.x0 + 2} ${r2(g.bodem + 2.1)}H${g.x1 - 2}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.2" stroke-linecap="round" ${HAAR}/>
<path d="M${r2(g.bx0 + 1.05)} ${g.top}V${r2(g.voet - 1.6)}M${r2(g.bx1 - 1.05)} ${g.top}V${r2(g.voet - 1.6)}" ${lijn} stroke-opacity=".13" stroke-width=".8"/>
<g data-ppf="etiket"><path d="M20.4 31.6H27.6" ${lijn} stroke-opacity=".46" stroke-width=".8"/><text x="24" y="34.35" text-anchor="middle" style="font:400 1.32px var(--serif, Georgia, serif);letter-spacing:.34px" fill="${INKT}" fill-opacity=".7">EAU DE PARFUM</text><path d="M22.2 35.8H25.8" ${lijn} stroke-opacity=".38" stroke-width=".8"/></g>` : `<path d="M${g.x0 + 1.5} ${r2(g.bodem + 1.7)}H${g.x1 - 1.5}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1" ${HAAR}/>`}
<ellipse cx="${r2(g.spuit[0] - .55)}" cy="${g.spuit[1]}" rx=".36" ry=".56" fill="${INKT}" fill-opacity=".7"/>
</svg>`;
  }

  /* Een bestaande fles bijwerken naar een toestand (zonder overgang). */
  function teken(el, mix, v) {
    const id = el.getAttribute('data-ppf-id');
    const vorm = VORMEN[el.getAttribute('data-ppf-vorm')] ? el.getAttribute('data-ppf-vorm') : 'facet';
    const { g, h, y } = maat(vorm, v);
    const d = el.getAttribute('data-ppf-detail') === 'groot' ? 'groot' : 'klein';
    const q = s => el.querySelector(`[data-ppf="${s}"]`);
    ['vloeistof', 'breking', 'wand'].forEach(s => { const r = q(s); if (r) { r.setAttribute('y', r2(y)); r.setAttribute('height', r2(h)); } });
    const sp = q('spiegel');
    if (sp) { sp.setAttribute('transform', `translate(0 ${r2(y)})`); sp.setAttribute('opacity', h > .6 ? 1 : r2(h / .6)); }
    const grad = el.querySelector(`#${CSS.escape(id)}-v`);
    if (grad) {
      grad.setAttribute('y2', r2(Math.min(y, g.bodem - .01)));
      const nieuw = stops(mix, OVERLOOP[d]);
      while (grad.firstChild) grad.removeChild(grad.firstChild);
      nieuw.forEach(([o, k]) => {
        const s = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        s.setAttribute('offset', r2(o * 100) + '%');
        s.setAttribute('style', `stop-color:${KLEUR[k]};stop-opacity:${DEKKING[d][k]}`);
        grad.appendChild(s);
      });
    }
    const voet = q('voet');
    if (voet) {
      const onderste = VOLG[mix.findIndex(s => s > .002)] || 'hout';
      el.querySelectorAll('[data-ppf="voetkleur"]').forEach(st => { st.style.stopColor = KLEUR[onderste]; });
      voet.setAttribute('fill-opacity', r2(.3 * Math.min(1, h / 6)));
    }
    el.setAttribute('data-ppf-staat', `${mix.map(r2).join(',')},${r2(v)}`);
  }

  function huidig(el) {
    const s = staat.get(el);
    if (s) return s.nu;
    const d = (el.getAttribute('data-ppf-staat') || '').split(',').map(Number);
    return d.length === 5 && d.every(Number.isFinite) ? { mix: d.slice(0, 4), v: d[4] } : { mix: [.25, .25, .25, .25], v: .8 };
  }

  function zet(el, opties = {}) {
    if (!el || !el.getAttribute || !el.getAttribute('data-ppf-id')) return;
    const van = huidig(el);
    const doel = {
      mix: opties.mix === undefined ? van.mix.slice() : normMix(opties.mix),
      v: opties.vulling === undefined ? van.v : normVulling(opties.vulling)
    };
    const oud = staat.get(el);
    if (oud) cancelAnimationFrame(oud.raf);
    const gelijk = Math.abs(doel.v - van.v) < .001 && doel.mix.every((m, i) => Math.abs(m - van.mix[i]) < .001);
    if (stil() || gelijk || typeof requestAnimationFrame !== 'function') {
      teken(el, doel.mix, doel.v);
      staat.set(el, { nu: doel, raf: 0 });
      return;
    }
    const t0 = performance.now();
    const s = { nu: { mix: van.mix.slice(), v: van.v }, raf: 0 };
    staat.set(el, s);
    const stap = t => {
      const p = Math.min(1, (t - t0) / DUUR);
      const e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;   // in en uit
      s.nu = { mix: van.mix.map((m, i) => m + (doel.mix[i] - m) * e), v: van.v + (doel.v - van.v) * e };
      teken(el, s.nu.mix, s.nu.v);
      if (p < 1) s.raf = requestAnimationFrame(stap);
    };
    s.raf = requestAnimationFrame(stap);
  }

  const api = { svg, zet, vormen: Object.keys(VORMEN), _maten: VORMEN };
  if (typeof window !== 'undefined') window.PPFles = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
