"""Arma sectores.json y comunas.json, los datos de sectores.html y comunas.html.
Entradas (bancos/data/processed/clima): credito_sector_region_banco.csv.gz y mora_comuna_banco.csv.gz, bajados del sitio de la CMF.
Montos en millones de pesos nominales. Cada serie va como [clave, posición del primer período, valores].
Los nombres de los bancos y la UF salen de panel_bancos.json, que debe estar en la carpeta de salida.
Uso: python detalle.py [carpeta clima] [carpeta de salida]"""
import json, sys
from pathlib import Path
import pandas as pd
E = Path(sys.argv[1] if len(sys.argv) > 1 else Path.home()/"Library/CloudStorage/Dropbox/bancos/data/processed/clima").expanduser()
S = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).resolve().parent.parent/"datos"
BANCO = {"Banco BTG Pactual Chile":"059","Banco Bice":"028","Banco Bilbao Vizcaya Argentaria. Chile":"504","Banco Consorcio":"055","Banco Do Brasil S.A.":"017","Banco Falabella":"051","Banco Internacional":"009","Banco Itaú Chile":"039","Banco Itaú Chile (*)":"039","Banco Paris":"057","Banco Penta":"056","Banco Ripley":"053","Banco Santander-Chile":"037","Banco Security":"049","Banco de Chile":"001","Banco de Crédito e Inversiones":"016","Banco de Credito e Inversiones":"016","Banco de la Nacion Argentina":"043","Banco del Estado de Chile":"012","Bank of China, Agencia en Chile":"061","Bank of China":"061","China Construction Bank, Agencia en Chile":"060","China Construction Bank":"060","Corpbanca":"027","Deutsche Bank":"052","Dnb Bank Asa":"058","HSBC Bank (Chile)":"031","Hsbc Bank (Chile)":"031","JP Morgan Chase Bank, N.A.":"041","Jp Morgan Chase Bank. N. A.":"041","Rabobank Chile":"054","Scotiabank Chile":"014","Tanner Banco Digital":"062","Tenpo Bank Chile":"063","The Bank Of Tokyo-Mitsubishi Ufj. Ltd":"045",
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
    n = t.region.str.replace(r"^Región (Metropolitana)$", r"\1", regex=True).str.replace(r"^Región (de |del )?", "", regex=True).replace(OFICIAL)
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
escribe("comunas.json", {"periodos": [aamm(p) for p in g["deuda"].columns], "regiones": REGION, "comunas": [[n, int(r)] for n, r in zip(com.comuna, com.r)], "rows": filas_panel(m, "deuda", aamm(g["deuda"].columns[-1])), "series": filas})
