/* Crédito por sector y región, mora por comuna, riesgo climático y sucursales. Cada página usa un solo archivo, que arma codigo/detalle.py. */
(() => {
const {N, plata, mesTxt, fecha, C, RAYA, ranura, lista, elegido, compara, nombreDe, tono, raya, serie, vacio, listo, tip, ubica, lineasTip, ejes, ultimos, toca, esReal} = dash.util;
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
function barras(el, F, {d, elegida, alTocar, etiqueta, alto = 380, u = '%', B = bancos()}) {
  el.replaceChildren(); if (!F.length) return vacio(el, 'No hay datos para esta selección.');
  const W = el.clientWidth, h = Math.max(17, Math.min(34, alto / F.length)), H = h * F.length, t = tip(el), largo = W < 420 ? 20 : 34;
  const svg = d3.select(el).insert('svg', 'div').attr('width', W).attr('height', H).attr('role', 'group').attr('aria-label', etiqueta);
  const g = svg.selectAll('g').data(F).join('g').attr('class', 'mb-barra').attr('transform', (_, i) => `translate(0,${i * h})`).attr('tabindex', 0).attr('role', 'button').attr('aria-pressed', (f) => String(f.k === elegida)).attr('aria-label', (f) => f.n + ': ' + B.map((b) => nombreDe(b) + ' ' + N(f.v[b], d) + u).join(', '));
  const lab = g.append('text').attr('y', h / 2).attr('dy', '.32em').text((f) => f.n.length > largo ? f.n.slice(0, largo - 1) + '…' : f.n).style('fill', (f) => f.k === elegida ? 'var(--color-fg)' : null).style('font-weight', (f) => f.k === elegida ? 600 : null);
  const L = d3.max(lab.nodes(), (n) => n.getComputedTextLength()) + 10, x = d3.scaleLinear([0, d3.max(F, (f) => d3.max(B, (b) => f.v[b])) || 1], [0, Math.max(20, W - L - 54)]);
  if (compara()) {
    g.append('line').attr('x1', L).attr('x2', W - 40).attr('y1', h / 2).attr('y2', h / 2).style('stroke', 'var(--cds-chart-grid)');
    [...B].reverse().forEach((b) => g.filter((f) => f.v[b] != null).append('circle').attr('cx', (f) => L + x(f.v[b])).attr('cy', h / 2).attr('r', b === '999' ? 4 : 5).style('fill', color(b)).style('stroke', 'var(--color-panel)'));
  } else {
    const b = elegido();
    g.append('rect').attr('x', L).attr('y', h * .18).attr('height', h * .64).attr('width', (f) => f.v[b] ? Math.max(1, x(f.v[b])) : 0).attr('rx', 2).style('fill', C[0]).style('fill-opacity', (f) => !elegida || f.k === elegida ? 1 : .55);
    if (B.length > 1) g.filter((f) => f.v['999'] != null).append('line').attr('x1', (f) => L + x(f.v['999'])).attr('x2', (f) => L + x(f.v['999'])).attr('y1', h * .08).attr('y2', h * .92).style('stroke', 'var(--color-fg)').style('stroke-width', 2);
    g.append('text').attr('x', W).attr('text-anchor', 'end').attr('y', h / 2).attr('dy', '.32em').text((f) => N(f.v[b], d) + u).style('fill', 'var(--color-fg)');
  }
  g.append('rect').attr('width', W).attr('height', h).style('fill', 'transparent');
  const ir = (f) => alTocar?.(f.k);
  if (!alTocar) g.attr('class', null).attr('tabindex', null).attr('role', 'img').attr('aria-pressed', null);
  g.on('click', (_, f) => ir(f)).on('keydown', (ev, f) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ir(f); } })
    .on('pointermove', (ev, f) => { const [px, py] = d3.pointer(ev, el); lineasTip(t, f.n, [...B.map((b) => ({n: nombreDe(b), c: !compara() && b === '999' && B.length > 1 ? 'var(--color-fg)' : color(b), v: N(f.v[b], d) + u})), ...(f.extra || [])]); ubica(t, el, px, Math.min(py + 10, H - 70)); }).on('pointerleave', () => t.style('display', 'none'));
}
/* Barras de un solo valor: F = [{k, n, v, c (color), nota, extra}]. */
function lista1(el, F, {d, u = '%', etiqueta, alTocar, elegida, alto = 380}) {
  el.replaceChildren(); if (!F.length) return vacio(el, 'No hay datos para esta selección.');
  const W = el.clientWidth, h = Math.max(17, Math.min(34, alto / F.length)), H = h * F.length, t = tip(el), largo = W < 420 ? 20 : 34;
  const svg = d3.select(el).insert('svg', 'div').attr('width', W).attr('height', H).attr('role', alTocar ? 'group' : 'img').attr('aria-label', etiqueta + (alTocar ? '' : ': ' + F.map((f) => f.n + ' ' + N(f.v, d) + u).join(', ')));
  const g = svg.selectAll('g').data(F).join('g').attr('class', alTocar ? 'mb-barra' : null).attr('transform', (_, i) => `translate(0,${i * h})`);
  const lab = g.append('text').attr('y', h / 2).attr('dy', '.32em').text((f) => f.n.length > largo ? f.n.slice(0, largo - 1) + '…' : f.n).style('fill', (f) => f.k === elegida ? 'var(--color-fg)' : null);
  const L = d3.max(lab.nodes(), (n) => n.getComputedTextLength()) + 10, x = d3.scaleLinear([0, d3.max(F, (f) => Math.abs(f.v)) || 1], [0, Math.max(20, W - L - 54)]);
  g.append('rect').attr('x', L).attr('y', h * .18).attr('height', h * .64).attr('width', (f) => f.v ? Math.max(1, x(Math.abs(f.v))) : 0).attr('rx', 2).style('fill', (f) => f.c || C[0]);
  g.append('text').attr('x', W).attr('text-anchor', 'end').attr('y', h / 2).attr('dy', '.32em').text((f) => N(f.v, d) + u).style('fill', 'var(--color-fg)');
  g.append('rect').attr('width', W).attr('height', h).style('fill', 'transparent').on('pointermove', (ev, f) => { const [px, py] = d3.pointer(ev, el); lineasTip(t, f.n, [{n: f.que || etiqueta, v: N(f.v, d) + u}, ...(f.extra || [])]); ubica(t, el, px, Math.min(py + 10, H - 70)); }).on('pointerleave', () => t.style('display', 'none'));
  if (alTocar) g.attr('tabindex', 0).attr('role', 'button').attr('aria-label', (f) => f.n + ': ' + N(f.v, d) + u).on('click', (_, f) => alTocar(f.k)).on('keydown', (ev, f) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); alTocar(f.k); } });
}
/* Color de un banco en una lista de bancos: los elegidos, con su color; el sistema, blanco. */
const enLista = (b) => b === '999' ? 'var(--color-fg)' : compara() ? (lista().includes(b) ? tono(b) : GRIS) : elegido() === '999' || elegido() === b ? C[0] : GRIS;
const redibuja = (...k) => k.forEach((x) => dash.draw(x));
const deSector = () => redibuja('selregion', 'selsector', 'dtit', 'dsub', 'dleg', 'barsector', 'barregion', 'evsector');
const deComuna = () => redibuja('selregc', 'selcomuna', 'ordcom', 'dtit', 'dsub', 'dleg', 'rankcom', 'evcom', 'nubectx');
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

/* ---------- Contexto de las comunas (INE, SIET-Chile) ---------- */
const CTX = {i: 0}, INE = [   /* botón y nombre en los títulos */
  ['Pobreza', 'pobreza por ingresos'], ['Fondo Común Municipal', 'dependencia del Fondo Común Municipal'],
  ['Internet fijo', 'internet fijo en el hogar'], ['Hacinamiento', 'hacinamiento']];
const deContexto = () => redibuja('selctx', 'dtit', 'dsub', 'dleg', 'gructx', 'nubectx', 'grusuc', 'sinsuc');
dash.draw('selctx', (el) => el.replaceChildren(...INE.map(([n], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', String(i === CTX.i)); b.onclick = () => { CTX.i = i; deContexto(); el.children[i].focus(); }; return b; })));
/* Parte una lista de comunas en cinco grupos iguales según el indicador elegido. val(c) da el valor. */
const quintos = (L, val) => { const o = L.filter((c) => val(c) != null).sort((a, b) => val(a) - val(b)); return d3.range(5).map((q) => o.slice(Math.round(q * o.length / 5), Math.round((q + 1) * o.length / 5))); };
const nombreQ = (q, g, val) => (q === 0 ? 'Menos' : q === 4 ? 'Más' : 'Grupo ' + (q + 1)) + ` (${N(val(g[0]), 0)} a ${N(val(g.at(-1)), 0)}%)`;
const conDeuda = (D, b) => { const G = corte(D, b); return D.comunas.map((c, i) => i).filter((i) => G.d[i] >= MINIMO); };
dash.draw('gructx', (el) => {
  if (!listo(el, 'comunas') || !listo(el, 'panel')) return;
  const D = datos('comunas'), B = bancos(), val = (i) => D.contexto[i][CTX.i], Q = quintos(conDeuda(D, '999'), val);
  const F = Q.map((g, q) => ({k: String(q), n: nombreQ(q, g, val), v: Object.fromEntries(B.map((b) => { const G = corte(D, b), x = g.filter((i) => G.d[i] >= MINIMO).map((i) => pct(G.m[i], G.d[i])); return [b, x.length >= 5 ? d3.median(x) : null]; })), extra: [{n: 'Comunas', v: N(g.length, 0)}]}));
  barras(el, F, {d: 2, etiqueta: 'Mora de la comuna del medio en cada grupo', alto: 230, alTocar: null});
});
dash.draw('nubectx', (el) => {
  if (!listo(el, 'comunas') || !listo(el, 'panel')) return;
  const D = datos('comunas'), b = compara() ? '999' : elegido(), G = corte(D, b), f = D.periodos.at(-1), L = conDeuda(D, b).filter((i) => D.contexto[i][CTX.i] != null).map((i) => ({i, x: D.contexto[i][CTX.i], y: pct(G.m[i], G.d[i]), d: G.d[i]})).sort((p, q) => q.d - p.d);
  if (L.length < 3) return vacio(el, 'Este banco tiene deuda en muy pocas comunas.');
  const W = el.clientWidth, H = 300, m = {l: 44, r: 12, t: 12, b: 40}; el.replaceChildren();
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', `Mora y ${INE[CTX.i][1]} en ${L.length} comunas`), t = tip(el);
  const x = d3.scaleLinear(d3.extent(L, (c) => c.x), [m.l + 8, W - m.r]).nice(), y = d3.scaleLinear([0, d3.max(L, (c) => c.y) || 1], [H - m.b, m.t]).nice(5), r = d3.scaleSqrt([0, d3.max(L, (c) => c.d)], [2.5, 20]);
  y.ticks(5).forEach((z) => { svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(z)).attr('y2', y(z)).style('stroke', 'var(--cds-chart-grid)'); svg.append('text').attr('x', m.l - 8).attr('y', y(z)).attr('dy', '.32em').attr('text-anchor', 'end').text(N(z, y.ticks(5)[1] < 1 ? 1 : 0)); });
  x.ticks(6).forEach((z) => svg.append('text').attr('x', x(z)).attr('y', H - m.b + 16).attr('text-anchor', 'middle').text(N(z, 0)));
  svg.append('text').attr('x', (m.l + W) / 2).attr('y', H - 4).attr('text-anchor', 'middle').text(INE[CTX.i][0] + ', %');
  svg.selectAll('circle').data(L).join('circle').attr('cx', (c) => x(c.x)).attr('cy', (c) => y(c.y)).attr('r', (c) => r(c.d)).style('fill', (c) => String(c.i) === COM.c ? C[1] : C[0]).style('fill-opacity', (c) => String(c.i) === COM.c ? 1 : .5).style('stroke', 'var(--color-panel)').style('cursor', 'pointer')
    .on('pointermove pointerdown', (ev, c) => { const [px, py] = d3.pointer(ev, el); lineasTip(t, D.comunas[c.i][0], [{n: INE[CTX.i][0], v: N(c.x, 1) + '%'}, {n: 'Mora', v: N(c.y, 2) + '%'}, {n: 'Deuda', v: monto(c.d, f)}]); ubica(t, el, px, Math.min(py + 10, H - 70)); }).on('pointerleave', () => t.style('display', 'none'))
    .on('click', (_, c) => { COM.c = COM.c === String(c.i) ? '' : String(c.i); deComuna(); });
});

/* ---------- Riesgo climático ---------- */
const CLI = {a: 'fuego', g: 'agro'}, AM = {fuego: 1, seco: 2, volcan: 3, tsunami: 4}, GR = {agro: 1, tran: 2};
const NGR = {agro: 'agro, forestal y pesca', tran: 'sectores de transición'};
/* Cada amenaza: botón, título de la lista de bancos, título y explicación de la lista de comunas, unidad y decimales. */
const AMENAZA = {
  fuego: ['Incendios', 'Deuda en comunas con un gran incendio', 'Las comunas más quemadas', 'Superficie quemada en su peor temporada, %. De 2014-2015 a 2023-2024. El incendio se anota entero en la comuna donde partió', '%', 0],
  seco: ['Sequía', 'Deuda en comunas donde más sube la sequía', 'Las comunas donde más sube la sequía', 'Aumento de los períodos de sequía hacia 2035-2065, puntos del índice de ARClim', '', 1],
  volcan: ['Volcanes', 'Deuda en comunas con viviendas en zona volcánica', 'Las comunas con más viviendas en zona volcánica', 'Viviendas en zona de amenaza por erupciones, %', '%', 0],
  tsunami: ['Tsunami', 'Deuda en comunas con viviendas en zona de tsunami', 'Las comunas con más viviendas en zona de tsunami', 'Viviendas urbanas en zona de inundación por tsunami, %', '%', 0]
};
const expuesta = (c) => c[2][AM[CLI.a] - 1];
const ORIGEN = {fuego: 'CONAF', seco: 'ARClim', volcan: 'INE', tsunami: 'INE'};
const deClima = () => { ['rankclima', 'evclima', 'comclima'].forEach((k) => { document.getElementById('d-' + k).dataset.fuente = 'CMF · ' + ORIGEN[CLI.a]; }); document.getElementById('d-sevclima').dataset.fuente = CLI.a === 'fuego' ? 'CONAF · INE' : ORIGEN[CLI.a]; redibuja('selamenaza', 'selgrupo', 'dtit', 'dsub', 'dleg', 'rankclima', 'evclima', 'comclima', 'sevclima', 'ranksec', 'evsec', 'regsec', 'detsec'); };
const boton = (op, ver, pon) => (el) => el.replaceChildren(...op.map(([k, n]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', String(k === ver())); b.onclick = () => { pon(k); deClima(); [...el.children].find((x) => x.getAttribute('aria-pressed') === 'true')?.focus(); }; return b; }));
dash.draw('selamenaza', boton(Object.entries(AMENAZA).map(([k, x]) => [k, x[0]]), () => CLI.a, (k) => { CLI.a = k; }));
dash.draw('selgrupo', boton([['agro', 'Agro, forestal y pesca'], ['tran', 'Transición']], () => CLI.g, (k) => { CLI.g = k; }));
/* Bancos con al menos 1% del total, ordenados por su parte expuesta. M = {banco: [total, parte 1, parte 2]} */
function rankBancos(el, M, j, que) {
  const T = M['999'][0].at(-1), F = Object.entries(M).filter(([, x]) => x[0].at(-1) >= T * .01).map(([b, x]) => ({k: b, n: nombreDe(b), v: pct(x[j].at(-1), x[0].at(-1)), c: enLista(b), que, extra: [{n: 'Monto', v: monto(x[j].at(-1), que === 'De su deuda' ? datos('clima').periodos.at(-1) : datos('clima').trimestres.at(-1))}]})).sort((a, b) => b.v - a.v);
  lista1(el, F, {d: 1, etiqueta: que, alTocar: (b) => b === '999' ? dash.setParams({banco: '999'}) : toca(b)});
}
const evClima = (el, M, P0, j, etiqueta) => {
  const i0 = P0.findIndex((p) => p >= desde(P0)), P = P0.slice(i0);
  lineas(el, [...bancos()].reverse().filter((b) => M[b]).map((b) => ({n: nombreDe(b), c: color(b), raya: trazo(b), p: P.map((_, i) => pct(M[b][j][i0 + i], M[b][0][i0 + i]))})), P, '%', 1, etiqueta);
};
const climaOk = (el) => listo(el, 'clima') && listo(el, 'panel') && datos('clima');
dash.draw('rankclima', (el) => { const D = climaOk(el); if (D) rankBancos(el, D.deuda, AM[CLI.a], 'De su deuda'); });
dash.draw('evclima', (el) => { const D = climaOk(el); if (D) evClima(el, D.deuda, D.periodos, AM[CLI.a], 'Deuda en comunas expuestas'); });
dash.draw('comclima', (el) => {
  const D = climaOk(el); if (!D) return;
  const B = bancos(), guia = compara() ? '999' : elegido(), f = D.periodos.at(-1), m = {}, q = {};
  for (const [b, c, d, x] of D.actual) for (const k of b === '999' ? [b] : [b, '999']) { (m[k] ??= {})[c] = (m[k][c] || 0) + d; (q[k] ??= {})[c] = (q[k][c] || 0) + x; }
  const F = D.comunas.map((c, i) => ({k: String(i), n: c[0], c, i})).filter((x) => expuesta(x.c) && m[guia]?.[x.i]).map((x) => ({...x, v: Object.fromEntries(B.map((b) => [b, pct(m[b]?.[x.i] || 0, D.deuda[b]?.[0].at(-1))])), extra: [{n: 'Deuda' + (guia === '999' && B.length > 1 ? ' del sistema' : ''), v: monto(m[guia][x.i], f)}, {n: 'Mora de 90 días o más', v: N(pct(q[guia][x.i], m[guia][x.i]), 2) + '%'}, {n: 'Región', v: D.regiones[x.c[1]]}]}));
  F.sort((a, b) => b.v[guia] - a.v[guia]);
  barras(el, F.slice(0, 15), {d: 2, etiqueta: 'Peso de cada comuna expuesta en la deuda', alTocar: null});
});
dash.draw('sevclima', (el) => {
  const D = climaOk(el); if (!D) return;
  const [,, que,, u, d] = AMENAZA[CLI.a], F = D.comunas.filter(expuesta).map((c) => ({k: c[0], n: c[0], v: c[3][AM[CLI.a] - 1], c: GRIS, que: {fuego: 'Superficie quemada', seco: 'Aumento'}[CLI.a] || 'Viviendas', extra: [...(CLI.a === 'fuego' ? [{n: 'Temporada', v: c[4]}, {n: 'Viviendas en zona de incendio', v: c[5] == null ? 'sin datos' : N(c[5], 0) + '%'}] : []), {n: 'Región', v: D.regiones[c[1]]}]})).sort((a, b) => b.v - a.v).slice(0, 15);
  lista1(el, F, {d, u, etiqueta: que});
});
dash.draw('ranksec', (el) => { const D = climaOk(el); if (D) rankBancos(el, D.credito, GR[CLI.g], 'Del crédito comercial'); });
dash.draw('evsec', (el) => { const D = climaOk(el); if (D) evClima(el, D.credito, D.trimestres, GR[CLI.g], 'Crédito a ' + NGR[CLI.g]); });
dash.draw('regsec', (el) => {
  const D = climaOk(el); if (!D) return;
  const B = bancos(), j = 2 + GR[CLI.g], guia = compara() ? '999' : elegido(), R = Object.fromEntries(D.region.map((r) => [r[0] + '|' + r[1], r]));
  const F = D.regiones.map((n, i) => ({k: String(i), n, v: Object.fromEntries(B.map((b) => { const r = R[b + '|' + i]; return [b, r ? pct(r[j], r[2]) : null]; })), extra: [{n: 'Monto' + (guia === '999' && B.length > 1 ? ' del sistema' : ''), v: monto(R[guia + '|' + i]?.[j] || 0, D.trimestres.at(-1))}]}));
  F.sort((a, b) => (b.v[guia] || 0) - (a.v[guia] || 0));
  barras(el, F, {d: 1, etiqueta: 'Parte del crédito comercial de cada región', alto: 400, alTocar: null});
});
dash.draw('detsec', (el) => {
  const D = climaOk(el); if (!D) return;
  const B = bancos(), guia = compara() ? '999' : elegido(), R = Object.fromEntries(D.sector.map(([b, s, x]) => [b + '|' + s, x]));
  const F = D.grupos[CLI.g].map((n) => ({k: n, n, v: Object.fromEntries(B.map((b) => [b, pct(R[b + '|' + n] || 0, D.credito[b]?.[0].at(-1))])), extra: [{n: 'Monto' + (guia === '999' && B.length > 1 ? ' del sistema' : ''), v: monto(R[guia + '|' + n] || 0, D.trimestres.at(-1))}]}));
  F.sort((a, b) => (b.v[guia] || 0) - (a.v[guia] || 0));
  barras(el, F, {d: 1, etiqueta: 'Peso de cada sector en el crédito comercial', alto: 400, alTocar: null});
});

/* ---------- Sucursales ---------- */
const SUC = {r: '', c: ''}, deSuc = () => redibuja('selregs', 'selcoms', 'dtit', 'dsub', 'dleg', 'colsuc', 'evsuc', 'evper', 'ranksuc', 'cambiosuc', 'tablasuc');
const enSuc = (D) => (s) => SUC.c !== '' ? s[1] === +SUC.c : SUC.r === '' || D.comunas[s[1]][1] === +SUC.r;
const lugarS = (D) => SUC.c !== '' ? D.comunas[+SUC.c][0] : SUC.r !== '' ? 'región de ' + D.regiones[+SUC.r] : 'todo Chile';
const red = (D, b, j, ok) => { const o = D.periodos.map(() => 0); for (const s of D.series) if ((b === '999' || s[0] === b) && ok(s)) s[j].forEach((v, i) => { o[i] += v; }); return o; };
const sucOk = (el) => listo(el, 'sucursales') && listo(el, 'panel') && datos('sucursales');
const bancosS = () => compara() ? lista() : [elegido()];   /* sin el sistema: su cantidad aplastaría la de un banco */
const inicioS = (D) => Math.max(0, D.periodos.findIndex((p) => p.slice(0, 4) >= desde(D.periodos).slice(0, 4)));
dash.draw('selregs', (el) => { const D = datos('sucursales'); if (D) opciones(el, [['', 'Todo Chile'], ...D.regiones.map((r, i) => [String(i), r])], SUC.r, (v) => { SUC.r = v; SUC.c = ''; deSuc(); }); });
dash.draw('selcoms', (el) => { const D = datos('sucursales'); if (D) opciones(el, [['', 'Todas las comunas'], ...D.comunas.map(([n, r], i) => [String(i), n, r]).filter((c) => SUC.r === '' || c[2] === +SUC.r).sort((a, b) => a[1].localeCompare(b[1], 'es'))], SUC.c, (v) => { SUC.c = v; deSuc(); }); });
const evRed = (j, que) => (el) => { const D = sucOk(el); if (!D) return; const i0 = inicioS(D), P = D.periodos.slice(i0); lineas(el, bancosS().map((b) => ({n: nombreDe(b), c: color(b), raya: trazo(b), p: red(D, b, j, enSuc(D)).slice(i0)})), P, '', 0, que + ', ' + lugarS(D)); };
dash.draw('evsuc', evRed(2, 'Sucursales')); dash.draw('evper', evRed(3, 'Personas'));
const porComuna = (D, i) => { const B = bancosS(), m = D.comunas.map(() => Object.fromEntries(B.map((b) => [b, 0]))); for (const s of D.series) for (const b of B) if (b === '999' || s[0] === b) m[s[1]][b] += s[2][i]; return m; };
const enReg = (c) => SUC.r === '' || c.r === +SUC.r;
dash.draw('ranksuc', (el) => {
  const D = sucOk(el); if (!D) return; const B = bancosS(), v = porComuna(D, D.periodos.length - 1), t = (o) => d3.sum(B, (b) => o[b]);
  const F = D.comunas.map(([n, r], i) => ({k: String(i), n, r, v: v[i], extra: [{n: 'Región', v: D.regiones[r]}]})).filter((c) => enReg(c) && t(c.v) > 0).sort((a, b) => t(b.v) - t(a.v)).slice(0, 15);
  barras(el, F, {d: 0, u: '', B, elegida: SUC.c, etiqueta: 'Sucursales por comuna', alTocar: (k) => { SUC.c = SUC.c === k ? '' : k; deSuc(); }});
});
dash.draw('cambiosuc', (el) => {
  const D = sucOk(el); if (!D) return; const B = bancosS(), i0 = inicioS(D), a = porComuna(D, i0), z = porComuna(D, D.periodos.length - 1), t = (o) => d3.sum(B, (b) => o[b]);
  const F = D.comunas.map(([n, r], i) => ({k: String(i), n, r, v: Object.fromEntries(B.map((b) => [b, Math.max(0, a[i][b] - z[i][b])])), extra: compara() ? [] : [{n: 'Antes', v: N(a[i][B[0]], 0)}, {n: 'Hoy', v: N(z[i][B[0]], 0)}]})).filter((c) => enReg(c) && t(c.v) > 0).sort((p, q) => t(q.v) - t(p.v)).slice(0, 15);
  if (!F.length) return vacio(el, 'No hay comunas con menos sucursales en este período.');
  barras(el, F, {d: 0, u: '', B, elegida: SUC.c, etiqueta: 'Sucursales menos por comuna', alTocar: (k) => { SUC.c = SUC.c === k ? '' : k; deSuc(); }});
});
/* Contexto: D.contexto = [comuna, región, lugar en D.comunas o -1, pobreza, Fondo Común, internet fijo, hacinamiento, 4G] */
const hayHoy = (D, b) => { const h = new Set(); for (const s of D.series) if ((b === '999' || s[0] === b) && s[2].at(-1) > 0) h.add(s[1]); return h; };
dash.draw('grusuc', (el) => {
  const D = sucOk(el); if (!D) return; const B = bancosS(), val = (c) => c[3 + CTX.i], H = Object.fromEntries(B.map((b) => [b, hayHoy(D, b)]));
  const F = quintos(D.contexto, val).map((g, q) => ({k: String(q), n: nombreQ(q, g, val), v: Object.fromEntries(B.map((b) => [b, pct(g.filter((c) => H[b].has(c[2])).length, g.length)])), extra: [{n: 'Comunas', v: N(g.length, 0)}]}));
  barras(el, F, {d: 0, B, etiqueta: 'Comunas con sucursal en cada grupo', alto: 230, alTocar: null});
});
const sinBanco = (D) => { const h = hayHoy(D, '999'); return D.contexto.filter((c) => !h.has(c[2])); };
dash.draw('sinsuc', (el) => {
  const D = sucOk(el); if (!D) return; const inv = CTX.i === 2;
  const F = sinBanco(D).filter((c) => c[3 + CTX.i] != null).sort((a, b) => inv ? a[5] - b[5] : b[3 + CTX.i] - a[3 + CTX.i]).slice(0, 12).map((c) => ({k: c[0], n: c[0], v: c[3 + CTX.i], c: GRIS, que: INE[CTX.i][0], extra: [{n: 'Viviendas con señal 4G', v: c[7] == null ? 'sin datos' : N(c[7], 0) + '%'}, {n: 'Tuvo sucursal desde 2013', v: c[2] >= 0 ? 'sí' : 'no'}, {n: 'Región', v: D.regiones[c[1]]}]}));
  lista1(el, F, {d: 0, etiqueta: INE[CTX.i][0], alto: 300});
});
dash.draw('colsuc', (el) => { const D = datos('sucursales'); el.textContent = D ? 'Sucursales en ' + D.periodos[inicioS(D)].slice(0, 4) : ''; });
dash.draw('tablasuc', (el) => {
  const D = datos('sucursales'); if (!D || dash.data('panel').status !== 'ok') return; const i0 = inicioS(D), ok = enSuc(D), T = [...Object.keys(D.nombres), '999'].map((b) => { const s = red(D, b, 2, ok), p = red(D, b, 3, ok); return {b, n: b === '999' ? 'Sistema bancario' : D.nombres[b], a: s[i0], z: s.at(-1), p: p.at(-1)}; }).filter((r) => r.a || r.z).sort((x, y) => x.b === '999' ? 1 : y.b === '999' ? -1 : y.z - x.z);
  el.replaceChildren(...T.map((r) => { const tr = document.createElement('tr'); if (r.b === '999') tr.className = 't'; [r.n, N(r.a, 0), N(r.z, 0), (r.z > r.a ? '+' : '') + N(r.z - r.a, 0), N(r.p, 0), r.z ? N(r.p / r.z, 0) : '—'].forEach((x) => { const td = document.createElement('td'); td.textContent = x; tr.append(td); }); return tr; }));
});

/* ---------- Textos ---------- */
const quien = () => compara() ? 'de cada banco' : elegido() === '999' ? 'del sistema bancario' : 'de ' + nombreDe(elegido());
const TX = {
  barsector: ['sectores', () => 'A qué sectores les prestan', () => `% del crédito comercial ${quien()} en ${donde()}. Toca un sector para seguirlo`],
  barregion: ['sectores', () => SEC.s === '' ? 'Dónde está el crédito comercial' : `Peso por región: ${SEC.s}`, () => SEC.s === '' ? `% del crédito comercial ${quien()} en cada región. Toca una región para verla` : `% del crédito ${HOGAR.includes(SEC.s) ? 'total' : 'comercial'} de cada región. Toca una región para verla`],
  evsector: ['sectores', () => SEC.s === '' ? 'Peso del crédito comercial en el tiempo' : `${SEC.s}: su peso en el tiempo`, () => `% del ${SEC.s === '' || HOGAR.includes(SEC.s) ? 'crédito total' : 'crédito comercial'} en ${donde()}. Desde agosto de 2012`],
  rankcom: ['comunas', () => ({alta: 'Comunas con más mora', baja: 'Comunas con menos mora', deuda: 'Mora en las comunas con más deuda'})[COM.o], () => `Deuda con 90 días o más de atraso, % de la deuda de la comuna. Solo comunas con $5 mil millones o más de deuda${compara() ? ' en el sistema' : ''}. Toca una para seguirla`],
  evcom: ['comunas', (D) => 'Mora en el tiempo: ' + lugar(D), () => 'Deuda con 90 días o más de atraso, % de la deuda. Desde 2008'],
  gructx: ['comunas', () => 'Mora según ' + INE[CTX.i][1], () => `Comunas en cinco grupos iguales, de menos a más. Mora de la comuna del medio de cada grupo, % de la deuda ${quien()}`],
  nubectx: ['comunas', () => 'Comuna por comuna', () => `Mora, %. Cada punto es una comuna y su tamaño es la deuda ${compara() ? 'del sistema' : quien()}. Toca una para verla arriba`],
  grusuc: ['sucursales', () => 'Presencia según ' + INE[CTX.i][1], () => `Comunas en cinco grupos iguales, de menos a más. % de cada grupo con al menos una sucursal ${quien()}`],
  sinsuc: ['sucursales', (D) => `${sinBanco(D).length} comunas sin sucursal de ningún banco`, () => `${INE[CTX.i][0]}, %. Las 12 con ${CTX.i === 2 ? 'menos internet fijo' : ['más pobreza', 'más dependencia', '', 'más hacinamiento'][CTX.i]}`],
  rankclima: ['clima', () => AMENAZA[CLI.a][1], () => '% de la deuda de cada banco. Bancos con al menos 1% del total. Toca uno para seguirlo'],
  evclima: ['clima', () => 'Cómo ha cambiado esa parte', () => `% de la deuda en las mismas ${datos('clima').expuestas[CLI.a]} comunas. Desde 2008`],
  comclima: ['clima', () => 'En qué comunas expuestas está la deuda', () => `% de toda la deuda ${quien()}. Las 15 que más pesan`],
  sevclima: ['clima', () => AMENAZA[CLI.a][2], () => AMENAZA[CLI.a][3]],
  ranksec: ['clima', () => CLI.g === 'agro' ? 'Quién presta más a agro, forestal y pesca' : 'Quién presta más a sectores de transición', () => '% del crédito comercial de cada banco. Bancos con al menos 1% del total. Toca uno para seguirlo'],
  evsec: ['clima', () => CLI.g === 'agro' ? 'Agro, forestal y pesca en el tiempo' : 'Transición en el tiempo', () => `% del crédito comercial ${quien()}. Desde agosto de 2012`],
  regsec: ['clima', () => 'En qué regiones pesa más', () => `${CLI.g === 'agro' ? 'Agro, forestal y pesca' : 'Transición'}, % del crédito comercial ${quien()} en cada región`],
  detsec: ['clima', () => 'Qué sectores hay dentro', () => `% del crédito comercial ${quien()}`],
  evsuc: ['sucursales', (D) => 'Sucursales: ' + lugarS(D), () => `Número de sucursales ${quien()}, a diciembre de cada año`],
  evper: ['sucursales', (D) => 'Personas que trabajan en el banco: ' + lugarS(D), () => `Número de personas ${quien()}, a diciembre de cada año`],
  ranksuc: ['sucursales', () => 'Dónde hay más sucursales', (D) => `Número de sucursales ${quien()}, ${mesTxt(D.periodos.at(-1))}. Toca una comuna para seguirla`],
  cambiosuc: ['sucursales', () => 'Dónde cerraron más', (D) => `Sucursales menos ${quien()} que en ${mesTxt(D.periodos[inicioS(D)])}. Toca una comuna para seguirla`],
  tablasuc: ['sucursales', (D) => 'Bancos en ' + lugarS(D), (D) => `Comparación entre ${mesTxt(D.periodos[inicioS(D)])} y ${mesTxt(D.periodos.at(-1))}`]
};
const texto = (j) => (el) => { const [id, ...f] = TX[el.dataset.g], D = datos(id); el.textContent = D ? f[j](D) : ''; };
dash.draw('dtit', texto(0)); dash.draw('dsub', texto(1));
dash.draw('dnota', (el) => { const D = datos(el.dataset.g); const g = el.dataset.g; if (g === 'contexto') { el.textContent = 'Fuente: INE, SIET-Chile, 29 de diciembre de 2026. Datos de 2024, una foto y no una serie. Los cálculos son propios.'; return; } if (g === 'climasec') { const X = datos('clima'); el.textContent = X ? `Datos de ${mesTxt(X.trimestres.at(-1))}. Fuente: CMF, colocaciones por actividad económica y región.` : ''; return; }
  el.textContent = !D ? '' : g === 'clima' ? `Deuda de ${mesTxt(D.periodos.at(-1))}. Muestra dónde está la deuda, no cuánto se perdería. Fuente: CMF, morosidad por comuna; CONAF, incendios; ARClim, sequía; INE, SIET-Chile, zonas de volcanes y tsunami.` : g === 'sucursales' ? `Datos hasta ${mesTxt(D.periodos.at(-1))}. Fuente: CMF, número de sucursales y personas por comuna.` : g === 'sectores' ? `Datos de ${mesTxt(D.periodos.at(-1))}. Fuente: CMF, colocaciones por actividad económica y región.` : `Datos de ${mesTxt(D.periodos.at(-1))}. Mide distinto que la mora de la página Bancos y su nivel es más bajo. La deuda puede estar registrada en la oficina del banco y no donde vive el deudor. Fuente: CMF, morosidad por comuna.`; });
dash.draw('dleg', (el) => {
  const barra = el.dataset.g.startsWith('bar') || ['rankcom', 'comclima', 'regsec', 'detsec', 'gructx', 'grusuc'].includes(el.dataset.g), sinSis = document.body.dataset.pagina === 'sucursales';
  if (dash.data('panel').status !== 'ok' || !compara() && (sinSis || elegido() === '999')) { el.replaceChildren(); return; }
  el.replaceChildren(...(sinSis ? lista() : bancos()).map((b) => { const s = document.createElement('span'); if (compara()) s.append(raya(b)); else { const i = document.createElement('i'); i.style.background = barra && b === '999' ? 'var(--color-fg)' : color(b); if (barra && b === '999') i.style.width = '3px'; s.append(i); } s.append(nombreDe(b)); return s; }));
});

/* Estas series no parten antes de 2008: "Desde 1998" en la otra página equivale aquí a toda la serie. */
dash.onData(() => { if (dash.params().anios === 0) document.querySelector('.mb-seg [data-anios="2008"]')?.setAttribute('aria-pressed', 'true'); });
})();
{ const id = document.body.dataset.pagina; dash.iniciar(`datos/${id}.json`, id); }
