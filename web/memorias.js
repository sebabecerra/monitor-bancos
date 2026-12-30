/* Página Memorias: comparación de cifras, buscador de todos los datos y enlaces a las memorias de cada banco. */
const $ = (id) => document.getElementById(id);
try { const r = new URL(document.referrer); if (r.origin === location.origin && ['/', '/index.html'].includes(r.pathname)) $('volver').href = '/#projects'; } catch { /* se llegó directo */ }
/* El menú conserva el banco y el período que se traían de otra página. */
if (location.search) document.querySelectorAll('.mb-menu a').forEach((a) => { a.href = a.getAttribute('href') + location.search; });

const num = (x, d = 0) => x.toLocaleString('es-CL', {minimumFractionDigits: d, maximumFractionDigits: d});
const pct = (x) => num(x, x % 1 ? 1 : 0) + '%';
const CIFRAS = [
  ['mujeres_gerencia', 'Mujeres en gerencias', 'De cada 100 personas en alta gerencia y gerencia, cuántas son mujeres.', pct],
  ['mujeres_directorio', 'Mujeres en el directorio', 'De cada 100 directores titulares, cuántas son mujeres.', pct],
  ['mujeres', 'Mujeres en el banco', 'De cada 100 personas que trabajan en el banco, cuántas son mujeres.', pct],
  ['dotacion', 'Personas que trabajan en el banco', 'Número de personas a fines de año.', (x) => num(x)],
  ['capacitados', 'Personal capacitado', 'Personas que recibieron capacitación en el año, en % del total.', pct],
  ['sanciones_clientes', 'Sanciones por temas de clientes', 'Número de sanciones en el año por incumplir derechos de los clientes, según informa el banco.', (x) => num(x)],
  ['multas_clientes', 'Multas por temas de clientes', 'Monto de esas sanciones, en millones de pesos.', (x) => x ? '$' + num(x / 1e6, x < 1e7 ? 1 : 0) + ' millones' : '0']
];
const el = (t, texto, clase) => { const e = document.createElement(t); if (texto != null) e.textContent = texto; if (clase) e.className = clase; return e; };
const enlace = (url, texto, que) => { const a = el('a', texto); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', que); return a; };
const fila = (celdas, th) => { const tr = el('tr'); celdas.forEach((c) => { const d = el(th ? 'th' : 'td'); if (th) d.scope = 'col'; c instanceof Node ? d.append(c) : d.textContent = c; tr.append(d); }); return tr; };

function tablaEnlaces({bancos}) {
  $('m-filas').replaceChildren(...bancos.map((b) => {
    const anos = Object.keys(b.enlaces).sort().reverse(), c = el('div', null, 'mm-anos'), t = el('div', b.nombre, 'mm-nombre');
    const pdf = (a) => enlace(b.enlaces[a], a, `Memoria ${a} de ${b.nombre}, PDF`), viejos = anos.slice(5);
    anos.length ? c.append(...anos.slice(0, 5).map(pdf)) : c.append(el('span', 'No encontrada', 'nada'));
    if (viejos.length) {
      const m = el('button', `Ver ${viejos.length} ${viejos.length > 1 ? 'años anteriores' : 'año anterior'}`, 'mm-mas'); m.type = 'button'; m.setAttribute('aria-label', `${m.textContent} de ${b.nombre}`);
      m.onclick = () => { const l = viejos.map(pdf); m.replaceWith(...l); l[0].focus(); }; c.append(m);
    }
    if (b.ficha?.anos.length) { const p = el('p', 'También en la CMF: ', 'mm-cmf'), n = b.ficha.anos; p.append(enlace(b.ficha.enlace, n.length > 1 ? `${n.length} memorias, ${n.at(-1)} a ${n[0]}` : `memoria ${n[0]}`, `Memorias de ${b.nombre} en la CMF`)); c.append(p); }
    if (b.pagina) { const p = el('div', null, 'mm-sitio'); p.append(enlace(b.pagina, 'Sitio del banco', `Página de memorias de ${b.nombre}`)); t.append(p); }
    if (b.cmf) { const p = el('p', 'Su controladora en la CMF: ', 'mm-cmf'); p.append(enlace(b.cmf.enlace, b.cmf.empresa, `Memorias de ${b.cmf.empresa} en la CMF`), `, desde ${b.cmf.desde}`); c.append(p); }
    const f = el('div', null, 'mm-banco'); f.append(t, c); return f;
  }));
}
function barras(datos, id) {
  const [, nombre, que, f] = CIFRAS.find((c) => c[0] === id), v = (b) => b.cifras[datos.ano_cifras][id];
  const con = datos.bancos.filter((b) => b.cifras[datos.ano_cifras]).sort((a, b) => (v(b) ?? -1) - (v(a) ?? -1)), max = Math.max(...con.map(v)) || 1;
  $('c-tit').textContent = `${nombre}, ${datos.ano_cifras}`; $('c-que').textContent = que;
  $('c-barras').replaceChildren(...con.map((b) => {
    const x = v(b), r = el('div', null, 'mm-fila' + (x == null ? ' sin' : '')), p = el('div', null, 'mm-pista');
    if (x) { const i = el('span', null, 'mm-barra'); i.style.width = `calc((100% - 110px) * ${x / max})`; p.append(i); }
    p.append(el('span', x == null ? 'No informa' : f(x))); r.append(el('span', b.nombre), p); return r;
  }));
}
function tablaCifras({bancos, ano_cifras: a}) {
  $('t-cab').replaceChildren(fila(['Banco', ...CIFRAS.map((c) => c[1])], true));
  $('t-filas').replaceChildren(...bancos.filter((b) => b.cifras[a]).map((b) => fila([b.nombre, ...CIFRAS.map(([id, , , f]) => b.cifras[a][id] == null ? el('span', 'No informa', 'nada') : f(b.cifras[a][id]))])));
}

/* Buscador: una tarjeta por pregunta, con las respuestas de cada banco. */
const llano = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const texto = (v, u) => v == null ? 'No informa' : typeof v === 'number' ? num(v, v % 1 ? Math.min(4, String(v).split('.')[1]?.length || 0) : 0) + (u ? (u === '%' ? '%' : ' ' + u) : '') : v;
let DAT, VER = [], TOPE = 12;
function filtrar() {
  const b = $('d-banco').value, t = $('d-tema').value, a = +$('d-ano').value, q = llano($('d-q').value).split(/\s+/).filter(Boolean), g = new Map();
  for (const f of DAT.filas) {
    if (f[1] !== a || (b !== '' && f[0] !== +b) || (t !== '' && DAT.preguntas[f[2]][0] !== +t)) continue;
    if (q.length && !q.every((x) => f.t.includes(x))) continue;
    g.has(f[2]) ? g.get(f[2]).push(f) : g.set(f[2], [f]);
  }
  VER = [...g]; TOPE = 12; pintar();
}
function celda(f, m) {
  const d = document.createDocumentFragment(), s = texto(m[1], m[2] ? '' : f[4]);
  if (typeof m[1] === 'string' && s.length > 220) { const x = el('details', null, 'mm-largo'); x.append(el('summary', s.slice(0, 160).replace(/\s+\S*$/, '') + '…'), el('p', s)); d.append(x); } else d.append(el('span', s, m[1] == null ? 'nada' : null));
  if (m[2]) d.append(el('span', 'parece estar en pesos, no en millones', 'mm-aviso'));
  return d;
}
const titulo = (p) => [el('p', DAT.temas[DAT.preguntas[p][0]], 'mm-tema'), el('h3', DAT.preguntas[p][1])];
/* Un banco puede contestar lo mismo en dos partes del formulario: en pantalla se muestra una vez. */
const respuestas = (pares) => { const d = document.createDocumentFragment(), ya = new Set(); pares.forEach(([f, m]) => { const k = texto(m[1], f[4]); if (ya.has(k)) return; ya.add(k); const v = el('div'); v.append(celda(f, m)); d.append(v); }); return d; };
function armar(cabeza, encabezado, lineas) {
  const c = el('div', null, 'mb-card mm-preg'), t = el('table', null, 'mm-tabla'), h = el('thead'), b = el('tbody'), w = el('div', null, 'mb-wrap');
  h.append(fila(encabezado, true)); b.append(...lineas.slice(0, 20).map((l) => fila(l()))); t.append(h, b); w.tabIndex = 0; w.append(t); c.append(...cabeza, w);
  if (lineas.length > 20) { const m = el('button', `Ver las ${num(lineas.length)} filas`, 'mm-boton'); m.type = 'button'; m.onclick = () => { b.append(...lineas.slice(20).map((l) => fila(l()))); m.remove(); }; c.append(m); }
  return c;
}
function tarjeta([p, filas]) {
  const uno = $('d-banco').value !== '', pares = filas.flatMap((f) => f[5].map((m) => [f, m]));
  const med = [...new Set(pares.map(([, m]) => m[0]))], det = [...new Set(filas.map((f) => f[3]))].sort((x, y) => DAT.detalles[x].localeCompare(DAT.detalles[y], 'es', {numeric: true}));
  const bancos = [...new Set(filas.map((f) => f[0]))].sort((x, y) => x - y), nd = (d) => DAT.detalles[d] || 'Total', sinDet = det.length === 1 && !DAT.detalles[det[0]];
  if (uno) return armar(titulo(p), [...(sinDet ? [] : ['Detalle']), ...med.map((m) => m || 'Respuesta')], det.map((d) => () => [...(sinDet ? [] : [nd(d)]), ...med.map((m) => respuestas(pares.filter(([f, x]) => f[3] === d && x[0] === m)))]));
  /* Una sola medida y pocos detalles: un banco por fila y un detalle por columna. */
  if (med.length === 1 && det.length <= 8) return armar(titulo(p), ['Banco', ...(sinDet ? ['Respuesta'] : det.map(nd))], bancos.map((b) => () => [DAT.bancos[b][1], ...det.map((d) => respuestas(pares.filter(([f]) => f[0] === b && f[3] === d)))]));
  return armar(titulo(p), ['Banco', 'Detalle', ...med.map((m) => m || 'Respuesta')], det.flatMap((d) => bancos.filter((b) => filas.some((f) => f[0] === b && f[3] === d)).map((b) => () => [DAT.bancos[b][1], nd(d), ...med.map((m) => respuestas(pares.filter(([f, x]) => f[0] === b && f[3] === d && x[0] === m)))])));
}
/* Con un banco elegido, las preguntas de una sola respuesta van juntas en una tabla por tema. */
const simple = ([, fs]) => fs.every((f) => !DAT.detalles[f[3]] && f[5].every((m) => !m[0]));
function tarjetas() {
  if ($('d-banco').value === '') return VER.map((v) => () => tarjeta(v));
  const temas = [...new Set(VER.map(([p]) => DAT.preguntas[p][0]))];
  return temas.flatMap((t) => { const v = VER.filter(([p]) => DAT.preguntas[p][0] === t), s = v.filter(simple);
    return [...(s.length ? [() => armar([el('h3', DAT.temas[t])], ['Pregunta', 'Respuesta'], s.map(([p, fs]) => () => [DAT.preguntas[p][1], respuestas(fs.flatMap((f) => f[5].map((m) => [f, m])))]))] : []), ...v.filter((x) => !simple(x)).map((x) => () => tarjeta(x))]; });
}
function pintar() {
  const TJ = tarjetas(), n = VER.reduce((s, [, f]) => s + f.length, 0);
  $('d-n').textContent = VER.length ? `${num(n)} ${n === 1 ? 'respuesta' : 'respuestas'} en ${num(VER.length)} ${VER.length === 1 ? 'pregunta' : 'preguntas'}` : '';
  $('d-lista').replaceChildren(...(VER.length ? TJ.slice(0, TOPE).map((f) => f()) : [el('p', 'No hay datos con esos filtros. Prueba con otra palabra, otro año u otro banco.', 'mb-sub')]));
  $('d-mas').hidden = TJ.length <= TOPE; $('d-bajar').disabled = !VER.length;
}
function bajar() {
  const c = (x) => { x = x == null ? '' : String(x); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
  const l = [['ano', 'codigo', 'banco', 'tema', 'pregunta', 'detalle', 'medida', 'valor', 'unidad', 'aviso'], ...VER.flatMap(([p, fs]) => fs.flatMap((f) => f[5].map((m) => [f[1], ...DAT.bancos[f[0]], DAT.temas[DAT.preguntas[p][0]], DAT.preguntas[p][1], DAT.detalles[f[3]], m[0], m[1], f[4], m[2] ? 'parece estar en pesos y no en millones' : ''])))];
  const u = URL.createObjectURL(new Blob(['\ufeff' + l.map((r) => r.map(c).join(',')).join('\n')], {type: 'text/csv;charset=utf-8'})), a = el('a'); a.href = u; a.download = 'memorias_bancos.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
fetch('datos/memorias_datos.json', {cache: 'no-cache'}).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
  DAT = d; const anos = [...new Set(d.filas.map((f) => f[1]))].sort().reverse(), n = d.filas.reduce((s, f) => s + f[5].length, 0);
  d.filas.forEach((f) => { f.t = llano([d.bancos[f[0]][1], d.temas[d.preguntas[f[2]][0]], d.preguntas[f[2]][1], d.detalles[f[3]], ...f[5].map((m) => typeof m[1] === 'string' ? m[1] : m[0])].join(' ')); });
  $('d-banco').append(...d.bancos.map((b, i) => new Option(b[1], i))); $('d-tema').append(...d.temas.map((t, i) => new Option(t, i)));
  $('d-ano').replaceChildren(...anos.map((a) => new Option(`${a} (${new Set(d.filas.filter((f) => f[1] === a).map((f) => f[0])).size} bancos)`, a)));
  $('d-sub').textContent = `${num(n)} datos de ${d.bancos.length} bancos, en ${d.temas.length} temas. Es todo lo que la CMF publica de las memorias de los bancos.`;
  const [b] = [d.bancos.findIndex((x) => x[0] === new URLSearchParams(location.search).get('banco'))]; if (b >= 0) $('d-banco').value = b; else $('d-tema').value = 0;
  ['d-banco', 'd-tema', 'd-ano'].forEach((i) => { $(i).onchange = filtrar; }); let e; $('d-q').oninput = () => { clearTimeout(e); e = setTimeout(filtrar, 200); };
  $('d-mas').onclick = () => { TOPE += 12; pintar(); }; $('d-bajar').onclick = bajar; filtrar();
}).catch((e) => { console.error(e); $('d-sub').textContent = 'No se pudieron cargar los datos. Recarga la página.'; });

fetch('datos/memorias.json', {cache: 'no-cache'}).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
  tablaEnlaces(d); tablaCifras(d);
  $('m-sub').textContent = `${d.bancos.reduce((n, b) => n + Object.keys(b.enlaces).length, 0)} memorias, desde 1999. Se ven los últimos cinco años de cada banco. Cada año abre el PDF en el sitio del banco. Algunos pesan más de 20 MB.`;
  $('c-sub').textContent = `${d.bancos.filter((b) => b.cifras[d.ano_cifras]).length} bancos, con lo que cada uno declaró de ${d.ano_cifras}.`;
  $('cual').replaceChildren(...CIFRAS.map(([id, n]) => new Option(n, id)));
  $('cual').onchange = () => barras(d, $('cual').value); barras(d, CIFRAS[0][0]);
}).catch((e) => { console.error(e); $('m-filas').textContent = 'No se pudieron cargar las memorias. Recarga la página.'; });
