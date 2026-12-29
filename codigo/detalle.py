"""Arma sectores.json, comunas.json, clima.json y sucursales.json, los datos de esas cuatro páginas.
Entradas (bancos/data/processed/clima):
  credito_sector_region_banco.csv.gz, mora_comuna_banco.csv.gz y sucursales_comuna_banco.csv.gz, del sitio de la CMF
  incendios_comuna.csv (CONAF), clima_comuna.csv (ARClim), siet_comuna.csv (INE, SIET-Chile) y area_comuna.csv (superficie aproximada, km2)
Montos en millones de pesos nominales. Cada serie va como [clave, posición del primer período, valores].
Los nombres de los bancos y la UF salen de panel_bancos.json, que debe estar en la carpeta de salida.
Uso: python detalle.py [carpeta clima] [carpeta de salida]"""
import json, sys
from pathlib import Path
import pandas as pd
E = Path(sys.argv[1] if len(sys.argv) > 1 else Path.home()/"Library/CloudStorage/Dropbox/bancos/data/processed/clima").expanduser()
S = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).resolve().parent.parent/"datos"
BANCO = {"Banco BTG Pactual Chile":"059","Banco Bice":"028","Banco Bilbao Vizcaya Argentaria. Chile":"504","Banco Consorcio":"055","Banco Do Brasil S.A.":"017","Banco Falabella":"051","Banco Internacional":"009","Banco Itaú Chile":"039","Banco Itaú Chile (*)":"039","Banco Itaú-Corpbanca":"039","Banco Itaú – Corpbanca":"039","Banco Paris":"057","Banco Penta":"056","Banco Ripley":"053","Banco Santander-Chile":"037","Banco Security":"049","Banco de Chile":"001","Banco de Crédito e Inversiones":"016","Banco de Credito e Inversiones":"016","Banco de la Nacion Argentina":"043","Banco del Estado de Chile":"012","Bank of China, Agencia en Chile":"061","Bank of China":"061","China Construction Bank, Agencia en Chile":"060","China Construction Bank":"060","Corpbanca":"027","Deutsche Bank":"052","Dnb Bank Asa":"058","HSBC Bank (Chile)":"031","Hsbc Bank (Chile)":"031","JP Morgan Chase Bank, N.A.":"041","Jp Morgan Chase Bank. N. A.":"041","Rabobank Chile":"054","Scotiabank Chile":"014","Tanner Banco Digital":"062","Tenpo Bank Chile":"063","The Bank Of Tokyo-Mitsubishi Ufj. Ltd":"045",
         "Abn Amro Bank (Chile)":"otros","Del Desarrollo":"otros"}   # no están en el monitor: solo suman al sistema
SECTOR = {"Agricultura y ganadería excepto fruticultura":"Agricultura y ganadería","Fruticultura":"Fruticultura","Silvicultura y extracción de madera":"Silvicultura","Pesca":"Pesca","Explotación de minas y canteras":"Minería","Producción de petróleo crudo y gas natural":"Petróleo y gas","Industria de productos alimenticios, bebidas y tabacos":"Industria de alimentos y bebidas","Industria textil y del cuero":"Industria textil y del cuero","Industria de la madera y muebles":"Industria de la madera","Industria del papel, imprentas y editoriales":"Industria del papel","Industria de productos químicos derivados del petróleo, carbón, caucho y plástico":"Industria química","Fabricación de productos minerales metálicos y no metálicos, maquinarias y equipos":"Industria metálica y maquinaria","Otras industrias manufactureras":"Otras industrias","Electricidad, gas y agua":"Electricidad, gas y agua","Construcción de viviendas":"Construcción de viviendas","Otras obras y construcciones":"Otras construcciones","Comercio al por mayor":"Comercio al por mayor","Comercio al por menor, restaurantes y hoteles":"Comercio minorista y hoteles","Transporte y almacenamiento":"Transporte","Comunicaciones":"Comunicaciones","Establecimientos financieros y de seguros":"Finanzas y seguros","Bienes inmuebles y servicios prestados a empresas":"Inmobiliario y serv. a empresas","Servicios comunales, sociales y personales":"Servicios sociales y personales","Crédito de consumo":"Consumo","Crédito hipotecario para la vivienda":"Vivienda"}
REGION = ["Arica y Parinacota","Tarapacá","Antofagasta","Atacama","Coquimbo","Valparaíso","Metropolitana","O'Higgins","Maule","Ñuble","Biobío","La Araucanía","Los Ríos","Los Lagos","Aysén","Magallanes"]
OFICIAL = {"Valparaiso":"Valparaíso","la Araucanía":"La Araucanía"}

def codigo(t, col, mapa):
    t = t.assign(**{col: t[col].str.replace("\xa0", " ").str.strip()})   # algunos nombres traen espacios especiales
    falta = set(t[col]) - set(mapa)
    if falta: sys.exit(f"Sin código en {col}: {sorted(falta)}")
    return t[col].map(mapa)
def region(t):
    n = t.region.str.replace(r"^Región (Metropolitana)$", r"\1", regex=True).str.replace(r"^Región ([Dd]e |del )?", "", regex=True).replace(OFICIAL)
    return codigo(t.assign(region=n), "region", {r: i for i, r in enumerate(REGION)})
def corta(v):
    """Quita los ceros de los extremos y devuelve (inicio, valores)."""
    con = [i for i, x in enumerate(v) if x]
    return (con[0], v[con[0]:con[-1] + 1]) if con else None
num = lambda x: int(x) if float(x).is_integer() else round(float(x), 1)
def escribe(nombre, d):
    f = S/nombre; f.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"✓ {nombre}: {f.stat().st_size/1e6:.1f} MB, hasta {d['periodos'][-1]}")
panel = json.loads((S/"panel_bancos.json").read_text(encoding="utf-8"))["rows"]
NOMBRE, UF = {x["banco"]: x["nombre"] for x in panel}, {x["fecha"]: x["uf"] for x in panel if x["banco"] == "999"}
def filas_panel(t, col, mes):
    """Los bancos del último período, con el mismo formato que usa la página principal."""
    v = t[t.periodo == t.periodo.max()].groupby("b")[col].sum()
    v = {**{b: x for b, x in v.items() if b in NOMBRE}, "999": v.sum()}
    return [{"fecha": mes, "banco": b, "nombre": NOMBRE[b], "coloc": round(x), "uf": UF[mes]} for b, x in v.items()]
aamm = lambda p: f"{p // 100}-{p % 100:02}"

a = pd.read_csv(E/"credito_sector_region_banco.csv.gz")
sec = list(SECTOR.values())
a["b"], a["r"], a["s"] = codigo(a, "banco", BANCO), region(a), codigo(a, "sector", {k: sec.index(v) for k, v in SECTOR.items()})
w = a.pivot_table(index=["b","r","s"], columns="periodo", values="monto_mm", aggfunc="sum", fill_value=0).sort_index(axis=1)
filas = [[b, int(r), int(s), *corta([num(x) for x in v])] for (b, r, s), v in zip(w.index, w.values) if v.any()]
escribe("sectores.json", {"periodos": [aamm(p) for p in w.columns], "regiones": REGION, "sectores": sec, "rows": filas_panel(a, "monto_mm", aamm(w.columns[-1])), "series": filas})

m = pd.read_csv(E/"mora_comuna_banco.csv.gz")
m["b"], m["r"] = codigo(m, "banco", BANCO), region(m)
m["deuda"] = m.al_dia + m.mora_menos_90 + m.mora_90_o_mas
com = m.sort_values("periodo").drop_duplicates("cod_comuna", keep="last").sort_values("cod_comuna")   # región de hoy: Ñuble incluye sus comunas desde antes
pos = {c: i for i, c in enumerate(com.cod_comuna)}; m["c"] = m.cod_comuna.map(pos)
g = {k: m.pivot_table(index=["b","c"], columns="periodo", values=k, aggfunc="sum", fill_value=0).sort_index(axis=1) for k in ("deuda","mora_90_o_mas")}
filas = []
for (b, c), d, x in zip(g["deuda"].index, g["deuda"].values, g["mora_90_o_mas"].loc[g["deuda"].index].values):
    q = corta([round(v) for v in d])
    if q: filas.append([b, int(c), q[0], q[1], [num(round(v, 1)) for v in x[q[0]:q[0] + len(q[1])]]])
# Contexto de cada comuna, del INE (SIET-Chile, 2024): pobreza por ingresos, dependencia del Fondo Común Municipal, conexiones fijas de internet y hacinamiento
siet = pd.read_csv(E/"siet_comuna.csv").set_index("cod_comuna")
CONTEXTO = ["SOC_15", "ECO_13", "SOC_25", "SOC_27"]
dato = lambda c, k: None if pd.isna(siet[k][c]) else round(float(siet[k][c]), 1)
escribe("comunas.json", {"contexto": [[dato(c, k) for k in CONTEXTO] for c in com.cod_comuna], "periodos": [aamm(p) for p in g["deuda"].columns], "regiones": REGION, "comunas": [[n, int(r)] for n, r in zip(com.comuna, com.r)], "rows": filas_panel(m, "deuda", aamm(g["deuda"].columns[-1])), "series": filas})

# ---------- Riesgo climático ----------
# Una comuna cuenta como expuesta a incendios si en alguna de las últimas 10 temporadas se quemó al menos 5% de su superficie,
# y a sequía si está en el quinto de comunas del país donde más suben los períodos de sequía hacia 2035-2065 (ARClim, SSP5-8.5).
TEMPORADAS, QUEMADO, GRUPO = 10, 5, {
    "agro": ["Agricultura y ganadería","Fruticultura","Silvicultura","Pesca"],
    "tran": ["Electricidad, gas y agua","Minería","Petróleo y gas","Industria química","Industria metálica y maquinaria","Industria del papel","Transporte"]}
inc, cli = pd.read_csv(E/"incendios_comuna.csv"), pd.read_csv(E/"clima_comuna.csv").set_index("cod_comuna")
area = pd.read_csv(E/"area_comuna.csv").set_index("cod_comuna").km2
inc = inc[inc.temporada.isin(sorted(inc.temporada.unique())[-TEMPORADAS:])]
inc = inc.assign(p=(inc.ha_total/inc.cod_comuna.map(area)).clip(upper=100)).sort_values("p").drop_duplicates("cod_comuna", keep="last").set_index("cod_comuna")   # hectáreas/km2 = % de la superficie
sube = cli.drought_periods_cambio_ssp585; corte = sube.quantile(.8)
FUEGO, SECO = set(inc[inc.p >= QUEMADO].index), set(sube[sube >= corte].index)
# Del INE (SIET-Chile): comunas con 10% o más de sus viviendas en zona volcánica, o de sus viviendas urbanas en zona de inundación por tsunami.
# La zona de amenaza de incendio (AMB_14b) va solo como dato de cada comuna: medir la deuda con ella dependería de Las Condes, donde está registrada un cuarto de la deuda del país.
VIV = {"volcan": "AMB_13b", "tsunami": "AMB_15b"}
CONJ = {"fuego": FUEGO, "seco": SECO, **{k: set(siet[siet[VIV[k]] >= 10].index) for k in VIV}}
meses = sorted(m.periodo.unique()); ult = m[m.periodo == meses[-1]]
def por_banco(t, col, per):
    w = t.pivot_table(index="b", columns="periodo", values=col, aggfunc="sum", fill_value=0).reindex(columns=per, fill_value=0)
    w.loc["999"] = w.sum(); return {b: [round(x) for x in v] for b, v in zip(w.index, w.values)}
tot, parte = por_banco(m, "deuda", meses), [por_banco(m[m.cod_comuna.isin(x)], "deuda", meses) for x in CONJ.values()]
vivos = [b for b in tot if b == "999" or b in NOMBRE]
cero = [0]*len(meses)
exp = [c for c in com.cod_comuna if c in set().union(*CONJ.values())]; nom = com.set_index("cod_comuna")
u = ult[ult.cod_comuna.isin(exp)].groupby(["b","cod_comuna"])[["deuda","mora_90_o_mas"]].sum()
a["g"] = a["s"].map({sec.index(x): g for g, l in GRUPO.items() for x in l}); neg = a[~a["s"].isin([sec.index("Consumo"), sec.index("Vivienda")])]
tri = sorted(a.periodo.unique()); com_s = por_banco(neg, "monto_mm", tri); gs = {g: por_banco(neg[neg.g == g], "monto_mm", tri) for g in GRUPO}
z = neg[neg.periodo == tri[-1]]; z = pd.concat([z, z.assign(b="999")])
reg = z.groupby(["b","r"]).monto_mm.sum().to_frame("com")
for g in GRUPO: reg[g] = z[z.g == g].groupby(["b","r"]).monto_mm.sum()
reg = reg.fillna(0)
psec = z[z.g.notna()].groupby(["b","s"]).monto_mm.sum()
escribe("clima.json", {"periodos": [aamm(p) for p in meses], "trimestres": [aamm(p) for p in tri], "regiones": REGION, "temporada": inc.temporada.max(), "corte": round(corte, 1),
    "expuestas": {k: len(x) for k, x in CONJ.items()}, "grupos": GRUPO, "rows": filas_panel(m, "deuda", aamm(meses[-1])),
    "sector": [[b, sec[s], round(x)] for (b, s), x in psec.items() if b == "999" or b in NOMBRE],
    "comunas": [[nom.comuna[c], int(nom.r[c]), [int(c in x) for x in CONJ.values()], [round(float(inc.p.get(c, 0)), 1), round(float(sube[c]), 1), *(dato(c, k) for k in VIV.values())], inc.temporada.get(c), dato(c, "AMB_14b")] for c in exp],
    "deuda": {b: [tot[b], *(x.get(b, cero) for x in parte)] for b in vivos},
    "credito": {b: [com_s[b], *(gs[g].get(b, [0]*len(tri)) for g in GRUPO)] for b in com_s if b == "999" or b in NOMBRE},
    "actual": [[b, exp.index(c), round(d), num(round(x, 1))] for (b, c), d, x in zip(u.index, u.deuda, u.mora_90_o_mas) if b in NOMBRE and d >= .5],
    "region": [[b, int(r), *(round(x) for x in v)] for (b, r), v in zip(reg.index, reg.values) if b == "999" or b in NOMBRE]})

# ---------- Sucursales y personas por comuna ----------
q = pd.read_csv(E/"sucursales_comuna_banco.csv.gz"); q["b"], q["r"] = codigo(q, "banco", BANCO), region(q); q["comuna"] = q.comuna.str.replace(r"\s*\(.*\)", "", regex=True)
lug = q.sort_values("periodo").drop_duplicates("comuna", keep="last").sort_values(["r","comuna"]); pc = {c: i for i, c in enumerate(lug.comuna)}; q["c"] = q.comuna.map(pc)
per = sorted(q.periodo.unique()); w = {k: q.pivot_table(index=["b","c"], columns="periodo", values=k, aggfunc="sum", fill_value=0).reindex(columns=per) for k in ("sucursales","personas")}
# Todas las comunas del país con su contexto (INE) y su lugar en la lista de arriba, o -1 si nunca han tenido sucursal desde 2013
llano = lambda x: x.str.normalize("NFD").str.encode("ascii", "ignore").str.decode("ascii").str.lower().str.replace("'", "").replace({"paiguano": "paihuano", "marchihue": "marchigue", "llay-llay": "llaillay", "til til": "tiltil", "la calera": "calera", "aisen": "aysen", "coihaique": "coyhaique"})
donde = dict(zip(llano(lug.comuna.str.strip()), range(len(lug)))); clave = llano(siet.comuna)
if set(donde) - set(clave): sys.exit(f"Comunas sin código: {set(donde) - set(clave)}")
REG = {15: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 13: 6, 6: 7, 7: 8, 16: 9, 8: 10, 9: 11, 14: 12, 10: 13, 11: 14, 12: 15}   # código de la región -> su lugar de norte a sur
titulo = lambda x: " ".join(p.lower() if i and p in ("DE", "LA", "DEL", "LOS", "LAS") else "O'Higgins" if p == "O'HIGGINS" else p.capitalize() for i, p in enumerate(x.split()))
nombre = lambda c: lug.comuna.iloc[donde[clave[c]]] if clave[c] in donde else titulo(siet.comuna[c])
contexto = [[nombre(c), REG[c // 1000], donde.get(clave[c], -1), *(dato(c, k) for k in [*CONTEXTO, "SOC_23"])] for c in siet.index]
f = q[q.periodo == per[-1]]; mes = aamm(per[-1])
escribe("sucursales.json", {"periodos": [aamm(p) for p in per], "regiones": REGION, "comunas": [[n, int(r)] for n, r in zip(lug.comuna, lug.r)], "nombres": {b: NOMBRE[b] for b in sorted(set(q.b)) if b in NOMBRE},
    "contexto": contexto,
    "rows": filas_panel(q.assign(sucursales=q.sucursales.astype(float)), "sucursales", mes), "series": [[b, int(c), [int(x) for x in v], [int(x) for x in y]] for (b, c), v, y in zip(w["sucursales"].index, w["sucursales"].values, w["personas"].values)]})
