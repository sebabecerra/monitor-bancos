/* Crédito por sector y región, y mora por comuna. Los datos los arma codigo/detalle.py y se cargan al acercarse a cada sección. */
(() => {
const {N, plata, mesTxt, fecha, C, RAYA, ranura, lista, elegido, compara, nombreDe, tono, raya, serie, vacio, listo, tip, ubica, lineasTip, ejes, esReal} = dash.util;
const GRIS = 'var(--cds-chart-muted)', SEC = {r: '', s: 'Agricultura y ganadería'}, COM = {r: '', c: '', o: 'alta'};
const HOGAR = ['Consumo', 'Vivienda'], MINIMO = 5000;   /* deuda mínima para entrar a la lista, en millones de pesos */
const bancos = () => compara() ? [...lista(), '999'] : elegido() === '999' ? ['999'] : [elegido(), '999'];
const color = (b) => compara() ? tono(b) : b === '999' && elegido() !== '999' ? GRIS : C[0];
const trazo = (b) => compara() && b !== '999' ? RAYA[ranura(b)] : null;
const desde = (P) => { const a = dash.params().anios ?? 5; if (!a) return P[0]; if (a > 1900) return a + '-01'; const u = P.at(-1); return (+u.slice(0, 4) - a) + u.slice(4); };
const ufDe = (() => { let de, m; return (f) => { const p = dash.data('panel'); if (p.status !== 'ok') return null; if (de !== p.data) { de = p.data; m = new Map(p.data.filter((r) => r.banco === '999').map((r) => [r.fecha, r.uf])); } return m.get(f); }; })();
const monto = (v, f) => { const uf = ufDe(f); return esReal() ? (uf ? plata(v / uf) : '—') : plata(v); };
/* Suma de las series que cumplen un filtro, período por período. "999" suma todos los bancos. */
const suma = (D, b, ok, col = 'v') => { const o = new Float64Array(D.periodos.length); for (const s of D.series) if ((b === '999' || s[0] === b) && ok(s)) { const [i, v] = col === 'v' ? [s[3], s[4]] : col === 'd' ? [s[2], s[3]] : [s[2], s[4]]; for (let j = 0; j < v.length; j++) o[i + j] += v[j]; } return o; };
const datos = (id) => { const d = dash.data(id); return d.status === 'ok' ? d.data : null; };
const pct = (a, b) => b > 0 ? a / b * 100 : null;
const donde = () => SEC.r === '' ? 'todo Chile' : 'la región de ' + datos('sectores').regiones[SEC.r];

function lineas(el, S, P, u, d, etiqueta) {
  const v = S.flatMap((s) => s.p).filter((z) => z != null); if (!v.length) return vacio(el, 'No hay datos para esta selección.');
  const W = el.clientWidth, H = el.classList.contains('tall') ? 380 : 250, m = {l: 44, r: 10, t: 12, b: 24}; el.replaceChildren();
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', etiqueta + ': ' + S.map((s) => s.n + ' ' + N(s.p.at(-1), d) + u).join(', '));
  const x = d3.scaleUtc([fecha(P[0]), fecha(P.at(-1))], [m.l, W - m.r]), y = d3.scaleLinear([0, d3.max(v) || 1], [H - m.b, m.t]).nice(5), q = y.ticks(5), paso = q[1] - q[0];
  ejes(svg, x, y, W, H, m, (z) => N(z, paso < .1 ? 2 : paso < 1 ? 1 : 0), true);
  S.forEach((s) => svg.append('path').attr('d', d3.line().defined((z) => z != null).x((_, i) => x(fecha(P[i]))).y((z) => y(z))(s.p)).style('fill', 'none').style('stroke', s.c).style('stroke-width', s.c === GRIS ? 1.8 : 2.3).style('stroke-dasharray', s.raya || null).style('stroke-linejoin', 'round'));
  const g = svg.append('line').attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-axis)').style('display', 'none'), t = tip(el);
  svg.append('rect').attr('x', m.l).attr('width', Math.max(0, W - m.l - m.r)).attr('height', H).style('fill', 'transparent').on('pointermove pointerdown', (ev) => {
    const i = d3.bisector((f) => fecha(f)).center(P, x.invert(d3.pointer(ev, svg.node())[0])), X = x(fecha(P[i])); g.style('display', null).attr('x1', X).attr('x2', X);
    lineasTip(t, mesTxt(P[i]), S.filter((s) => s.p[i] != null).map((s) => ({n: s.n, c: s.c, v: N(s.p[i], d) + u}))); ubica(t, el, X, 8);
  }).on('pointerleave', () => { g.style('display', 'none'); t.style('display', 'none'); });
}
/* Barras horizontales. Con un banco, la raya clara es el sistema; al comparar, hay un punto por banco. */
function barras(el, F, {d, elegida, alTocar, etiqueta, alto = 380}) {
  el.replaceChildren(); if (!F.length) return vacio(el, 'No hay datos para esta selección.');
  const W = el.clientWidth, h = Math.max(17, Math.min(34, alto / F.length)), H = h * F.length, B = bancos(), t = tip(el), largo = W < 420 ? 20 : 34;
  const svg = d3.select(el).insert('svg', 'div').attr('width', W).attr('height', H).attr('role', 'group').attr('aria-label', etiqueta);
  const g = svg.selectAll('g').data(F).join('g').attr('class', 'mb-barra').attr('transform', (_, i) => `translate(0,${i * h})`).attr('tabindex', 0).attr('role', 'button').attr('aria-pressed', (f) => String(f.k === elegida)).attr('aria-label', (f) => f.n + ': ' + B.map((b) => nombreDe(b) + ' ' + N(f.v[b], d) + '%').join(', '));
  const lab = g.append('text').attr('y', h / 2).attr('dy', '.32em').text((f) => f.n.length > largo ? f.n.slice(0, largo - 1) + '…' : f.n).style('fill', (f) => f.k === elegida ? 'var(--color-fg)' : null).style('font-weight', (f) => f.k === elegida ? 600 : null);
  const L = d3.max(lab.nodes(), (n) => n.getComputedTextLength()) + 10, x = d3.scaleLinear([0, d3.max(F, (f) => d3.max(B, (b) => f.v[b])) || 1], [0, Math.max(20, W - L - 54)]);
  if (compara()) {
    g.append('line').attr('x1', L).attr('x2', W - 40).attr('y1', h / 2).attr('y2', h / 2).style('stroke', 'var(--cds-chart-grid)');
    [...B].reverse().forEach((b) => g.filter((f) => f.v[b] != null).append('circle').attr('cx', (f) => L + x(f.v[b])).attr('cy', h / 2).attr('r', b === '999' ? 4 : 5).style('fill', color(b)).style('stroke', 'var(--color-panel)'));
  } else {
    const b = elegido();
    g.append('rect').attr('x', L).attr('y', h * .18).attr('height', h * .64).attr('width', (f) => f.v[b] ? Math.max(1, x(f.v[b])) : 0).attr('rx', 2).style('fill', C[0]).style('fill-opacity', (f) => !elegida || f.k === elegida ? 1 : .55);
    if (b !== '999') g.filter((f) => f.v['999'] != null).append('line').attr('x1', (f) => L + x(f.v['999'])).attr('x2', (f) => L + x(f.v['999'])).attr('y1', h * .08).attr('y2', h * .92).style('stroke', 'var(--color-fg)').style('stroke-width', 2);
    g.append('text').attr('x', W).attr('text-anchor', 'end').attr('y', h / 2).attr('dy', '.32em').text((f) => N(f.v[b], d) + '%').style('fill', 'var(--color-fg)');
  }
  g.append('rect').attr('width', W).attr('height', h).style('fill', 'transparent');
  const ir = (f) => alTocar(f.k);
  g.on('click', (_, f) => ir(f)).on('keydown', (ev, f) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ir(f); } })
    .on('pointermove', (ev, f) => { const [px, py] = d3.pointer(ev, el); lineasTip(t, f.n, [...B.map((b) => ({n: nombreDe(b), c: !compara() && b === '999' && B.length > 1 ? 'var(--color-fg)' : color(b), v: N(f.v[b], d) + '%'})), ...(f.extra || [])]); ubica(t, el, px, Math.min(py + 10, H - 70)); }).on('pointerleave', () => t.style('display', 'none'));
}
const redibuja = (...k) => k.forEach((x) => dash.draw(x));
const deSector = () => redibuja('selregion', 'selsector', 'dtit', 'dsub', 'dleg', 'barsector', 'barregion', 'evsector');
const deComuna = () => redibuja('selregc', 'selcomuna', 'ordcom', 'dtit', 'dsub', 'dleg', 'rankcom', 'evcom');
function opciones(sel, l, v, alCambiar) { sel.replaceChildren(...l.map(([k, n]) => new Option(n, k))); sel.value = v; sel.onchange = () => alCambiar(sel.value); }

/* ---------- Sector y región ---------- */
const enRegion = (s) => SEC.r === '' || s[1] === +SEC.r;
const comercial = (D) => (s) => !HOGAR.includes(D.sectores[s[2]]);
const delSector = (D) => SEC.s === '' ? comercial(D) : (s) => D.sectores[s[2]] === SEC.s;
dash.draw('selregion', (el) => { const D = datos('sectores'); if (D) opciones(el, [['', 'Todo Chile'], ...D.regiones.map((r, i) => [String(i), r])], SEC.r, (v) => { SEC.r = v; deSector(); }); });
dash.draw('selsector', (el) => { const D = datos('sectores'); if (D) opciones(el, [['', 'Todo el crédito comercial'], ...[...D.sectores].sort((a, b) => a.localeCompare(b, 'es')).map((s) => [s, s])], SEC.s, (v) => { SEC.s = v; deSector(); }); });
dash.draw('barsector', (el) => {
  if (!listo(el, 'sectores') || !listo(el, 'panel')) return;
  const D = datos('sectores'), B = bancos(), T = Object.fromEntries(B.map((b) => [b, suma(D, b, (s) => enRegion(s) && comercial(D)(s)).at(-1)])), f = D.periodos.at(-1);
  const F = D.sectores.filter((s) => !HOGAR.includes(s)).map((n) => { const a = Object.fromEntries(B.map((b) => [b, suma(D, b, (s) => enRegion(s) && D.sectores[s[2]] === n).at(-1)])); return {k: n, n, v: Object.fromEntries(B.map((b) => [b, pct(a[b], T[b])])), extra: compara() ? [] : [{n: 'Monto', v: monto(a[elegido()], f)}]}; });
  if (!T[elegido()] && !compara()) return vacio(el, 'Este banco no tiene crédito comercial en esta región en el último período.');
  F.sort((a, b) => (b.v[elegido()] || 0) - (a.v[elegido()] || 0));
  barras(el, F, {d: 1, elegida: HOGAR.includes(SEC.s) ? '' : SEC.s, etiqueta: 'Peso de cada sector en el crédito comercial', alto: 460, alTocar: (k) => { SEC.s = SEC.s === k ? '' : k; deSector(); }});
});
dash.draw('barregion', (el) => {
  if (!listo(el, 'sectores') || !listo(el, 'panel')) return;
  const D = datos('sectores'), B = bancos(), ok = delSector(D), f = D.periodos.at(-1), com = comercial(D), hogar = HOGAR.includes(SEC.s);
  const F = D.regiones.map((n, i) => { const v = {}, a = {}; B.forEach((b) => { a[b] = suma(D, b, (s) => s[1] === i && ok(s)).at(-1); const base = suma(D, b, (s) => SEC.s === '' ? com(s) : s[1] === i && (hogar || com(s))).at(-1); v[b] = pct(a[b], base); }); return {k: String(i), n, v, extra: compara() ? [] : [{n: 'Monto', v: monto(a[elegido()], f)}]}; });
  barras(el, F, {d: 1, elegida: SEC.r, etiqueta: 'Por región', alto: 460, alTocar: (k) => { SEC.r = SEC.r === k ? '' : k; deSector(); }});
});
dash.draw('evsector', (el) => {
  if (!listo(el, 'sectores') || !listo(el, 'panel')) return;
  const D = datos('sectores'), i0 = D.periodos.findIndex((p) => p >= desde(D.periodos)), P = D.periodos.slice(i0), ok = delSector(D), total = SEC.s === '' || HOGAR.includes(SEC.s) ? () => true : comercial(D);
  const S = [...bancos()].reverse().map((b) => { const a = suma(D, b, (s) => enRegion(s) && ok(s)), t = suma(D, b, (s) => enRegion(s) && total(s)); return {n: nombreDe(b), c: color(b), raya: trazo(b), p: P.map((_, j) => pct(a[i0 + j], t[i0 + j]))}; });
  lineas(el, S, P, '%', 1, 'Evolución');
});

/* ---------- Mora por comuna ---------- */
const deCom = (D) => (s) => COM.c !== '' ? s[1] === +COM.c : COM.r === '' || D.comunas[s[1]][1] === +COM.r;
const lugar = (D) => COM.c !== '' ? D.comunas[+COM.c][0] : COM.r !== '' ? 'región de ' + D.regiones[+COM.r] : 'todo Chile';
dash.draw('selregc', (el) => { const D = datos('comunas'); if (D) opciones(el, [['', 'Todo Chile'], ...D.regiones.map((r, i) => [String(i), r])], COM.r, (v) => { COM.r = v; COM.c = ''; deComuna(); }); });
dash.draw('selcomuna', (el) => { const D = datos('comunas'); if (D) opciones(el, [['', 'Todas las comunas'], ...D.comunas.map(([n, r], i) => [String(i), n, r]).filter((c) => COM.r === '' || c[2] === +COM.r).sort((a, b) => a[1].localeCompare(b[1], 'es'))], COM.c, (v) => { COM.c = v; deComuna(); }); });
dash.draw('ordcom', (el) => el.replaceChildren(...[['alta', 'Más mora'], ['baja', 'Menos mora'], ['deuda', 'Más deuda']].map(([k, n]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', String(k === COM.o)); b.onclick = () => { COM.o = k; deComuna(); [...document.querySelectorAll('[data-draw=ordcom] button')].find((x) => x.getAttribute('aria-pressed') === 'true')?.focus(); }; return b; })));
/* Deuda y mora por comuna en el último mes, de cada banco. */
const cortes = {};
const corte = (D, b) => cortes[b] ??= (() => { const u = D.periodos.length - 1, d = new Float64Array(D.comunas.length), m = new Float64Array(D.comunas.length); for (const s of D.series) if ((b === '999' || s[0] === b) && s[2] + s[3].length > u) { d[s[1]] += s[3][u - s[2]]; m[s[1]] += s[4][u - s[2]]; } return {d, m}; })();
dash.draw('rankcom', (el) => {
  if (!listo(el, 'comunas') || !listo(el, 'panel')) return;
  const D = datos('comunas'), B = bancos(), guia = compara() ? '999' : elegido(), G = corte(D, guia), f = D.periodos.at(-1);
  const F = D.comunas.map(([n, r], i) => ({k: String(i), n, r, i})).filter((c) => (COM.r === '' || c.r === +COM.r) && G.d[c.i] >= MINIMO)
    .map((c) => ({...c, v: Object.fromEntries(B.map((b) => { const q = corte(D, b); return [b, pct(q.m[c.i], q.d[c.i])]; })), extra: [{n: 'Deuda' + (compara() ? ' del sistema' : ''), v: monto(G.d[c.i], f)}, {n: 'Región', v: D.regiones[c.r]}]}));
  F.sort((a, b) => COM.o === 'deuda' ? G.d[b.i] - G.d[a.i] : COM.o === 'baja' ? a.v[guia] - b.v[guia] : b.v[guia] - a.v[guia]);
  barras(el, F.slice(0, 15), {d: 2, elegida: COM.c, etiqueta: 'Mora de 90 días o más por comuna', alTocar: (k) => { COM.c = COM.c === k ? '' : k; deComuna(); }});
});
dash.draw('evcom', (el) => {
  if (!listo(el, 'comunas') || !listo(el, 'panel')) return;
  const D = datos('comunas'), i0 = D.periodos.findIndex((p) => p >= desde(D.periodos)), P = D.periodos.slice(i0), ok = deCom(D);
  const S = [...bancos()].reverse().map((b) => { const m = suma(D, b, ok, 'm'), d = suma(D, b, ok, 'd'); return {n: nombreDe(b), c: color(b), raya: trazo(b), p: P.map((_, j) => pct(m[i0 + j], d[i0 + j]))}; });
  lineas(el, S, P, '%', 2, 'Mora de 90 días o más, ' + lugar(D));
});

/* ---------- Textos ---------- */
const quien = () => compara() ? 'de cada banco' : elegido() === '999' ? 'del sistema bancario' : 'de ' + nombreDe(elegido());
const TX = {
  barsector: ['sectores', () => 'A qué sectores les prestan', () => `% del crédito comercial ${quien()} en ${donde()}. Toca un sector para seguirlo`],
  barregion: ['sectores', () => SEC.s === '' ? 'Dónde está el crédito comercial' : `Peso por región: ${SEC.s}`, () => SEC.s === '' ? `% del crédito comercial ${quien()} en cada región. Toca una región para verla` : `% del crédito ${HOGAR.includes(SEC.s) ? 'total' : 'comercial'} de cada región. Toca una región para verla`],
  evsector: ['sectores', () => SEC.s === '' ? 'Peso del crédito comercial en el tiempo' : `${SEC.s}: su peso en el tiempo`, () => `% del ${SEC.s === '' || HOGAR.includes(SEC.s) ? 'crédito total' : 'crédito comercial'} en ${donde()}. Desde agosto de 2012`],
  rankcom: ['comunas', () => ({alta: 'Comunas con más mora', baja: 'Comunas con menos mora', deuda: 'Mora en las comunas con más deuda'})[COM.o], () => `Deuda con 90 días o más de atraso, % de la deuda de la comuna. Solo comunas con $5 mil millones o más de deuda${compara() ? ' en el sistema' : ''}. Toca una para seguirla`],
  evcom: ['comunas', (D) => 'Mora en el tiempo: ' + lugar(D), () => 'Deuda con 90 días o más de atraso, % de la deuda. Desde 2008']
};
const texto = (j) => (el) => { const [id, ...f] = TX[el.dataset.g], D = datos(id); el.textContent = D ? f[j](D) : ''; };
dash.draw('dtit', texto(0)); dash.draw('dsub', texto(1));
dash.draw('dnota', (el) => { const D = datos(el.dataset.g); el.textContent = !D ? '' : el.dataset.g === 'sectores' ? `Datos de ${mesTxt(D.periodos.at(-1))}. Fuente: CMF, colocaciones por actividad económica y región.` : `Datos de ${mesTxt(D.periodos.at(-1))}. Mide distinto que la mora de arriba y su nivel es más bajo. La deuda puede estar registrada en la oficina del banco y no donde vive el deudor. Fuente: CMF, morosidad por comuna.`; });
dash.draw('dleg', (el) => {
  const barra = el.dataset.g.startsWith('bar') || el.dataset.g === 'rankcom';
  if (dash.data('panel').status !== 'ok' || !compara() && elegido() === '999') { el.replaceChildren(); return; }
  el.replaceChildren(...bancos().map((b) => { const s = document.createElement('span'); if (compara()) s.append(raya(b)); else { const i = document.createElement('i'); i.style.background = barra && b === '999' ? 'var(--color-fg)' : color(b); if (barra && b === '999') i.style.width = '3px'; s.append(i); } s.append(nombreDe(b)); return s; }));
});

/* Cada archivo se pide cuando su sección está cerca de la pantalla. */
const ver = new IntersectionObserver((e) => e.forEach((x) => { if (x.isIntersecting) { ver.unobserve(x.target); dash.cargar(x.target.id, `datos/${x.target.id}.json`); } }), {rootMargin: '800px'});
['sectores', 'comunas'].forEach((id) => ver.observe(document.getElementById(id)));
})();
dash.iniciar('datos/panel_bancos.json');
