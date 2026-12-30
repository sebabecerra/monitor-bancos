/* Base mínima del monitor: guarda el filtro, carga los datos y vuelve a dibujar cada parte marcada con data-draw. */
window.dash = (() => {
  const q = new URLSearchParams(location.search), anios = parseInt(q.get('desde') ?? '5', 10);
  const P = {banco: /^\d{3}(,\d{3}){0,3}$/.test(q.get('banco') || '') ? q.get('banco') : '999', anios: [0, 3, 5, 2008].includes(anios) ? anios : 5, real: q.get('real') === '1'};
  const datos = {panel: {status: 'loading'}}, calculos = {}, memoria = {}, dibujos = {}, avisos = [];
  const data = (id) => {
    const c = calculos[id]; if (!c) return datos[id] ?? {status: 'loading'};
    const mal = c.inputs.map(data).find((d) => d.status !== 'ok'); if (mal) return {status: mal.status};
    return memoria[id] ??= {status: 'ok', data: c.fn(...c.inputs.map((i) => data(i).data))};
  };
  const dibuja = (k) => document.querySelectorAll(`[data-draw="${k}"]`).forEach((el) => dibujos[k](el));
  const todo = () => { for (const k in memoria) delete memoria[k]; avisos.forEach((f) => f()); Object.keys(dibujos).forEach(dibuja); };
  const guarda = (o) => { Object.assign(P, o); try { history.replaceState(null, '', `?banco=${P.banco}&desde=${P.anios}${P.real ? '&real=1' : ''}`); } catch { /* la página está incrustada en otra */ } menu(); };
  /* El menú lleva a las otras páginas con el mismo banco y período. */
  const menu = () => document.querySelectorAll('.mb-menu a').forEach((a) => { a.href = a.getAttribute('href').split('?')[0] + `?banco=${P.banco}&desde=${P.anios}${P.real ? '&real=1' : ''}`; });
  let ancho = innerWidth, espera;
  addEventListener('resize', () => { if (innerWidth === ancho) return; ancho = innerWidth; clearTimeout(espera); espera = setTimeout(todo, 120); });
  return {
    colors: ['#4d8ae6', '#d76e38', '#4ba58a', '#c89132', '#d1588a', '#4ea93c'], data, params: () => P,
    calc: (id, o) => { calculos[id] = o; }, onData: (f) => avisos.push(f), draw: (k, f) => f ? dibujos[k] = f : dibuja(k),
    guarda, setParams: (o) => { guarda(o); todo(); },
    iniciar: async (url, id) => {   /* id: guarda además el archivo completo con ese nombre */
      menu(); todo();
      try { const r = await fetch(url, {cache: 'no-cache'}); if (!r.ok) throw new Error(r.status); const j = await r.json(); datos.panel = {status: 'ok', data: j.rows}; if (id) datos[id] = {status: 'ok', data: j}; const hay = new Set(datos.panel.data.map((f) => f.banco)), l = [...new Set(P.banco.split(','))].filter((x) => hay.has(x)); P.banco = (l.length > 1 ? l.filter((x) => x !== '999') : l).join(',') || '999'; menu(); }
      catch (e) { console.error(e); datos.panel = {status: 'error'}; if (id) datos[id] = {status: 'error'}; }
      (document.fonts?.ready || Promise.resolve()).then(todo);
    }
  };
})();

/* "Página principal" lleva a la versión de la página principal desde la que se llegó: inglés (/) o español (/es/). */
try {
  const r = new URL(document.referrer);
  if (r.origin === location.origin && ['/', '/index.html'].includes(r.pathname)) document.getElementById('volver').href = '/#projects';
} catch { /* se llegó directo: queda la versión en español */ }
