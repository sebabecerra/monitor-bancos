/* Catálogo de datos. Lee datos/catalogo.json (lo arma codigo/catalogo.py) y datos/cuentas.json.
   La consulta de series carga recién al abrirla el archivo del monitor que corresponde. */
(() => {
const $ = (id) => document.getElementById(id);
const el = (t, p = {}, ...h) => { const e = Object.assign(document.createElement(t), p); e.append(...h.filter((x) => x != null && x !== '')); return e; };
const llano = (x) => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const per = (f) => /^\d{4}-\d{2}$/.test(f) ? MES[+f.slice(5) - 1] + ' ' + f.slice(0, 4) : f;
const rango = (a, b) => a && b ? (a === b ? per(a) : per(a) + ' a ' + per(b)) : a ? 'Desde ' + per(a) : b ? 'Hasta ' + per(b) : 'Período por confirmar';
const ESTADO = {monitor: 'En el monitor', carpeta: 'Descargado', notebook: 'Con el notebook', clave: 'Con clave de BEST', mano: 'A mano'};
const PLAN = ['1998 a 2007', '2008 a 2021', 'Desde 2022'];
const CONSULTA = ['panel', 'sectores', 'comunas', 'sucursales'];
const F = {q: '', tema: '', nivel: '', estado: '', tabla: ''}; let vista = 'tablas', tope = 40, cat, tablas, cuentas = null;

/* El menú conserva el banco y el período que venían en la dirección. */
document.querySelectorAll('.mb-menu a').forEach((a) => { a.href = a.getAttribute('href') + location.search; });
try { const r = new URL(document.referrer); if (r.origin === location.origin && ['/', '/index.html'].includes(r.pathname)) $('volver').href = '/#projects'; } catch { /* se llegó directo */ }

/* ---------- Búsqueda: tienen que estar todas las palabras. Primero, las que están en el nombre. ---------- */
const VACIAS = new Set(['de', 'la', 'el', 'los', 'las', 'del', 'por', 'y', 'en', 'a', 'un', 'una']);
const palabras = () => llano(F.q).split(/[^a-z0-9%]+/).filter((p) => p && !VACIAS.has(p));
const raiz = (p) => p.length > 4 ? p.replace(/(es|s)$/, '') : p;
/* Otras formas de decir lo mismo: si la palabra empieza así, también se busca la otra. */
const IGUAL = [['hipotec', 'vivienda'], ['moros', 'mora'], ['ganancia', 'utilidad'], ['prestamo', 'credito'], ['colocacion', 'credito'], ['emplead', 'personal'], ['oficina', 'sucursal'], ['inflacion', 'ipc'], ['capital', 'solvencia'], ['ahorro', 'deposito']];
const valor = (o, r) => o._n.startsWith(r) ? 4 : o._n.includes(' ' + r) ? 3 : o._n.includes(r) ? 2 : o._t.includes(r) ? 1 : 0;
const puntaje = (o, P) => { let n = 0; for (const p of P) { const r = raiz(p), v = Math.max(valor(o, r), ...IGUAL.filter(([a]) => p.startsWith(a)).map(([, b]) => valor(o, b) / 2)); if (!v) return 0; n += v; } return n; };
const busca = (L) => { const P = palabras(); return P.length ? L.map((o, i) => [puntaje(o, P), i, o]).filter((x) => x[0]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((x) => x[2]) : L; };
const pasa = (t) => (!F.tema || t.tema === F.tema) && (!F.nivel || t.nivel.includes(F.nivel)) && (!F.estado || t.estado === F.estado) && (!F.tabla || t.id === F.tabla);
const marca = (texto) => {   /* resalta lo buscado, sin pasar por HTML */
  const P = palabras().map(raiz), s = llano(texto), f = document.createDocumentFragment(); if (!P.length || s.length !== texto.length) { f.append(texto); return f; }
  let i = 0; while (i < texto.length) { const c = P.map((p) => [s.indexOf(p, i), p.length]).filter((x) => x[0] >= 0).sort((a, b) => a[0] - b[0])[0]; if (!c) break; f.append(texto.slice(i, c[0]), el('mark', {textContent: texto.slice(c[0], c[0] + c[1])})); i = c[0] + c[1]; }
  f.append(texto.slice(i)); return f;
};
const estado = (e) => el('span', {className: 'ct-est ' + e, textContent: ESTADO[e]});
async function copia(t, donde, listo = 'Copiado') { let ok = true; try { await navigator.clipboard.writeText(t); } catch { ok = false; } const a = donde.textContent; donde.textContent = ok ? listo : 'No se pudo copiar'; setTimeout(() => { donde.textContent = a; }, 1800); }

/* ---------- Filas ---------- */
function filaVar(v) {
  const t = tablas[v.tabla], ver = el('button', {type: 'button', className: 'ct-boton', textContent: CONSULTA.includes(t.id) ? 'Consultar' : 'Ver tabla'});
  ver.setAttribute('aria-label', ver.textContent + ': ' + v.nombre);
  ver.onclick = () => CONSULTA.includes(t.id) ? abre(v) : irTabla(t.id);
  return el('div', {className: 'ct-var'}, el('div', {}, el('b', {}, marca(v.nombre)), el('p', {}, v.que)), el('p', {}, v.unidad, el('br'), t.nivel.join(', ')), el('p', {}, rango(v.desde, v.hasta), el('br'), t.frec), ver);
}
function filaTabla(t) {
  const d = el('details', {className: 'ct-tab'}); d.id = 't-' + t.id;
  d.append(el('summary', {}, el('div', {}, el('b', {}, marca(t.nombre)), el('p', {}, t.que)), el('p', {}, rango(t.desde, t.hasta), el('br'), t.frec), estado(t.estado)));
  d.addEventListener('toggle', () => {
    if (!d.open || d.querySelector('.ct-det')) return;
    const n = cat.variables.filter((v) => v.tabla === t.id).length, dl = el('dl');
    const dato = (k, ...v) => dl.append(el('dt', {textContent: k}), el('dd', {}, ...v));
    dato('Detalle', t.nivel.join(', ')); dato('Fuente', el('a', {href: t.enlace, textContent: t.fuente})); if (t.uso) dato('Uso', t.uso); if (t.cuidado) dato('Cuidado', t.cuidado);
    if (t.archivo) dato('Archivo', el('code', {textContent: 'bancos/' + t.archivo}));
    const b = el('div', {className: 'mb-ctl'});
    if (n) b.append(el('button', {type: 'button', className: 'ct-boton', textContent: n === 1 ? 'Ver su variable' : `Ver sus ${n} variables`, onclick: () => { F.tabla = t.id; F.q = $('q').value = ''; cambia('variables'); }}));
    if (['balances', 'resultados'].includes(t.id)) b.append(el('button', {type: 'button', className: 'ct-boton', textContent: 'Buscar sus cuentas', onclick: () => { F.tabla = t.id; F.q = $('q').value = ''; cambia('cuentas'); }}));
    if (t.pagina) b.append(el('a', {className: 'ct-boton', href: t.pagina + location.search, textContent: 'Ver en el monitor'}));
    const D = el('div', {className: 'ct-det'}, dl, b);
    if (t.codigo) {
      const cod = (t.codigo.includes('BANCOS/') ? 'from pathlib import Path\nimport pandas as pd\nBANCOS = Path.home()/"Library/CloudStorage/Dropbox/bancos"\n' : t.codigo.includes('pd.') ? 'import pandas as pd\n' : '') + (/^(import|\w+ = |extras|best)/.test(t.codigo) ? t.codigo : 'datos = ' + t.codigo);
      b.append(el('button', {type: 'button', className: 'ct-boton', textContent: 'Copiar código', onclick: (e) => copia(cod, e.currentTarget)}));
      D.append(el('pre', {}, el('code', {textContent: cod})));
    }
    d.append(D);
  });
  return d;
}
const filaCuenta = (c) => el('div', {className: 'ct-cta'}, el('code', {}, marca(c.cod)), el('div', {}, c.nombre ? marca(c.nombre) : 'Sin nombre en la CMF'), el('span', {textContent: c.tipo}), el('span', {textContent: PLAN[c.plan]}));
function irTabla(id) { Object.assign(F, {q: '', tema: '', nivel: '', estado: '', tabla: id}); $('q').value = ''; cambia('tablas'); const d = $('t-' + id); if (d) { d.open = true; d.scrollIntoView({block: 'center'}); } }

/* ---------- Pantalla ---------- */
function cambia(v) { vista = v; tope = 40; pinta(); }
async function pinta() {
  const T = busca(cat.tablas.filter(pasa)), V = busca(cat.variables.filter((v) => pasa(tablas[v.tabla])));
  if (F.q && vista === 'variables' && !V.length && T.length) vista = 'tablas'; else if (F.q && vista === 'tablas' && !T.length && V.length) vista = 'variables';
  if (vista === 'cuentas' && !cuentas) { $('nota').textContent = 'Cargando las cuentas…'; try { await cargaCuentas(); } catch { $('nota').textContent = 'No se pudieron cargar las cuentas. Recarga la página.'; return; } if (vista !== 'cuentas') return; }
  const C = cuentas ? busca(cuentas.filter((c) => !['balances', 'resultados'].includes(F.tabla) || c.de === F.tabla)) : null, L = {variables: V, tablas: T, cuentas: C}[vista];
  document.querySelectorAll('#vistas button').forEach((b) => { const k = b.dataset.v, n = {variables: V.length, tablas: T.length, cuentas: C?.length}[k]; b.setAttribute('aria-pressed', String(k === vista)); b.textContent = {variables: 'Variables', tablas: 'Tablas', cuentas: 'Cuentas contables'}[k] + (n == null ? '' : ` (${n.toLocaleString('es-CL')})`); });
  for (const k of ['tema', 'nivel', 'estado']) { $(k).value = F[k]; $(k).hidden = vista === 'cuentas'; }
  $('limpiar').hidden = !(F.q || F.tema || F.nivel || F.estado || F.tabla);
  $('nota').textContent = {variables: 'Cada variable es una columna de alguna tabla. Consultar abre el gráfico y los datos.', tablas: 'Toca una tabla para ver la fuente, las condiciones de uso y el código para cargarla.', cuentas: 'Códigos de los balances y resultados de la CMF. Se puede buscar por nombre o por código.'}[vista] + (F.tabla ? ` Solo ${tablas[F.tabla].nombre}.` : '');
  const otras = {variables: T.length ? 'tablas' : '', tablas: V.length ? 'variables' : '', cuentas: V.length ? 'variables' : ''}[vista];
  $('lista').replaceChildren(...(L.length ? L.slice(0, tope).map({variables: filaVar, tablas: filaTabla, cuentas: filaCuenta}[vista]) : [el('p', {className: 'ct-vacio'}, 'Nada coincide aquí. ', otras ? el('button', {type: 'button', className: 'ct-boton', textContent: `Ver ${otras}`, onclick: () => cambia(otras)}) : 'Prueba con otra palabra o quita los filtros.')]));
  $('mas').hidden = L.length <= tope;
}
async function cargaCuentas() {
  const r = await fetch('datos/cuentas.json', {cache: 'no-cache'}); if (!r.ok) throw new Error(r.status);
  cuentas = (await r.json()).map(([p, plan, cod, nombre]) => ({de: p === 'b' ? 'balances' : 'resultados', tipo: p === 'b' ? 'Balance' : 'Resultados', plan, cod, nombre, _n: llano(nombre), _t: cod}))
    .sort((a, b) => b.plan - a.plan || a.cod.length - b.cod.length || (a.cod < b.cod ? -1 : 1));
}
$('q').oninput = () => { F.q = $('q').value; tope = 40; pinta(); };
for (const k of ['tema', 'nivel', 'estado']) $(k).onchange = () => { F[k] = $(k).value; F.tabla = ''; tope = 40; pinta(); };
$('limpiar').onclick = () => { Object.assign(F, {q: '', tema: '', nivel: '', estado: '', tabla: ''}); $('q').value = ''; cambia(vista); };
$('vistas').onclick = (e) => { const b = e.target.closest('button'); if (b && cat) cambia(b.dataset.v); };
$('mas').onclick = () => { tope += 60; pinta(); };

/* ---------- Consulta de una serie ---------- */
const ARCHIVO = {panel: 'panel_bancos', sectores: 'sectores', comunas: 'comunas', sucursales: 'sucursales'}, guardado = {};
const trae = (id) => guardado[id] ??= fetch(`datos/${ARCHIVO[id]}.json`, {cache: 'no-cache'}).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { delete guardado[id]; throw e; });
const COLOR = ['#4d8ae6', '#d76e38'];
let Q = null, sel = {};
const opciones = (L, v, etiqueta, clave) => { const s = el('select', {className: 'dash-select'}); s.setAttribute('aria-label', etiqueta); s.append(...L.map(([k, n]) => new Option(n, k))); s.value = L.some((x) => x[0] === v) ? v : L[0][0]; sel[clave] = s.value; s.onchange = () => { sel[clave] = s.value; dibuja(); }; return s; };
const orden = (L) => L.sort((a, b) => a[1].localeCompare(b[1], 'es'));
/* Cada fuente dice qué se puede elegir y cómo sacar la serie [períodos, valores] de un banco. */
const FUENTE = {
  panel: (J, col) => {
    const m = new Map(); J.rows.forEach((r) => { if (!m.has(r.banco)) m.set(r.banco, []); m.get(r.banco).push(r); });
    const B = [...m].filter(([, f]) => f.some((r) => r[col] != null)).map(([b, f]) => [b, f.at(-1).nombre]);
    return {bancos: B, extra: [], serie: (b) => (m.get(b) || []).filter((r) => r[col] != null).map((r) => [r.fecha, r[col]])};
  },
  sectores: (J) => ({bancos: nombres(J), extra: [['r', 'Región', [['', 'Todas las regiones'], ...J.regiones.map((r, i) => [String(i), r])]], ['s', 'Sector', [['', 'Todos los sectores'], ...J.sectores.map((r, i) => [String(i), r])]]],
    serie: (b) => suma(J, J.series.filter((x) => (b === '999' || x[0] === b) && (sel.r === '' || x[1] === +sel.r) && (sel.s === '' || x[2] === +sel.s)).map((x) => [x[3], x[4]]))}),
  comunas: (J, col) => ({bancos: nombres(J), extra: [comuna(J)], serie: (b) => {
    const X = J.series.filter((x) => (b === '999' || x[0] === b) && (sel.c === '' || x[1] === +sel.c)), d = suma(J, X.map((x) => [x[2], x[3]])), m = suma(J, X.map((x) => [x[2], x[4]]));
    return col === 'deuda' ? d : col === 'mora90' ? m : d.map(([f, v], i) => [f, v > 0 ? m[i][1] / v * 100 : null]).filter((x) => x[1] != null); }}),
  sucursales: (J, col) => ({bancos: nombres(J), extra: [comuna(J)], serie: (b) => suma(J, J.series.filter((x) => (b === '999' || x[0] === b) && (sel.c === '' || x[1] === +sel.c)).map((x) => [0, x[col === 'personas' ? 3 : 2]]))})
};
const comuna = (J) => ['c', 'Comuna', [['', 'Todo Chile'], ...orden(J.comunas.map((c, i) => [String(i), c[0]]))]];
/* Bancos con datos en el archivo. El nombre sale del último período, de la lista del archivo o del panel si ya está cargado. */
let NOMBRE = {};
const nombres = (J) => { const n = {...NOMBRE, ...J.nombres}; J.rows.forEach((r) => { n[r.banco] = r.nombre; }); return [...new Set(J.series.map((x) => x[0]))].filter((b) => n[b]).map((b) => [b, n[b]]).concat([['999', 'Sistema bancario']]); };
/* Suma series [inicio, valores]. Quita los períodos vacíos de los extremos. */
const suma = (J, X) => { const o = new Float64Array(J.periodos.length); X.forEach(([i, v]) => v.forEach((x, k) => { o[i + k] += x; })); let a = 0, z = o.length; while (a < z && !o[a]) a++; while (z > a && !o[z - 1]) z--; return J.periodos.slice(a, z).map((f, i) => [f, Math.round(o[a + i] * 10) / 10]); };

async function abre(v) {
  const t = tablas[v.tabla]; Q = null; $('c-tit').textContent = v.nombre; $('c-sub').textContent = [v.que, v.unidad].filter(Boolean).join('. ') + '.';
  $('c-filtros').replaceChildren(); $('c-ley').replaceChildren(); $('c-cols').replaceChildren(); $('c-filas').replaceChildren(); $('c-graf').textContent = t.id === 'panel' ? 'Cargando los datos (12 MB)…' : 'Cargando los datos…'; $('c-aviso').textContent = '';
  $('c-bajar').disabled = $('c-copiar').disabled = true; $('consulta').showModal();
  const pedido = abre.n = (abre.n || 0) + 1; let J;
  try { J = await trae(t.id); } catch { if (pedido === abre.n) $('c-graf').textContent = 'No se pudieron cargar los datos. Cierra y vuelve a intentar.'; return; }
  if (pedido !== abre.n) return;
  if (t.id === 'panel') J.rows.forEach((r) => { NOMBRE[r.banco] = r.nombre; });
  sel = {}; const f = FUENTE[t.id](J, v.col), B = orden(f.bancos.filter((b) => b[0] !== '999')), S = f.bancos.some((b) => b[0] === '999') ? [['999', 'Sistema bancario']] : [];
  const pide = (new URLSearchParams(location.search).get('banco') || '').split(',');
  $('c-filtros').append(opciones([...S, ...B], pide[0], 'Institución', 'b'), opciones([['', 'Comparar con…'], ...S, ...B], pide[1] || '', 'Comparar con', 'b2'), ...f.extra.map(([k, n, L]) => opciones(L, '', n, k)));
  Q = {v, t, serie: f.serie, nombre: new Map([...S, ...B])}; $('c-bajar').disabled = $('c-copiar').disabled = false; dibuja();
}
const num = (x, d) => x == null ? '—' : new Intl.NumberFormat('es-CL', {maximumFractionDigits: d, minimumFractionDigits: d}).format(x).replace('-', '−');
function dibuja() {
  if (!Q) return;
  const B = [sel.b, sel.b2].filter((b, i, a) => b && a.indexOf(b) === i), S = B.map((b, i) => ({b, n: Q.nombre.get(b), c: COLOR[i], p: Q.serie(b)})), M = S.map((s) => new Map(s.p)), P = [...new Set(S.flatMap((s) => s.p.map((x) => x[0])))].sort();
  Q.S = S; Q.P = P; Q.M = M; $('c-aviso').textContent = '';
  $('c-ley').replaceChildren(...S.map((s) => { const i = el('i'); i.style.background = s.c; return el('span', {}, i, s.n + (s.p.length ? '' : ': sin datos')); }));
  const caja = $('c-graf'); caja.replaceChildren(); $('c-cols').replaceChildren(); $('c-filas').replaceChildren(); $('c-bajar').disabled = $('c-copiar').disabled = !P.length;
  if (!P.length) { caja.textContent = 'No hay datos para esta selección.'; return; }
  const val = S.flatMap((s) => s.p.map((x) => x[1])), max = d3.max(val.map(Math.abs)), d = max >= 1000 || /Oficinas|Personas/.test(Q.v.unidad) ? 0 : max < 1 ? 3 : 2; Q.d = d;
  const corto = (z) => Math.abs(z) >= 1e6 ? num(z / 1e6, z % 1e6 ? 1 : 0) + ' bill.' : Math.abs(z) >= 1e4 && /pesos/.test(Q.v.unidad) ? num(z / 1e3, 0) + ' mil' : num(z, z % 1 ? (max < 1 ? 2 : 1) : 0);
  const W = caja.clientWidth, H = 250, m = {l: 62, r: 10, t: 12, b: 24}, fe = (f) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5) - 1, 1));
  const x = d3.scaleUtc(d3.extent(P, fe), [m.l, W - m.r]), y = d3.scaleLinear([Math.min(0, d3.min(val)), Math.max(0, d3.max(val)) || 1], [H - m.b, m.t]).nice(5);
  const svg = d3.select(caja).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', Q.v.nombre + ': ' + S.filter((s) => s.p.length).map((s) => `${s.n}, ${num(s.p.at(-1)[1], d)} en ${per(s.p.at(-1)[0])}`).join('; '));
  y.ticks(5).forEach((z) => { svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(z)).attr('y2', y(z)).style('stroke', z === 0 ? 'var(--cds-chart-axis)' : 'var(--cds-chart-grid)'); svg.append('text').attr('x', m.l - 8).attr('y', y(z)).attr('dy', '.32em').attr('text-anchor', 'end').text(corto(z)); });
  x.ticks(Math.max(2, Math.floor(W / 110))).filter((f) => f.getUTCMonth() === 0).forEach((f) => svg.append('text').attr('x', x(f)).attr('y', H - 6).attr('text-anchor', 'middle').text(f.getUTCFullYear()));
  S.forEach((s) => { if (s.p.length === 1) svg.append('circle').attr('cx', x(fe(s.p[0][0]))).attr('cy', y(s.p[0][1])).attr('r', 4).style('fill', s.c); svg.append('path').attr('d', d3.line().x((p) => x(fe(p[0]))).y((p) => y(p[1])).defined((p) => p[1] != null)(s.p)).style('fill', 'none').style('stroke', s.c).style('stroke-width', 2.2).style('stroke-linejoin', 'round'); });
  const g = svg.append('line').attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-axis)').style('display', 'none'), tip = el('div', {className: 'mb-tip'}); tip.style.display = 'none'; caja.append(tip);
  svg.append('rect').attr('x', m.l).attr('width', Math.max(0, W - m.l - m.r)).attr('height', H).style('fill', 'transparent').on('pointermove pointerdown', (ev) => {
    const f = P[d3.bisector(fe).center(P, x.invert(d3.pointer(ev, svg.node())[0]))], X = x(fe(f)); g.style('display', null).attr('x1', X).attr('x2', X);
    tip.replaceChildren(el('b', {textContent: per(f)}), ...S.map((s, i) => el('div', {textContent: `${s.n}: ${num(M[i].get(f), d)}`}))); tip.style.display = ''; tip.style.top = '8px'; tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, X + (X > W / 2 ? -tip.offsetWidth - 12 : 12))) + 'px';
  }).on('pointerleave', () => { g.style('display', 'none'); tip.style.display = 'none'; });
  $('c-cols').append(el('tr', {}, el('th', {scope: 'col', textContent: 'Período'}), ...S.map((s) => el('th', {scope: 'col', textContent: s.n}))));
  $('c-filas').append(...[...P].reverse().map((f) => el('tr', {}, el('td', {textContent: per(f)}), ...M.map((o) => el('td', {textContent: num(o.get(f), d)})))));
}
const sele = () => [...$('c-filtros').querySelectorAll('select')].slice(2).filter((s) => s.value).map((s) => s.selectedOptions[0].textContent);
const texto = (sep) => { const c = (x) => sep === ',' && /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; return [['periodo', ...Q.S.map((s) => c([s.n, ...sele()].join(' - ')))], ...Q.P.map((f) => [f, ...Q.M.map((o) => o.get(f) ?? '')])].map((r) => r.join(sep)).join('\n'); };
$('c-copiar').onclick = async () => { try { await navigator.clipboard.writeText(texto('\t')); $('c-aviso').textContent = 'Copiado. Pégalo en Excel o en una hoja de cálculo.'; } catch { $('c-aviso').textContent = 'El navegador no dejó copiar.'; } };
$('c-bajar').onclick = () => {
  const n = llano([Q.v.nombre, ...Q.S.map((s) => s.n), ...sele()].join(' ')).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') + '.csv', u = URL.createObjectURL(new Blob(['\ufeff' + texto(',')], {type: 'text/csv;charset=utf-8'}));
  el('a', {href: u, download: n}).click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
};
if (window.self !== window.top) $('c-bajar').hidden = true;   /* dentro de otra página el navegador bloquea la descarga: queda Copiar */
$('c-cerrar').onclick = () => $('consulta').close();
$('consulta').onclick = (e) => { if (e.target === $('consulta')) $('consulta').close(); };
let ancho = innerWidth, espera; addEventListener('resize', () => { if (innerWidth === ancho) return; ancho = innerWidth; clearTimeout(espera); espera = setTimeout(() => $('consulta').open && dibuja(), 150); });

/* ---------- Inicio ---------- */
fetch('datos/catalogo.json', {cache: 'no-cache'}).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((j) => {
  cat = j; tablas = Object.fromEntries(j.tablas.map((t) => [t.id, t]));
  j.tablas.forEach((t) => { t._n = llano(t.nombre); t._t = llano([t.que, t.tema, t.fuente, t.claves, t.nivel.join(' '), ...j.variables.filter((v) => v.tabla === t.id).map((v) => v.nombre)].join(' ')); });
  j.variables.forEach((v) => { const t = tablas[v.tabla]; v._n = llano(v.nombre); v._t = llano([v.que, v.col, t.nombre, t.tema, t.claves, t.nivel.join(' ')].join(' ')); });
  $('tema').append(...[...new Set(j.tablas.map((t) => t.tema))].map((x) => new Option(x, x)));
  $('nivel').append(...['Sistema', 'Banco', 'Región', 'Comuna', 'Sector'].map((x) => new Option(x === 'Sistema' ? 'Total del sistema' : 'Por ' + x.toLowerCase(), x)));
  $('estado').append(...Object.entries(ESTADO).map(([k, n]) => new Option(n, k)));
  pinta();
}).catch((e) => { console.error(e); $('nota').textContent = 'No se pudo cargar el catálogo. Recarga la página.'; });
})();
