/* Gráficos, indicadores y tabla. Cada gráfico se define en G, su versión para comparar en CMP, y se ubica en index.html con data-g. */
(() => {
const nf = (d) => new Intl.NumberFormat('es-CL', {minimumFractionDigits: d, maximumFractionDigits: d});
const N = (v, d = 1) => v == null ? '—' : nf(d).format(v).replace(/^-(?=[0,]+$)/, '').replace('-', '−');
const enUF = (v) => N(v, Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 1 ? 1 : 2);
const plata = (v) => v == null ? '—' : real ? 'UF ' + enUF(v) + ' millones' : Math.abs(v) >= 1e6 ? '$' + N(v / 1e6, Math.abs(v) >= 1e8 ? 0 : 1) + ' billones' : '$' + N(v / 1e3, Math.abs(v) >= 1e4 ? 0 : 1) + ' mil mill.';
const MES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const mesTxt = (f) => MES[+f.slice(5) - 1] + ' de ' + f.slice(0, 4);
const fecha = (f) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5) - 1, 1));
const PLATA = new Set(['coloc', 'activos', 'util12']);
const C = dash.colors;
document.querySelectorAll('.mb-leg i').forEach((i) => { i.style.background = i.className === 'cl' ? 'var(--color-fg)' : i.className === 'cm' ? 'var(--cds-chart-muted)' : C[+i.className.slice(1) % C.length]; });

dash.calc('foco', {inputs: ['panel'], title: 'Último mes de la institución elegida', description: 'La fila más reciente de la institución que muestra el filtro.',
  fn: (panel) => { const u = panel.reduce((a, r) => r.fecha > a ? r.fecha : a, ''); const b = String(dash.params().banco || '999').split(',')[0]; return panel.filter((r) => r.fecha === u && r.banco === b); }});
dash.calc('ultimo', {inputs: ['panel'], title: 'Todos los bancos, último mes', description: 'Las filas del mes más reciente, sin el total del sistema.',
  fn: (panel) => { const u = panel.reduce((a, r) => r.fecha > a ? r.fecha : a, ''); return panel.filter((r) => r.fecha === u && r.banco !== '999').sort((a, b) => b.coloc - a.coloc); }});

const lista = () => String(dash.params().banco || '999').split(',').slice(0, 4);
const elegido = () => lista()[0];
const compara = () => lista().length > 1;
const elige = (l) => dash.setParams({banco: l.length ? l.join(',') : '999'});
/* Un toque en la tabla, las barras o el mapa: con un banco lo cambia; al comparar, lo agrega o lo quita. */
const toca = (b) => { const l = lista(); if (!compara()) return elige(b === l[0] ? [] : [b]); if (l.includes(b)) elige(l.filter((x) => x !== b)); else if (l.length < 4) elige([...l, b]); };
const RAYA = [null, '9 4', '2 3', '10 3 2 3'], MUESTRA = [null, '6 3', '2 3', '8 3 2 3'];
let lugar = {};   /* cada banco conserva su color mientras siga en la comparación */
const ranura = (b) => { const l = lista(); for (const k in lugar) if (!l.includes(k)) delete lugar[k]; l.forEach((k) => { if (lugar[k] == null) lugar[k] = [0, 1, 2, 3].find((i) => !Object.values(lugar).includes(i)); }); return lugar[b]; };
const tono = (b) => b === '999' ? 'var(--cds-chart-muted)' : C[ranura(b)];
const raya = (b) => d3.create('svg').attr('class', 'mb-ray').attr('width', 22).attr('height', 4).attr('aria-hidden', 'true').call((s) => s.append('line').attr('x2', 22).attr('y1', 2).attr('y2', 2).style('stroke', tono(b)).style('stroke-width', 3).style('stroke-dasharray', b === '999' ? null : MUESTRA[ranura(b)])).node();
let cartera = 'tot';
/* Nominal o real. En real, los montos se dividen por la UF del mes (millones de UF) y el crecimiento descuenta la UF; los porcentajes no cambian. */
let real = !!dash.params().real;
const RV = new WeakMap(), MONTOS = ['coloc', 'activos', 'com', 'viv', 'con', 'vista', 'plazo', 'bonos', 'patr'];
const vis = (r) => {
  if (!real || !r) return r;
  let o = RV.get(r);
  if (!o) {
    o = {...r}; MONTOS.forEach((k) => { o[k] = r[k] == null || !r.uf ? null : r[k] / r.uf; });
    ['coloc', 'activos', 'com', 'viv', 'con', 'util12'].forEach((k) => { o['g_' + k] = r['r_' + k]; });
    for (const k in r) if (k.startsWith('R_')) o[k.slice(2)] = r[k];
    RV.set(r, o);
  }
  return o;
};
const palabra = (n, v) => real ? v : n;
const fila = () => { const f = dash.data('foco'); return f.status === 'ok' && f.data ? vis(f.data[0]) : null; };
dash.draw('nombre', (el) => { const r = fila(); el.textContent = r ? r.nombre : '—'; });
dash.draw('mes', (el) => { const r = fila(); el.textContent = r ? mesTxt(r.fecha) : '—'; });
dash.draw('val', (el) => { const r = fila(), k = el.dataset.k; el.textContent = !r || r[k] == null ? '—' : PLATA.has(k) ? (real && el.closest('.mb-kpi') ? enUF(r[k]) + ' MM UF' : plata(r[k])) : N(r[k], k === 'mora' ? 2 : 1) + '%'; });
const BUENO = {g_coloc: 0, g_activos: 0, g_util12: 1, d_roe: 1, d_mora: -1, d_efic: -1};
dash.draw('dif', (el) => {
  const r = fila(), k = el.dataset.k, v = r ? r[k] : null;
  el.textContent = v == null ? '—' : (v > 0 ? '+' : '') + N(v, k === 'd_mora' ? 2 : 1) + (k[0] === 'd' ? ' pp' : '%');
  const s = v == null ? 0 : Math.sign(v) * BUENO[k];
  el.style.color = s > 0 ? 'var(--color-ok)' : s < 0 ? 'var(--color-bad)' : '';
});

dash.draw('banco', (sel) => {
  const u = dash.data('ultimo');
  sel.replaceChildren(new Option('Sistema bancario', '999'), ...(u.status === 'ok' && u.data ? u.data : []).map((r) => new Option(r.nombre, r.banco)));
  sel.value = elegido();
  sel.onchange = () => dash.setParams({banco: sel.value});
});
const ultimos = () => { const u = dash.data('ultimo'); return u.status === 'ok' && u.data ? u.data.map(vis) : []; };
const nombreDe = (b) => b === '999' ? 'Sistema bancario' : (ultimos().find((r) => r.banco === b) || {}).nombre || b;
const finales = () => { const p = dash.data('panel'); if (p.status !== 'ok') return {}; const u = p.data.reduce((a, r) => r.fecha > a ? r.fecha : a, ''); return Object.fromEntries(p.data.filter((r) => r.fecha === u).map((r) => [r.banco, vis(r)])); };
dash.draw('agregar', (sel) => {
  const l = lista(), lleno = l.length >= 4;
  sel.replaceChildren(new Option(lleno ? 'Máximo 4 bancos' : compara() ? '+ Agregar banco' : l[0] === '999' ? '+ Comparar bancos' : '+ Comparar con otro', ''), ...ultimos().filter((r) => !l.includes(r.banco)).map((r) => new Option(r.nombre, r.banco)));
  sel.value = ''; sel.disabled = lleno;
  sel.onchange = () => { if (sel.value) elige([...l.filter((b) => b !== '999'), sel.value]); };
});
dash.draw('chips', (el) => {
  if (!compara()) { el.replaceChildren(); return; }
  const l = lista(), sis = document.createElement('span'); sis.className = 'mb-chip'; sis.append(raya('999'), 'Sistema');
  el.replaceChildren(...l.map((b) => { const c = document.createElement('button'); c.type = 'button'; c.className = 'mb-chip'; c.setAttribute('aria-label', 'Quitar ' + nombreDe(b)); c.append(raya(b), nombreDe(b)); c.onclick = () => elige(l.filter((x) => x !== b)); return c; }), sis);
});
dash.draw('cresumen', (el) => {
  const f = fila(); if (!f || !compara()) { el.textContent = ''; return; }
  const n = lista().map(nombreDe); el.replaceChildren(...[`Comparación de ${n.slice(0, -1).join(', ')} y ${n.at(-1)} con el sistema bancario.`, `Las cifras son de ${mesTxt(f.fecha)}.`].map((x) => { const l = document.createElement('span'); l.textContent = x; return l; }));
});
dash.draw('cifras', (el) => {
  if (!compara()) { el.replaceChildren(); return; }
  const F = finales(), cols = [real ? ['coloc', 1] : ['coloc', 1, 1e6], ['cuota', 1], ['g_coloc', 1], real ? ['util12', 1] : ['util12', 0, 1e3], ['roe', 1], ['mora', 2], ['efic', 1], ['iac_u', 1], ['holg_u', 1]];
  el.replaceChildren(...[...lista(), '999'].map((b) => { const tr = document.createElement('tr'), a = document.createElement('td'), x = F[b] || {}, i = raya(b); i.style.marginRight = '10px'; a.append(i, nombreDe(b)); tr.append(a);
    cols.forEach(([k, d, v = 1]) => { const td = document.createElement('td'); td.textContent = N(x[k] == null ? null : x[k] / v, d); tr.append(td); }); return tr; }));
});
document.querySelectorAll('.mb-seg button').forEach((b) => b.addEventListener('click', () => dash.setParams({anios: +b.dataset.anios})));
dash.onData(() => {
  const a = dash.params().anios ?? 5;
  document.querySelectorAll('.mb-seg button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.anios === a)));
  document.querySelectorAll('#nota-bice').forEach((p) => { p.hidden = !lista().includes('028'); });
  document.querySelector('.mb').classList.toggle('comp', compara());
});

function serie(banco, todo) {
  const p = dash.data('panel');
  if (p.status !== 'ok') return null;
  const r = p.data.filter((d) => d.banco === banco).map(vis).sort((a, b) => a.fecha < b.fecha ? -1 : 1);
  const a = dash.params().anios ?? 5;
  if (!a || todo) return r;
  return a > 1900 ? r.filter((d) => d.fecha >= a + '-01') : r.slice(-(a * 12 + 1));
}
function vacio(el, txt) { const p = document.createElement('p'); p.className = 'mb-sub'; p.textContent = txt; el.replaceChildren(p); }
function listo(el, id) {
  const s = dash.data(id).status;
  if (s === 'ok') { el.classList.remove('dash-skeleton'); return true; }
  if (s === 'loading') { el.replaceChildren(); return false; }
  el.classList.remove('dash-skeleton'); vacio(el, 'No se pudieron cargar los datos.'); return false;
}
function tip(el) { return d3.select(el).append('div').attr('class', 'mb-tip').style('display', 'none'); }
function ubica(t, el, x, y) {
  t.style('display', 'block'); const n = t.node(), w = n.offsetWidth;
  t.style('left', Math.max(0, x + 14 + w > el.clientWidth ? x - w - 14 : x + 14) + 'px').style('top', Math.max(0, y) + 'px');
}
function lineasTip(t, titulo, items) {
  t.selectAll('*').remove(); t.append('b').text(titulo);
  items.forEach((i) => { const d = t.append('div'); if (i.c) d.append('span').style('display', 'inline-block').style('width', '8px').style('height', '8px').style('border-radius', '2px').style('margin-right', '6px').style('background', i.c); d.append('span').text(i.n + ': ' + i.v); });
}
function ejes(svg, x, y, W, H, m, fmt, nx) {
  const gy = svg.append('g'); y.ticks(5).forEach((v) => {
    gy.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(v)).attr('y2', y(v)).style('stroke', v === 0 ? 'var(--cds-chart-axis)' : 'var(--cds-chart-grid)');
    gy.append('text').attr('x', m.l - 8).attr('y', y(v)).attr('dy', '.32em').attr('text-anchor', 'end').text(fmt(v));
  });
  if (!nx) return;
  const [a, b] = x.domain(), meses = (b - a) / 2.63e9, paso = Math.max(1, Math.ceil(meses / 12 / Math.max(2, Math.floor((W - m.l) / 62))));
  let t;
  if (meses <= 30) t = d3.utcMonth.every(W < 420 ? 6 : 3).range(a, new Date(+b + 1)).map((d) => [d, MES[d.getUTCMonth()].slice(0, 3) + ' ' + String(d.getUTCFullYear()).slice(2)]);
  else t = d3.utcYear.every(paso).range(d3.utcYear.ceil(a), new Date(+b + 1)).map((d) => [d, d.getUTCFullYear()]);
  t.forEach(([d, s]) => { if (x(d) < W - 14) svg.append('text').attr('x', x(d)).attr('y', H - 4).attr('text-anchor', 'middle').text(s); });
}
const COM = [['com', 'Comercial'], ['viv', 'Vivienda'], ['con', 'Consumo']];
const G = {
  cartera: {apila: true, s: COM, div: 1e6, dR: 0, u: ''}, crec: {s: COM.map(([k, n]) => ['g_' + k, n]), u: '%', recorte: 60},
  mora: {s: COM.map(([k, n]) => ['mora_' + k, n]), u: '%', d: 2, corta: '2016-01', cero: true}, roe: {par: 'roe', u: '%', prom: 'roe_prom'},
  comex: {barras: true, s: [['inc_comex', 'Comercio exterior'], ['inc_resto', 'Resto comercial'], ['g_com', 'Crecimiento total']], u: ' pp', recorte: 60},
  utilidad: {barras: true, d: 2, u: '%', s: [['ut_int', 'Intereses y reajustes'], ['ut_com', 'Comisiones'], ['ut_otro', 'Financiero y otros'], ['ut_gas', 'Gastos operacionales'], ['ut_prov', 'Provisiones'], ['ut_imp', 'Impuestos'], ['roa', 'ROA']], corta: '2008-12'},
  cambio: {barras: true, d: 0, dR: 1, u: '', corta: '2009-12', col: [0, 3, 5, 4, 1, 2], s: [['ca_ing', 'Ingresos'], ['ca_gas', 'Gastos operacionales'], ['ca_det', 'Deterioros'], ['ca_cli', 'Provisiones por clientes'], ['ca_adi', 'Provisiones adicionales'], ['ca_otro', 'Impuestos y otros'], ['ca_util', 'Cambio de la utilidad']]},
  adicionales: {d: 2, u: '%', corta: '2011-01', cero: true, negra: 3, s: [...COM, ['tot', 'Total']].map(([k, n]) => ['adi_' + k, n])},
  tarjetas: {barras: true, u: ' pp', recorte: 60, corta: '2009-01', s: [['inc_cuo', 'Créditos en cuotas'], ['inc_tar', 'Tarjetas de crédito'], ['inc_ocon', 'Líneas y otros'], ['g_con', 'Crecimiento total']]},
  cob: {s: COM.map(([k, n]) => ['cob_' + k, n]), u: '%', d: 0, corta: '2016-01', cero: true, recorte: 1000},
  larga: {s: [['mora', 'Mora 90+, con filiales'], ['vencida', 'Vencidos, hasta 2008'], ['mora_solo', 'Mora 90+, banco solo']], u: '%', d: 2, cero: true, gris: 2},
  prov: {s: COM.map(([k, n]) => ['prov_' + k, n]), u: '%', d: 2, cero: true}, gprov: {par: 'gprov', u: '%', d: 2},
  margen: {s: [['mi_ing', 'Ganados'], ['mi_gas', 'Pagados'], ['mi_net', 'Margen']], u: '%', d: 2, cero: true},
  fondeo: {s: [['vista', 'A la vista'], ['plazo', 'A plazo'], ['bonos', 'Bonos']], div: 1e6, dR: 0, u: '', cero: true}, apal: {par: 'apal', u: '%', cero: true},
  solv: {par: 'iac', u: '%', corta: '2002-06', techo: 40, marca: ['2020-12']},
  calidad: {s: [['iac', 'Patrimonio efectivo'], ['t1', 'Capital nivel 1'], ['cet1', 'Capital básico, CET1']], u: '%', corta: '2020-12', techo: 40, marca: []},
  concen: {fija: true, d: 1, u: '%', cero: true, negra: 0, col: [0, 0, 1, 2], s: [['c4_coloc', 'Total'], ['c4_com', 'Comercial'], ['c4_viv', 'Vivienda'], ['c4_con', 'Consumo']]},
  nbancos: {fija: true, d: 0, u: ' bancos', cero: true, marca: [], s: [['n', 'Bancos con colocaciones']]},
  holgura: {par: 'holg', u: ' pp', d: 2, corta: '2021-12', techo: 20, cero: true, marca: []},
  usocap: {apila: true, d: 2, u: '%', corta: '2021-12', techo: 40, marca: [], fin: 'holg', total: 'Capital básico, CET1', col: [1, 3, 5, 0], s: [['ho_min', 'Mínimos'], ['ho_car', 'Cargos sistémico y de supervisión'], ['ho_col', 'Colchones'], ['holg', 'Holgura']]}
};
/* Qué muestra cada tarjeta al comparar: una línea por banco (k), una por banco según la cartera elegida (car) o una tabla del último mes (tab). */
const porCartera = (p, tot) => ({tot, com: p + 'com', viv: p + 'viv', con: p + 'con'});
const NCAR = {tot: 'Total', com: 'Comercial', viv: 'Vivienda', con: 'Consumo'}, DEL = {tot: 'las colocaciones totales', com: 'la cartera comercial', viv: 'la cartera de vivienda', con: 'la cartera de consumo'};
const deActivos = (k) => (r) => r.activos ? r[k] / r.activos * 100 : null;
/* Último dato publicado de una columna que sale más tarde que el resto. */
const ultimoDe = (k) => (r) => { const z = (serie(r.banco, true) || []).slice(-4).filter((x) => x[k] != null).at(-1); return z ? z[k] : null; };
const CMP = {
  cartera: {k: 'cuota', t: 'Participación de mercado en el tiempo', s: '% de las colocaciones del sistema', u: '%', sis: false},
  crec: {car: porCartera('g_', 'g_coloc'), t: 'Crecimiento', s: () => `Variación ${real ? 'real' : 'nominal'} en 12 meses de ${DEL[cartera]}, %. Se corta en ±60%`, u: '%', recorte: 60},
  mora: {car: porCartera('mora_', 'mora'), t: 'Mora de 90 días o más', s: () => `% de ${DEL[cartera]}, banco con filiales. Desde 2016`, u: '%', d: 2, corta: '2016-01', cero: true},
  prov: {car: porCartera('prov_', 'prov'), t: 'Provisiones', s: () => `Pérdida que el banco espera, % de ${DEL[cartera]}`, u: '%', d: 2, cero: true},
  adicionales: {car: porCartera('adi_', 'adi_tot'), t: 'Provisiones adicionales', s: () => `Colchón voluntario, % de ${DEL[cartera]}. Desde 2011`, u: '%', d: 2, corta: '2011-01', cero: true},
  cob: {car: porCartera('cob_', 'cobertura'), t: 'Provisiones sobre mora', s: () => `Provisiones, % de la mora de ${DEL[cartera]}. Desde 2016. Se corta en 1.000%`, u: '%', d: 0, corta: '2016-01', cero: true, recorte: 1000},
  gprov: {k: 'gprov', t: 'Gasto por riesgo de crédito', s: 'Gasto neto de 12 meses, % de las colocaciones promedio', u: '%', d: 2},
  larga: {k: 'mora_solo', t: 'Créditos impagos, serie larga', s: 'Mora de 90 días o más del banco sin filiales, % de las colocaciones. Desde 2009', u: '%', d: 2, corta: '2009-01', cero: true},
  roe: {k: 'roe', t: 'Rentabilidad sobre patrimonio', s: 'ROE de 12 meses, %', u: '%'},
  margen: {k: 'mi_net', t: 'Margen de intereses', s: 'Intereses y reajustes ganados menos pagados, 12 meses, % de los activos promedio', u: '%', d: 2, cero: true},
  apal: {k: 'apal', t: 'Patrimonio sobre activos', s: 'Razón contable, %. No es el indicador de Basilea', u: '%', cero: true},
  solv: {k: 'iac', t: 'Solvencia', s: 'Índice de adecuación de capital: patrimonio efectivo, % de los activos ponderados por riesgo. Desde junio de 2002. Se corta en 40%', u: '%', corta: '2002-06', techo: 40, marca: ['2020-12']},
  calidad: {k: 'cet1', t: 'Capital básico, CET1', s: 'El capital de mejor calidad, % de los activos ponderados por riesgo. Desde diciembre de 2020. Se corta en 40%', u: '%', corta: '2020-12', techo: 40, marca: []},
  holgura: {k: 'holg', t: 'Holgura de capital', s: 'Capital básico que sobra después de cumplir todas las exigencias, puntos porcentuales de los activos ponderados por riesgo. Desde diciembre de 2021. Se corta en 20', u: ' pp', d: 2, corta: '2021-12', techo: 20, cero: true, marca: []},
  usocap: {t: 'En qué se ocupa el capital básico', s: 'Último dato publicado, % de los activos ponderados por riesgo', tab: [['Mínimos', ultimoDe('ho_min'), 2], ['Cargos sistémico y de supervisión', ultimoDe('ho_car'), 2], ['Colchones', ultimoDe('ho_col'), 2], ['Holgura', ultimoDe('holg'), 2]]},
  comex: {t: 'Qué empuja el crédito comercial', s: () => `Último mes. Aporte al crecimiento ${real ? 'real' : 'nominal'} en 12 meses, puntos porcentuales`, tab: [['Comercio exterior', 'inc_comex', 1], ['Resto comercial', 'inc_resto', 1], ['Crecimiento total', 'g_com', 1]]},
  tarjetas: {t: 'Qué empuja el crédito de consumo', s: () => `Último mes. Aporte al crecimiento ${real ? 'real' : 'nominal'} en 12 meses, puntos porcentuales`, tab: [['Créditos en cuotas', 'inc_cuo', 1], ['Tarjetas de crédito', 'inc_tar', 1], ['Líneas y otros', 'inc_ocon', 1], ['Crecimiento total', 'g_con', 1]]},
  utilidad: {t: 'Qué explica la utilidad', s: 'Último mes. Resultado de 12 meses, % de los activos promedio', tab: [['Intereses y reajustes', 'ut_int', 2], ['Comisiones', 'ut_com', 2], ['Financiero y otros', 'ut_otro', 2], ['Gastos operacionales', 'ut_gas', 2], ['Provisiones', 'ut_prov', 2], ['Impuestos', 'ut_imp', 2], ['ROA', 'roa', 2]]},
  cambio: {t: 'Por qué cambió la utilidad', s: () => `Último mes. Cambio frente a un año antes, ${palabra('miles de millones de pesos nominales', 'millones de UF')}`, tab: [['Ingresos', 'ca_ing', 0], ['Gastos operacionales', 'ca_gas', 0], ['Deterioros', 'ca_det', 0], ['Provisiones por clientes', 'ca_cli', 0], ['Provisiones adicionales', 'ca_adi', 0], ['Impuestos y otros', 'ca_otro', 0], ['Cambio de la utilidad', 'ca_util', 0]]},
  fondeo: {t: 'De dónde viene el financiamiento', s: 'Último mes. % de los activos', tab: [['Depósitos a la vista', deActivos('vista'), 1], ['Depósitos a plazo', deActivos('plazo'), 1], ['Bonos y otros títulos', deActivos('bonos'), 1], ['Patrimonio', deActivos('patr'), 1]]}
};
const claveDe = (c) => c.car ? c.car[cartera] : c.k;
dash.draw('txt', (el) => { el.textContent = palabra(el.dataset.n, el.dataset.r); });
dash.draw('aviso', (el) => { el.hidden = !real; el.textContent = palabra('', 'Real: cada monto dividido por la UF de su mes, en millones de UF (MM UF). El crecimiento descuenta la inflación. ROE, mora, provisiones, márgenes y solvencia son porcentajes: no cambian.'); });
dash.draw('real', (el) => {
  el.replaceChildren(...[['Nominal', false], ['Real, en UF', true]].map(([n, v]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', String(v === real));
    b.onclick = () => { if (v === real) return; real = v; dash.guarda?.({real: v}); new Set([...document.querySelectorAll('[data-draw]')].map((e) => e.dataset.draw)).forEach((k) => dash.draw(k)); [...document.querySelectorAll('#filtros [data-draw=real] button')].find((x) => x.getAttribute('aria-pressed') === 'true')?.focus(); }; return b; }));
});
dash.draw('ctit', (el) => { el.textContent = CMP[el.dataset.g].t; });
dash.draw('csub', (el) => { const s = CMP[el.dataset.g].s; el.textContent = typeof s === 'function' ? s() : s; });
dash.draw('car', (el) => {
  el.replaceChildren(...Object.entries(NCAR).map(([k, n]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', String(k === cartera)); b.onclick = () => { cartera = k; ['car', 'csub', 'cleg', 'g'].forEach((d) => dash.draw(d)); }; return b; }));
});
dash.draw('cleg', (el) => {
  const c = CMP[el.dataset.g]; if (!compara() || c.tab) { el.replaceChildren(); return; }
  const k = claveDe(c), F = c.corta || '';
  el.replaceChildren(...[...lista(), ...(c.sis === false ? [] : ['999'])].map((b) => { const s = document.createElement('span'), hay = (serie(b) || []).some((r) => r.fecha >= F && r[k]); s.append(raya(b), nombreDe(b) + (hay ? '' : ' (sin datos)')); return s; }));
});
function tablaCmp(el, c) {
  const F = finales(), bs = [...lista(), '999'], t = document.createElement('table'), th = document.createElement('thead'), tb = document.createElement('tbody'), h = document.createElement('tr'); t.className = 'mb-cmp';
  h.append(document.createElement('th'), ...bs.map((b) => { const x = document.createElement('th'), i = raya(b); x.scope = 'col'; x.append(i, document.createElement('br'), b === '999' ? 'Sistema' : nombreDe(b)); return x; })); th.append(h);
  c.tab.forEach(([n, k, d], j) => { const tr = document.createElement('tr'), a = document.createElement('td'); if (j === c.tab.length - 1 && typeof k === 'string') tr.className = 't'; a.textContent = n; tr.append(a);
    bs.forEach((b) => { const td = document.createElement('td'), r = F[b]; td.textContent = N(!r ? null : typeof k === 'function' ? k(r) : r[k], real && c === CMP.cambio ? 1 : d); tr.append(td); }); tb.append(tr); });
  const w = document.createElement('div'); w.className = 'mb-wrap'; t.append(th, tb); w.append(t); el.replaceChildren(w);
}
dash.draw('leg', (el) => {
  const r = fila(); if (!r) { el.replaceChildren(); return; }
  const it = elegido() === '999' ? [[r.nombre, C[0]]] : [[r.nombre, C[0]], ['Sistema bancario', 'var(--cds-chart-muted)']];
  el.replaceChildren(...it.map(([n, c]) => { const s = document.createElement('span'), i = document.createElement('i'); i.style.background = c; s.append(i, n); return s; }));
});
/* Concentración: cuánto suman los cuatro bancos más grandes, mes a mes. No depende del banco elegido. */
let concDe, conc;
const desdeAnio = (l) => { const a = dash.params().anios ?? 5; if (!a) return l; if (a > 1900) return l.filter((r) => r.fecha >= a + '-01'); const u = l.at(-1).fecha, d = (+u.slice(0, 4) - a) + u.slice(4); return l.filter((r) => r.fecha >= d); };
const concentracion = () => {
  const p = dash.data('panel').data; if (concDe === p) return conc; concDe = p;
  const vida = d3.rollups(p.filter((r) => r.banco !== '999' && r.coloc > 0), (R) => d3.extent(R, (r) => r.fecha), (r) => r.banco).map((x) => x[1]);   /* un banco cuenta desde su primer hasta su último mes con créditos */
  return conc = d3.groups(p.filter((r) => r.banco !== '999'), (r) => r.fecha).map(([f, R]) => { const o = {fecha: f, n: vida.filter(([i, z]) => i <= f && f <= z).length}; for (const k of ['coloc', 'com', 'viv', 'con']) { const v = R.map((r) => Math.max(0, r[k] || 0)).sort((a, b) => b - a), t = d3.sum(v); o['c4_' + k] = t ? d3.sum(v.slice(0, 4)) / t * 100 : null; } return o; }).sort((a, b) => a.fecha < b.fecha ? -1 : 1);
};
dash.draw('g', (el) => {
  if (!listo(el, 'panel')) return;
  const cmp = compara() && !G[el.dataset.g].fija ? CMP[el.dataset.g] : null; if (cmp?.tab) { tablaCmp(el, cmp); return; }
  const g = cmp || G[el.dataset.g], b = elegido(), div = real ? 1 : g.div || 1, d = real && g.dR != null ? g.dR : g.d ?? 1;
  let base = g.fija ? desdeAnio(concentracion()) : serie(cmp ? '999' : b, g.todo) || []; if (g.corta) base = base.filter((r) => r.fecha >= g.corta);
  if (g.fin) base = base.filter((r) => r[g.fin] != null);
  const mk = (rows, k, n, c, w) => ({n, c, w, p: rows.map((r) => ({f: r.fecha, x: fecha(r.fecha), v: r[k] == null ? null : r[k] / div}))});
  let S;
  if (cmp) {
    const k = claveDe(g); S = [...(g.sis === false ? [] : ['999']), ...lista()].map((x) => ({...mk((serie(x) || []).filter((r) => !g.corta || r.fecha >= g.corta), k, nombreDe(x), tono(x), x === '999' ? 1.8 : 2.3), raya: x === '999' ? null : RAYA[ranura(x)]})).filter((s) => s.p.some((q) => q.v));
  } else if (g.par) {
    S = [mk(base, g.par, base.length ? base[0].nombre : '', C[0], 2.4)];
    if (b !== '999' && base.length) S.unshift(mk((serie('999', true) || []).filter((r) => r.fecha >= base[0].fecha), g.par, 'Sistema bancario', 'var(--cds-chart-muted)', 1.8));
  } else S = g.s.map(([k, n], i) => mk(base, k, n, g.gris === i ? 'var(--cds-chart-muted)' : g.negra === i ? 'var(--color-fg)' : C[(g.col?.[i] ?? i) % C.length], 2.2));
  const vals = S.flatMap((s) => s.p.map((q) => q.v)).filter((v) => v != null);
  if (!vals.length || vals.every((v) => v === 0)) { vacio(el, cmp ? 'Estos bancos no tienen datos para esta cartera.' : 'Esta institución no tiene datos para este gráfico.'); return; }
  const W = el.clientWidth, H = 250, m = {l: 44, r: 10, t: 12, b: 24};
  el.replaceChildren();
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', (cmp ? cmp.t : el.closest('.mb-card')?.querySelector('h3')?.textContent) + ', ' + S.map((s) => { const q = s.p.filter((z) => z.v != null).at(-1); return s.n + ' ' + (q ? N(q.v, d) + g.u : 'sin dato'); }).join(', '));
  const x = d3.scaleUtc(d3.extent(base, (r) => fecha(r.fecha)), [m.l, W - m.r]);
  let lo = d3.min(vals), hi = d3.max(vals);
  if (g.apila) { lo = 0; hi = d3.max(base, (_, i) => d3.sum(S, (s) => s.p[i].v || 0)); }
  const nb = S.length - 1;
  if (g.barras) { S[nb].c = 'var(--color-fg)'; S[nb].w = 1.8; const e = base.map((_, i) => S.slice(0, nb).map((s) => s.p[i].v || 0)); lo = Math.min(lo, d3.min(e, (q) => d3.sum(q, (v) => Math.min(v, 0)))); hi = Math.max(hi, d3.max(e, (q) => d3.sum(q, (v) => Math.max(v, 0)))); lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
  const prom = g.prom && base.length ? base.at(-1)[g.prom] : null; if (prom != null) { lo = Math.min(lo, prom); hi = Math.max(hi, prom); }
  if (g.cero || lo > 0 && lo < hi * .35) lo = Math.min(0, lo);
  if (g.recorte) { hi = Math.min(hi, g.recorte); lo = Math.max(Math.min(0, lo), -g.recorte); }
  if (g.techo && lo < g.techo) hi = Math.min(hi, g.techo);
  const y = d3.scaleLinear([lo, hi], [H - m.b, m.t]).nice(5).clamp(true);
  const paso = y.ticks(5); ejes(svg, x, y, W, H, m, (v) => N(v, paso[1] - paso[0] < 1 ? (paso[1] - paso[0] < .1 ? 2 : 1) : 0), true);
  for (const q of g.marca || ['2008-01', '2022-01']) if (base[0].fecha < q) svg.append('line').attr('x1', x(fecha(q))).attr('x2', x(fecha(q))).attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-reference)').style('stroke-dasharray', '3 4');
  if (g.apila) {
    const ac = base.map(() => 0);
    S.forEach((s) => { const pts = s.p.map((q, i) => { const y0 = ac[i]; ac[i] += q.v || 0; return {x: q.x, y0, y1: ac[i]}; });
      svg.append('path').attr('d', d3.area().x((q) => x(q.x)).y0((q) => y(q.y0)).y1((q) => y(q.y1))(pts)).style('fill', s.c).style('stroke', 'var(--color-panel)').style('stroke-width', 1); });
  } else if (g.barras) {
    const bw = Math.max(1, (W - m.l - m.r) / base.length * .72);
    base.forEach((r, i) => { let up = 0, dn = 0; S.slice(0, nb).forEach((s) => { const q = s.p[i]; if (!q.v) return; const a = q.v > 0 ? up : dn, z = a + q.v; if (q.v > 0) up = z; else dn = z;
      svg.append('rect').attr('x', x(q.x) - bw / 2).attr('width', bw).attr('y', y(Math.max(a, z))).attr('height', Math.abs(y(a) - y(z))).style('fill', s.c); }); });
  }
  if (prom != null) svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(prom)).attr('y2', y(prom)).style('stroke', C[0]).style('stroke-dasharray', '6 4').style('opacity', .7);
  if (!g.apila) (g.barras ? S.slice(nb) : S).forEach((s) => svg.append('path').attr('d', d3.line().defined((q) => q.v != null).x((q) => x(q.x)).y((q) => y(q.v))(s.p)).style('fill', 'none').style('stroke', s.c).style('stroke-width', s.w).style('stroke-dasharray', s.raya || null).style('stroke-linejoin', 'round'));
  const guia = svg.append('line').attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-axis)').style('display', 'none'), t = tip(el);
  svg.append('rect').attr('x', m.l).attr('y', 0).attr('width', Math.max(0, W - m.l - m.r)).attr('height', H).style('fill', 'transparent')
    .on('pointermove pointerdown', (ev) => {
      const [px] = d3.pointer(ev, svg.node()), i = d3.bisector((r) => fecha(r.fecha)).center(base, x.invert(px)), f = base[i].fecha;
      guia.style('display', null).attr('x1', x(fecha(f))).attr('x2', x(fecha(f)));
      const it = S.map((s) => ({n: s.n, c: s.c, v: s.p.find((q) => q.f === f)?.v})).filter((z) => z.v != null).map((z) => ({...z, o: z.v, v: N(z.v, d) + g.u}));
      if (cmp) it.sort((p, q) => q.o - p.o);
      if (g.apila) it.push({n: g.total || 'Total', v: N(d3.sum(S, (s) => s.p[i].v || 0), d) + g.u});
      if (prom != null) it.push({n: 'Promedio propio desde 2010', v: N(prom) + '%'});
      lineasTip(t, mesTxt(f), it); ubica(t, el, x(fecha(f)), 8);
    }).on('pointerleave', () => { guia.style('display', 'none'); t.style('display', 'none'); });
});
dash.draw('spark', (el) => {
  const r = serie(elegido()); if (!r) { el.replaceChildren(); return; }
  const k = el.dataset.k, p = r.filter((q) => q[k] != null); el.replaceChildren(); if (p.length < 2) return;
  const W = el.clientWidth, H = 34, x = d3.scaleUtc(d3.extent(p, (q) => fecha(q.fecha)), [2, W - 5]), y = d3.scaleLinear(d3.extent(p, (q) => q[k]), [H - 4, 4]);
  const s = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('aria-hidden', 'true');
  s.append('path').attr('d', d3.line().x((q) => x(fecha(q.fecha))).y((q) => y(q[k]))(p)).style('fill', 'none').style('stroke', C[0]).style('stroke-width', 1.6);
  s.append('circle').attr('r', 2.6).attr('cx', x(fecha(p.at(-1).fecha))).attr('cy', y(p.at(-1)[k])).style('fill', C[0]);
});
dash.draw('cuota', (el) => {
  if (!listo(el, 'panel')) return;
  const u = ultimos(), top = u.filter((r) => r.cuota >= .3); el.replaceChildren(); if (!top.length) return;
  const W = el.clientWidth, h = 380 / top.length, b = elegido(), t = tip(el);
  const svg = d3.select(el).insert('svg', 'div').attr('width', W).attr('height', 380).attr('role', 'img').attr('aria-label', 'Participación de mercado: ' + top.map((r) => r.nombre + ' ' + N(r.cuota) + '%').join(', '));
  const g = svg.selectAll('g').data(top).join('g').attr('transform', (_, i) => `translate(0,${i * h})`).style('cursor', 'pointer');
  const lab = g.append('text').attr('y', h / 2).attr('dy', '.32em').text((r) => r.nombre); const L = d3.max(lab.nodes(), (n) => n.getComputedTextLength()) + 10;
  const x = d3.scaleLinear([0, d3.max(top, (r) => r.cuota)], [0, Math.max(20, W - L - 48)]);
  g.append('rect').attr('x', L).attr('y', h * .16).attr('height', h * .68).attr('width', (r) => Math.max(1, x(r.cuota))).attr('rx', 2).style('fill', (r) => compara() ? (lista().includes(r.banco) ? tono(r.banco) : 'var(--cds-chart-muted)') : b === '999' || r.banco === b ? C[0] : 'var(--cds-chart-muted)');
  g.append('text').attr('x', (r) => L + x(r.cuota) + 6).attr('y', h / 2).attr('dy', '.32em').text((r) => N(r.cuota) + '%');
  g.append('rect').attr('width', W).attr('height', h).style('fill', 'transparent').on('click', (_, r) => toca(r.banco))
    .on('pointermove', (ev, r) => { const [px, py] = d3.pointer(ev, el); lineasTip(t, r.nombre, [{n: 'Colocaciones', v: plata(r.coloc)}, {n: 'Crecimiento 12 m', v: N(r.g_coloc) + '%'}]); ubica(t, el, px, Math.min(py, 310)); }).on('pointerleave', () => t.style('display', 'none'));
});
dash.draw('mapa', (el) => {
  if (!listo(el, 'panel')) return;
  const D = ultimos().filter((r) => r.cuota >= 1 && r.mora != null && r.roe != null); el.replaceChildren(); if (!D.length) return;
  const W = el.clientWidth, H = 380, m = {l: 44, r: 16, t: 26, b: 42}, b = elegido();
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Mora y ROE por banco: ' + D.map((r) => `${r.nombre} mora ${N(r.mora, 2)}%, ROE ${N(r.roe)}%`).join('; '));
  const x = d3.scaleLinear([0, d3.max(D, (r) => r.mora) * 1.12], [m.l + 14, W - m.r - 14]), y = d3.scaleLinear([Math.min(0, d3.min(D, (r) => r.roe)), d3.max(D, (r) => r.roe) * 1.1], [H - m.b, m.t]).nice(5), rr = d3.scaleSqrt([0, d3.max(D, (r) => r.coloc)], [3, Math.min(26, W / 18)]);
  ejes(svg, x, y, W, H, m, (v) => N(v, 0), false);
  x.ticks(5).forEach((v) => svg.append('text').attr('x', x(v)).attr('y', H - 24).attr('text-anchor', 'middle').text(N(v, 0)));
  svg.append('text').attr('x', W - m.r).attr('y', H - 5).attr('text-anchor', 'end').text('Mora de 90 días o más, % →');
  svg.append('text').attr('x', 0).attr('y', 10).text('↑ ROE, %');
  const t = tip(el), puestos = [];
  D.forEach((r) => { const cx = x(r.mora), cy = y(r.roe), R = rr(r.coloc);
    svg.append('circle').attr('cx', cx).attr('cy', cy).attr('r', R).style('fill', compara() ? (lista().includes(r.banco) ? tono(r.banco) : 'var(--cds-chart-muted)') : b === '999' || r.banco === b ? C[0] : 'var(--cds-chart-muted)').style('fill-opacity', .55).style('stroke', 'var(--color-panel)').style('stroke-width', 1.5).style('cursor', 'pointer')
      .on('click', () => toca(r.banco))
      .on('pointermove', () => { lineasTip(t, r.nombre, [{n: 'ROE', v: N(r.roe) + '%'}, {n: 'Mora', v: N(r.mora, 2) + '%'}, {n: 'Colocaciones', v: plata(r.coloc)}]); ubica(t, el, cx + R, cy - 20); }).on('pointerleave', () => t.style('display', 'none'));
    puestos.push({x0: cx - R * .7, x1: cx + R * .7, y0: cy - R * .7, y1: cy + R * .7, circ: r.banco}); });
  D.forEach((r) => { const cx = x(r.mora), cy = y(r.roe), R = rr(r.coloc), tx = svg.append('text').text(r.nombre).style('pointer-events', 'none').style('fill', 'var(--color-fg)'), w = tx.node().getComputedTextLength();
    const op = [[cx + R + 4, cy + 4], [cx - R - 4 - w, cy + 4], [cx - w / 2, cy - R - 5], [cx - w / 2, cy + R + 13], [cx - R, cy - R - 5], [cx - R, cy + R + 13]];
    const ok = op.find(([a, c]) => a > m.l && a + w < W && c > 12 && c < H - m.b && !puestos.some((q) => q.circ !== r.banco && a < q.x1 && a + w > q.x0 && c - 11 < q.y1 && c + 3 > q.y0));
    if (!ok) { tx.remove(); return; }
    tx.attr('x', ok[0]).attr('y', ok[1]); puestos.push({x0: ok[0], x1: ok[0] + w, y0: ok[1] - 11, y1: ok[1] + 3}); });
});
let orden = {k: 'coloc', s: -1};
const DEC = {coloc: 0, util12: 0, mora: 2, prov: 2, cuota: 2};
dash.draw('tabla', (el) => {
  const u = dash.data('ultimo'); if (u.status !== 'ok' || !u.data) { el.replaceChildren(); return; }
  const {k, s} = orden, cols = ['nombre', 'coloc', 'cuota', 'g_coloc', 'util12', 'roe', 'efic', 'mora', 'prov', 'apal', 'iac_u', 'holg_u'];
  const rows = ultimos().sort((a, b) => a[k] == null ? 1 : b[k] == null ? -1 : k === 'nombre' ? s * a[k].localeCompare(b[k], 'es') : s * (a[k] - b[k]));
  el.replaceChildren(...rows.map((r) => { const tr = document.createElement('tr'); tr.dataset.key = r.nombre; tr.tabIndex = 0; if (lista().includes(r.banco)) tr.className = 'on';
    const ir = () => toca(r.banco); tr.onclick = ir; tr.onkeydown = (e) => { if (e.key === 'Enter') ir(); };
    cols.forEach((c) => { const td = document.createElement('td'); td.textContent = c === 'nombre' ? r[c] : N(r[c], real && c === 'coloc' ? 1 : real && c === 'util12' ? 2 : DEC[c] ?? 1); tr.append(td); }); return tr; }));
});
document.querySelectorAll('#tabla-bancos th').forEach((th) => th.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
  const k = th.dataset.field; orden = {k, s: orden.k === k ? -orden.s : k === 'nombre' ? 1 : -1};
  document.querySelectorAll('#tabla-bancos th').forEach((o) => { if (o === th) o.setAttribute('aria-sort', orden.s < 0 ? 'descending' : 'ascending'); else o.removeAttribute('aria-sort'); });
  dash.draw('tabla');
})));
/* Lo que usa detalle.js para dibujar con el mismo estilo. */
dash.util = {N, plata, mesTxt, fecha, C, RAYA, ranura, lista, elegido, compara, nombreDe, tono, raya, serie, vacio, listo, tip, ubica, lineasTip, ejes, ultimos, toca, esReal: () => real};
})();
if (document.getElementById('evolucion')) dash.iniciar('datos/panel_bancos.json');
