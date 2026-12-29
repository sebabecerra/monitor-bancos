/* Red de bancos por cartera común. Todo se calcula aquí con datos/sectores.json: al actualizar ese archivo, la página se actualiza sola.
   Parecido entre dos bancos: cada uno reparte $100 de crédito comercial entre sectores (y regiones); es cuántos de esos pesos coinciden, sum(min(a, b)). */
(() => {
const {N, mesTxt, fecha, vacio, listo, tip, ubica, lineasTip, ejes, plata} = dash.util;
const HOGAR = ['Consumo', 'Vivienda'], MINIMO = .01;   /* entra a la red quien tiene al menos 1% del crédito comercial */
const ANTES = {'027': 'CorpBanca', '504': 'BBVA', '049': 'Security', '054': 'Rabobank', '056': 'Penta', '058': 'DNB', '057': 'Paris', '045': 'Tokyo-Mitsubishi', '043': 'Nación Argentina', '017': 'Banco do Brasil', '052': 'Deutsche'};
const FUSION = {'027': '039', '504': '014', '049': '028'};   /* CorpBanca con Itaú, BBVA con Scotiabank, Security con BICE */
const CORTO = {'001': 'Chile', '012': 'Estado', '014': 'Scotia', '009': 'Internac.', '059': 'BTG'};
const E = {t: null, banco: '001', otro: null, modo: 'rs', corte: 65, sector: 'Inmobiliario y serv. a empresas', corre: null};
const $ = (id) => document.getElementById(id), AZUL = dash.colors[0], NARANJA = dash.colors[1];
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

/* Montos por banco, región y sector en cada período, una sola vez. */
const base = (() => { let de, m; return () => {
  const d = dash.data('sectores'); if (d.status !== 'ok') return null; if (de === d.data) return m; de = d.data;
  const D = d.data, S = D.sectores.map((n, i) => [n, i]).filter(([n]) => !HOGAR.includes(n)), pos = new Map(S.map(([, i], j) => [i, j])), nR = D.regiones.length, nS = S.length, T = D.periodos.length, monto = new Map();
  for (const [b, r, s, i, v] of D.series) { if (!pos.has(s)) continue; if (!monto.has(b)) monto.set(b, Array.from({length: T}, () => new Float64Array(nR * nS))); const c = r * nS + pos.get(s), x = monto.get(b); for (let j = 0; j < v.length; j++) x[i + j][c] += v[j]; }
  const nombres = {...ANTES, ...Object.fromEntries(D.rows.map((f) => [f.banco, f.nombre]))};
  return m = {P: D.periodos, S: S.map(([n]) => n), R: D.regiones, nR, nS, T, monto, nombre: (b) => nombres[b] || b, foto: {}};
}; })();
const suma = (x) => { let a = 0; for (const v of x) a += v; return a; };
const porSector = (M, x) => { const o = new Float64Array(M.nS); for (let i = 0; i < x.length; i++) o[i % M.nS] += x[i]; return o; };
const comun = (a, b) => { let o = 0; for (let i = 0; i < a.length; i++) o += Math.min(a[i], b[i]); return o * 100; };
/* Los bancos de un período, de mayor a menor, con sus pesos (w), y el parecido de cada par. unidos: junta desde el inicio a los que después se fusionaron. */
function foto(t, modo = E.modo, unidos = false) {
  const M = base(), k = t + modo + unidos; if (M.foto[k]) return M.foto[k];
  const X = new Map();
  for (const [b, x] of M.monto) { const c = unidos && FUSION[b] || b, y = X.get(c); X.set(c, y ? y.map((v, i) => v + x[t][i]) : x[t]); }
  const total = d3.sum(X.values(), suma);
  const B = [...X].map(([b, x]) => { const m = suma(x); return {b, m, parte: m / total, x}; }).filter((f) => f.parte >= MINIMO).sort((a, b) => b.m - a.m);
  B.forEach((f) => { const v = modo === 'rs' ? f.x : porSector(M, f.x); f.w = v.map((z) => z / f.m); });
  const L = []; B.forEach((a, i) => B.slice(i + 1).forEach((b) => L.push({a: a.b, b: b.b, v: comun(a.w, b.w)})));
  const de = new Map(L.flatMap((l) => [[l.a + l.b, l.v], [l.b + l.a, l.v]]));
  let s = 0, p = 0; for (const l of L) { const q = B.find((f) => f.b === l.a).parte * B.find((f) => f.b === l.b).parte; s += q * l.v; p += q; }
  return M.foto[k] = {B, L, v: (a, b) => de.get(a + b), medio: s / p};
}
const ahora = () => foto(E.t);
const elegido = () => { const F = ahora(), hay = (b) => F.B.some((f) => f.b === b); return hay(E.banco) ? E.banco : hay(FUSION[E.banco]) ? FUSION[E.banco] : F.B[0].b; };
const pareja = () => { const F = ahora(), b = elegido(); return E.otro && E.otro !== b && F.v(b, E.otro) != null ? E.otro : F.B.filter((f) => f.b !== b).sort((x, y) => F.v(b, y.b) - F.v(b, x.b))[0].b; };
const peso = (f, s) => { const M = base(), i = M.S.indexOf(s); let o = 0; for (let r = 0; r < M.nR; r++) o += f.x[r * M.nS + i]; return o / f.m * 100; };
/* Tope de la escala de color: el mayor peso del sector en toda la historia, para que el color signifique lo mismo al mover el tiempo. */
const tope = (() => { const m = {}; return (s) => m[s] ??= d3.max(d3.range(base().T), (t) => d3.max(foto(t, 'rs').B, (f) => peso(f, s))); })();
const RAMPA = d3.interpolateRgb('#24324a', '#a9ccff'), color = (f) => RAMPA(Math.sqrt(peso(f, E.sector) / (tope(E.sector) || 1)));

/* Lugar de cada banco: los parecidos quedan cerca. Parte siempre del último período, así un mismo mes se ve siempre igual. */
const lugares = (() => { const m = {}; return (t, W, H, R) => {
  const M = base(), k = [t, E.modo, W].join(), fin = M.T - 1; if (m[k]) return m[k];
  const F = foto(t), previo = t === fin ? null : lugares(fin, W, H, R), n = F.B.map((f, i) => { const p = previo && (previo.get(f.b) || previo.get(FUSION[f.b])), g = i / F.B.length * 2 * Math.PI; return {b: f.b, r: R(f.parte), x: p ? p.x + (previo.has(f.b) ? 0 : 30) : W / 2 + Math.cos(g) * W / 4, y: p ? p.y + (previo.has(f.b) ? 0 : 30) : H / 2 + Math.sin(g) * H / 4}; });
  const esc = Math.min(W, H * 1.5), sim = d3.forceSimulation(n).stop()
    .force('l', d3.forceLink(F.L.map((l) => ({source: l.a, target: l.b, v: l.v}))).id((d) => d.b).distance((l) => esc * (.06 + 1.05 * Math.pow(1 - l.v / 100, 1.25))).strength((l) => .12 + .5 * Math.pow(l.v / 100, 3)))
    .force('c', d3.forceCollide((d) => d.r + (W < 500 ? 11 : 17)).iterations(4)).force('x', d3.forceX(W / 2).strength(.03 * H / W)).force('y', d3.forceY(H / 2).strength(.05));
  for (let i = 0; i < 320; i++) { sim.tick(); n.forEach((d) => { const h = Math.max(d.r, W < 500 ? 34 : 42); d.x = Math.max(h, Math.min(W - h, d.x)); d.y = Math.max(d.r + 6, Math.min(H - d.r - 22, d.y)); }); }
  return m[k] = new Map(n.map((d) => [d.b, d]));
}; })();

function elige(b, otro = null) { E.banco = b; E.otro = otro; pinta(); }
const PARTES = ['titulo', 'red', 'vecinos', 'comparten', 'golpe', 'matriz'];
const pinta = () => PARTES.forEach((k) => dash.draw('red-' + k));
const todo = () => { pinta(); dash.draw('red-tendencia'); };

dash.draw('red-titulo', () => {
  const M = base(); if (!M) return; E.t ??= M.T - 1;
  const F = ahora(), b = elegido(), o = pareja(), f = mesTxt(M.P[E.t]), donde = E.modo === 'rs' ? 'el mismo sector y la misma región' : 'el mismo sector', U = foto(M.T - 1);
  $('red-lead').replaceChildren(...[`Dos bancos quedan unidos si le prestan a lo mismo: un golpe a ese sector o región les llega juntos.`, `En ${mesTxt(M.P.at(-1))}, de cada $100 de crédito comercial, dos bancos coinciden en promedio en $${N(U.medio, 0)}.`].map((t) => { const s = document.createElement('span'); s.textContent = t; return s; }));
  const r = $('red-t'); r.max = M.T - 1; r.value = E.t; r.setAttribute('aria-valuetext', f); $('red-mes').textContent = f[0].toUpperCase() + f.slice(1);
  $('red-corte').value = E.corte; $('red-cortev').textContent = `$${E.corte} de cada $100`;
  document.querySelectorAll('[data-modo]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.modo === E.modo)));
  const sel = $('red-sector'); if (!sel.options.length) sel.replaceChildren(...[...M.S].sort((x, y) => x.localeCompare(y, 'es')).map((s) => new Option(s, s))); sel.value = E.sector;
  $('red-sub').textContent = `Más cerca y con línea más gruesa: carteras más parecidas. Tamaño: crédito comercial. Toca un banco para ver sus lazos.`;
  const T = $('red-ley'), e = document.createElement('i'); e.className = 'red-escala'; e.style.cssText = `width:110px;background:linear-gradient(90deg,${d3.range(0, 1.01, .1).map((z) => RAMPA(Math.sqrt(z))).join()})`;
  const s = document.createElement('span'); s.append(`Color: peso de ${E.sector.toLowerCase()} en su crédito comercial, 0%`, e, `${N(tope(E.sector), 0)}%`); T.replaceChildren(s);
  $('red-vt').textContent = `A quién se parece ${M.nombre(b)}`; $('red-vs').textContent = `De cada $100, cuántos coinciden en ${donde}, ${f}. Toca un banco para comparar`;
  $('red-ct').textContent = `Qué comparten ${M.nombre(b)} y ${M.nombre(o)}`; $('red-cs').textContent = `Coinciden en $${N(F.v(b, o), 0)} de cada $100. Estos son los sectores que más aportan, ${f}`;
  $('red-gt').textContent = `Si cae ${E.sector.toLowerCase()}, a quién golpea`; $('red-gs').textContent = `Parte del crédito comercial de cada banco en ese sector, ${f}. Es exposición, no pérdida`;
  $('red-ms').textContent = `De cada $100 de crédito comercial, cuántos coinciden en ${donde}, ${f}. Toca un par para verlo arriba`;
});

dash.draw('red-red', (el) => {
  if (!listo(el, 'sectores')) return; const M = base(); if (!M) return; E.t ??= M.T - 1;
  const F = ahora(), W = el.clientWidth, H = W < 500 ? 430 : 520, R = d3.scaleSqrt([0, .22], [0, W < 500 ? 30 : 50]), Q = lugares(E.t, W, H, R), sel = elegido();
  let svg = d3.select(el).select('svg'), nuevo = svg.empty() || +svg.attr('width') !== W;
  if (nuevo) { el.replaceChildren(); svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'group'); svg.append('g').attr('class', 'l'); svg.append('g').attr('class', 'n'); tip(el); }
  svg.attr('aria-label', `Red de ${F.B.length} bancos por parecido de su cartera comercial. La tabla de más abajo tiene todos los valores.`);
  const t = d3.select(el).select('.mb-tip'), mueve = (s) => nuevo || quieto.matches ? s : s.transition().duration(E.corre ? 380 : 500).ease(E.corre ? d3.easeLinear : d3.easeCubicOut);
  const mio = (l) => l.a === sel || l.b === sel, L = F.L.filter((l) => l.v >= E.corte).sort((a, b) => mio(a) - mio(b));
  const pon = (s) => s.attr('x1', (l) => Q.get(l.a).x).attr('y1', (l) => Q.get(l.a).y).attr('x2', (l) => Q.get(l.b).x).attr('y2', (l) => Q.get(l.b).y);
  const g = svg.select('.l').selectAll('line').data(L, (l) => l.a + l.b).join((e) => pon(e.append('line')));
  g.order().style('stroke', (l) => mio(l) ? 'var(--color-fg)' : 'var(--cds-chart-axis)').style('stroke-opacity', (l) => mio(l) ? .85 : .5).style('stroke-width', (l) => 1 + Math.max(0, l.v - 45) / 8);
  pon(mueve(g));
  const n = svg.select('.n').selectAll('g').data(F.B, (f) => f.b).join((e) => { const x = e.append('g').attr('class', 'red-nodo').attr('tabindex', 0).attr('role', 'button').attr('transform', (f) => `translate(${Q.get(f.b).x},${Q.get(f.b).y})`); x.append('circle').attr('r', (f) => R(f.parte)); x.append('text').attr('text-anchor', 'middle'); return x; });
  n.attr('aria-pressed', (f) => String(f.b === sel)).attr('aria-label', (f) => `${M.nombre(f.b)}, ${N(f.parte * 100, 1)}% del crédito comercial`)
    .on('click', (_, f) => elige(f.b)).on('keydown', (ev, f) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); elige(f.b); } })
    .on('pointermove', (ev, f) => { const [px, py] = d3.pointer(ev, el), c = F.B.filter((x) => x.b !== f.b).sort((x, y) => F.v(f.b, y.b) - F.v(f.b, x.b))[0]; lineasTip(t, M.nombre(f.b), [{n: 'Crédito comercial', v: plata(f.m)}, {n: 'Parte del sistema', v: N(f.parte * 100, 1) + '%'}, {n: 'Más parecido', v: `${M.nombre(c.b)}, $${N(F.v(f.b, c.b), 0)} de $100`}, {n: E.sector, v: N(peso(f, E.sector), 1) + '%'}]); ubica(t, el, px, Math.min(py + 12, H - 110)); })
    .on('pointerleave', () => t.style('display', 'none'));
  n.select('text').text((f) => W < 500 ? CORTO[f.b] || M.nombre(f.b) : M.nombre(f.b)).attr('y', (f) => R(f.parte) + 14).style('font-weight', (f) => f.b === sel ? 600 : 400);
  n.select('circle').style('stroke', (f) => f.b === sel ? 'var(--color-fg)' : 'var(--color-panel)').style('stroke-width', (f) => f.b === sel ? 3 : 2);
  mueve(n).attr('transform', (f) => `translate(${Q.get(f.b).x},${Q.get(f.b).y})`); mueve(n.select('circle')).attr('r', (f) => R(f.parte)).style('fill', color);
});

/* Barras de un valor por fila: [{k, n, v, c, extra}]. */
function barras(el, L, {d = 0, u = '', antes = '', max, elegida, alTocar, etiqueta}) {
  el.replaceChildren(); const W = el.clientWidth, h = 30, H = h * L.length, t = tip(el), largo = W < 420 ? 21 : 34, val = (f) => antes + N(f.v, d) + u;
  const svg = d3.select(el).insert('svg', 'div').attr('width', W).attr('height', H).attr('role', alTocar ? 'group' : 'img').attr('aria-label', etiqueta + ': ' + L.map((f) => f.n + ' ' + val(f)).join(', '));
  const g = svg.selectAll('g').data(L).join('g').attr('transform', (_, i) => `translate(0,${i * h})`);
  const a = g.append('text').attr('y', h / 2).attr('dy', '.32em').text((f) => f.n.length > largo ? f.n.slice(0, largo - 1) + '…' : f.n), X = d3.max(a.nodes(), (z) => z.getComputedTextLength()) + 10, x = d3.scaleLinear([0, max || d3.max(L, (f) => f.v) || 1], [0, Math.max(20, W - X - 50)]);
  g.append('rect').attr('x', X).attr('y', h * .2).attr('height', h * .6).attr('rx', 2).attr('width', (f) => f.v > 0 ? Math.max(1, x(f.v)) : 0).style('fill', (f) => f.c || AZUL);
  g.append('text').attr('x', W).attr('text-anchor', 'end').attr('y', h / 2).attr('dy', '.32em').text(val).style('fill', 'var(--color-fg)');
  g.append('rect').attr('width', W).attr('height', h).style('fill', 'transparent').on('pointermove', (ev, f) => { const [px, py] = d3.pointer(ev, el); lineasTip(t, f.n, f.extra); ubica(t, el, px, Math.max(0, Math.min(py + 10, H - 70))); }).on('pointerleave', () => t.style('display', 'none'));
  if (alTocar) g.attr('class', 'red-barra').attr('tabindex', 0).attr('role', 'button').attr('aria-pressed', (f) => String(f.k === elegida)).attr('aria-label', (f) => f.n + ' ' + val(f)).on('click', (_, f) => alTocar(f.k)).on('keydown', (ev, f) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); alTocar(f.k); } });
}
dash.draw('red-vecinos', (el) => {
  if (!listo(el, 'sectores')) return; const M = base(), F = ahora(), b = elegido(), o = pareja();
  barras(el, F.B.filter((f) => f.b !== b).map((f) => ({k: f.b, n: M.nombre(f.b), v: F.v(b, f.b), c: f.b === o ? NARANJA : AZUL, extra: [{n: 'Coinciden en', v: `$${N(F.v(b, f.b), 1)} de $100`}, {n: 'Crédito comercial', v: plata(f.m)}]})).sort((x, y) => y.v - x.v), {antes: '$', max: 100, elegida: o, etiqueta: 'Parecido con ' + M.nombre(b), alTocar: (k) => elige(b, k)});
});
dash.draw('red-comparten', (el) => {
  if (!listo(el, 'sectores')) return; const M = base(), F = ahora(), a = F.B.find((f) => f.b === elegido()), b = F.B.find((f) => f.b === pareja()), v = new Float64Array(M.nS);
  for (let i = 0; i < a.w.length; i++) v[i % M.nS] += Math.min(a.w[i], b.w[i]) * 100;
  barras(el, M.S.map((n, i) => ({k: n, n, v: v[i], c: NARANJA, extra: [{n: 'Coinciden en', v: `$${N(v[i], 1)} de $100`}, {n: 'Peso en ' + M.nombre(a.b), v: N(peso(a, n), 1) + '%'}, {n: 'Peso en ' + M.nombre(b.b), v: N(peso(b, n), 1) + '%'}]})).sort((x, y) => y.v - x.v).slice(0, 10), {antes: '$', d: 1, etiqueta: 'Sectores que comparten'});
});
dash.draw('red-golpe', (el) => {
  if (!listo(el, 'sectores')) return; const M = base(), F = ahora(), sis = d3.sum(F.B, (f) => peso(f, E.sector) * f.m) / d3.sum(F.B, (f) => f.m);
  barras(el, F.B.map((f) => ({k: f.b, n: M.nombre(f.b), v: peso(f, E.sector), extra: [{n: 'Parte de su crédito', v: N(peso(f, E.sector), 1) + '%'}, {n: 'Monto', v: plata(peso(f, E.sector) * f.m / 100)}, {n: 'Conjunto de estos bancos', v: N(sis, 1) + '%'}]})).sort((x, y) => y.v - x.v), {d: 1, u: '%', etiqueta: 'Exposición a ' + E.sector, elegida: elegido(), alTocar: (k) => elige(k)});
});
dash.draw('red-tendencia', (el) => {
  if (!listo(el, 'sectores')) return; const M = base(), P = M.P, S = [{n: 'Bancos como estaban en cada fecha', c: AZUL, p: P.map((_, t) => foto(t).medio)}, {n: 'Juntando desde 2012 a los que después se fusionaron', c: NARANJA, raya: '6 4', p: P.map((_, t) => foto(t, E.modo, true).medio)}];
  $('red-tl').replaceChildren(...S.map((s) => { const x = document.createElement('span'), v = d3.select(x).append('svg').attr('class', 'mb-ray').attr('width', 22).attr('height', 8); v.append('line').attr('x2', 22).attr('y1', 4).attr('y2', 4).style('stroke', s.c).style('stroke-width', 2.3).style('stroke-dasharray', s.raya || null); x.append(s.n); return x; }));
  const [a, b] = S.map((s) => s.p.at(-1) - s.p[0]), dice = (z) => Math.abs(z) < 1.5 ? 'casi no cambia' : `${z > 0 ? 'sube' : 'baja'} $${N(Math.abs(z), 0)}`;
  $('red-tt').textContent = b >= 1.5 ? 'La banca se parece más que en 2012' : 'La banca no se ha vuelto más parecida desde 2012';
  $('red-ts').textContent = `De cada $100, cuántos coinciden en promedio entre dos bancos. Tal como estaban, ${dice(a)}. Al descontar las fusiones, ${dice(b)}. El eje no parte de cero`;
  el.replaceChildren(); const W = el.clientWidth, H = 250, m = {l: 44, r: 10, t: 12, b: 24}, v = S.flatMap((s) => s.p);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', S.map((s) => `${s.n}: de ${N(s.p[0], 1)} a ${N(s.p.at(-1), 1)}`).join('. '));
  const x = d3.scaleUtc([fecha(P[0]), fecha(P.at(-1))], [m.l, W - m.r]), y = d3.scaleLinear([Math.floor(d3.min(v) / 10) * 10, Math.ceil(d3.max(v) / 10) * 10], [H - m.b, m.t]);
  ejes(svg, x, y, W, H, m, (z) => '$' + N(z, 0), true);
  S.forEach((s) => svg.append('path').attr('d', d3.line((_, i) => x(fecha(P[i])), (z) => y(z))(s.p)).style('fill', 'none').style('stroke', s.c).style('stroke-width', 2.3).style('stroke-dasharray', s.raya || null).style('stroke-linejoin', 'round'));
  const g = svg.append('line').attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-axis)').style('display', 'none'), t = tip(el);
  svg.append('rect').attr('x', m.l).attr('width', Math.max(0, W - m.l - m.r)).attr('height', H).style('fill', 'transparent').on('pointermove pointerdown', (ev) => { const i = d3.bisector(fecha).center(P, x.invert(d3.pointer(ev, svg.node())[0])), X = x(fecha(P[i])); g.style('display', null).attr('x1', X).attr('x2', X); lineasTip(t, mesTxt(P[i]), [{n: 'Como estaban', c: S[0].c, v: '$' + N(S[0].p[i], 1)}, {n: 'Con fusiones', c: S[1].c, v: '$' + N(S[1].p[i], 1)}]); ubica(t, el, X, 8); }).on('pointerleave', () => { g.style('display', 'none'); t.style('display', 'none'); });
});
dash.draw('red-matriz', (el) => {
  if (!listo(el, 'sectores')) return; const M = base(), F = ahora(), b = elegido(), o = pareja(), T = document.createElement('table'), tono = d3.interpolateRgb('#1f1f1f', '#2f62ad');
  T.className = 'red-matriz'; const c = T.createTHead().insertRow(), cel = (f, tag, x) => { const z = document.createElement(tag); if (x != null) z.textContent = x; f.append(z); return z; };
  cel(c, 'th', 'Banco'); F.B.forEach((f) => { const z = cel(c, 'th', CORTO[f.b] || M.nombre(f.b)); z.scope = 'col'; });
  const q = T.createTBody(); F.B.forEach((f) => { const r = q.insertRow(); cel(r, 'td', M.nombre(f.b)); F.B.forEach((g) => { const z = cel(r, 'td'); if (f === g) { z.textContent = '·'; return; } const v = F.v(f.b, g.b), k = document.createElement('button'); k.type = 'button'; k.textContent = N(v, 0); k.style.background = tono(Math.max(0, v - 20) / 65); k.setAttribute('aria-label', `${M.nombre(f.b)} y ${M.nombre(g.b)}: $${N(v, 0)} de cada $100`); k.setAttribute('aria-pressed', String(f.b === b && g.b === o || f.b === o && g.b === b)); k.onclick = () => elige(f.b, g.b); z.append(k); }); });
  el.replaceChildren(T);
});

function para() { clearInterval(E.corre); E.corre = null; $('red-play').textContent = '▶ Animar'; }
$('red-play').onclick = () => {
  const M = base(); if (!M) return; if (E.corre) return para();
  if (E.t >= M.T - 1) E.t = 0; E.corre = setInterval(() => { if (E.t >= M.T - 1) return para(); E.t++; pinta(); }, 420); $('red-play').textContent = '❚❚ Pausar'; pinta();
};
$('red-t').oninput = (ev) => { para(); E.t = +ev.target.value; pinta(); };
$('red-corte').oninput = (ev) => { E.corte = +ev.target.value; dash.draw('red-titulo'); dash.draw('red-red'); };
$('red-sector').onchange = (ev) => { E.sector = ev.target.value; pinta(); };
document.querySelectorAll('[data-modo]').forEach((x) => { x.onclick = () => { E.modo = x.dataset.modo; todo(); }; });
dash.iniciar('datos/sectores.json', 'sectores');
})();
