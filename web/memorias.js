/* Página Memorias: enlaces a las memorias de cada banco y comparación de las cifras que publica la CMF. */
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
    anos.length ? c.append(...anos.map((a) => enlace(b.enlaces[a], a, `Memoria ${a} de ${b.nombre}, PDF`))) : c.append(el('span', 'No encontrada', 'nada'));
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
fetch('datos/memorias.json', {cache: 'no-cache'}).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
  tablaEnlaces(d); tablaCifras(d);
  $('m-sub').textContent = `${d.bancos.reduce((n, b) => n + Object.keys(b.enlaces).length, 0)} memorias, desde 1999. Cada año abre el PDF en el sitio del propio banco. Algunos pesan más de 20 MB.`;
  $('c-sub').textContent = `${d.bancos.filter((b) => b.cifras[d.ano_cifras]).length} bancos, con lo que cada uno declaró de ${d.ano_cifras}.`;
  $('cual').replaceChildren(...CIFRAS.map(([id, n]) => new Option(n, id)));
  $('cual').onchange = () => barras(d, $('cual').value); barras(d, CIFRAS[0][0]);
}).catch((e) => { console.error(e); $('m-filas').textContent = 'No se pudieron cargar las memorias. Recarga la página.'; });
