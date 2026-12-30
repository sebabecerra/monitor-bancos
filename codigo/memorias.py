"""Arma los datos de la página Memorias: memorias.json (enlaces y cifras para comparar), memorias_datos.json (todas las respuestas) y memorias_datos.csv (lo mismo, para descargar).
Usa memorias_enlaces.csv (a mano: una fila por banco y año), memorias_cmf_bancos.csv (qué años tiene la CMF de cada banco), memorias_cmf.csv (empresas controladoras con ficha en la CMF), memorias_preguntas.csv (las preguntas del formulario SASB en español) y dos tablas que deja la celda Memorias del notebook en data/processed/cmf_extra: memorias_cifras.csv y memorias_datos.csv.
Uso: python memorias.py [carpeta de salida] [carpeta de las dos tablas]. Sin argumentos usa datos/ y los archivos del repositorio."""
import csv, json, re, sys
from pathlib import Path
AQUI = Path(__file__).resolve().parent
S = Path(sys.argv[1]) if len(sys.argv) > 1 else AQUI.parent/"datos"
C = Path(sys.argv[2]) if len(sys.argv) > 2 else AQUI
leer = lambda p: list(csv.DictReader(open(p, encoding="utf-8")))
guardar = lambda n, d: (S/n).write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
ficha = lambda rut, tipo: f"https://www.cmfchile.cl/institucional/mercados/entidad.php?mercado=V&rut={rut}&tipoentidad={tipo}&vig=VI&control=svs&pestania=49"

# 1. Enlaces y cifras para comparar
bancos = {}
for f in leer(AQUI/"memorias_enlaces.csv"):
    b = bancos.setdefault(f["codigo"], dict(codigo=f["codigo"], nombre=f["banco"], pagina=f["pagina_del_banco"], enlaces={}, cifras={}))
    if f["enlace"]:
        b["enlaces"][f["ano"]] = f["enlace"]
for f in leer(AQUI/"memorias_cmf_bancos.csv"):
    bancos[f["codigo"]]["ficha"] = dict(anos=f["anos"].split(), enlace=ficha(f["rut"], "BANCO"))
for f in leer(AQUI/"memorias_cmf.csv"):
    bancos[f["codigo"]]["cmf"] = dict(empresa=f["empresa"], desde=f["desde"], enlace=ficha(f["rut"], "RVEMI"))
for f in leer(C/"memorias_cifras.csv"):
    if f["codigo"] not in bancos: sys.exit(f"Falta el banco {f['codigo']} en memorias_enlaces.csv")
    bancos[f["codigo"]]["cifras"][f["mes"][:4]] = {k: float(v) if v else None for k, v in f.items() if k not in ("mes", "codigo")}
cifras = max(a for b in bancos.values() for a in b["cifras"])
guardar("memorias.json", dict(ano_cifras=cifras, bancos=sorted(bancos.values(), key=lambda b: b["nombre"].lower())))

# 2. Todas las respuestas: cada fila queda como tema, pregunta, detalle, medida y valor
TEMAS = [("3.2", "Directorio"), ("5.1", "Personas"), ("5.2", "Contratos y jornada"), ("5.3", "Contratos y jornada"), ("5.9", "Contratos y jornada"), ("5.4", "Sueldos de mujeres y hombres"),
         ("5.6", "Seguridad laboral"), ("5.7", "Postnatal"), ("5.8", "Capacitación"), ("8.", "Sanciones y cumplimiento"), ("Denuncias", "Denuncias en el trabajo"), ("Porcentaje del total", "Denuncias en el trabajo"),
         ("230a", "Seguridad de los datos y fraude"), ("220a", "Seguridad de los datos y fraude"), ("240a", "Inclusión financiera"), ("410", "Clima y sostenibilidad"), ("450a", "Clima y sostenibilidad"),
         ("510", "Ética y juicios"), ("550", "Riesgo y capital"), ("330a", "Personas"), ("CB-000", "Cuentas y préstamos"), ("CF-", "Tarjetas y crédito de consumo"), ("MF-", "Créditos hipotecarios"),
         ("IB-000", "Banca de inversión"), ("AC-", "Administración de activos")]
PREGUNTAS = {f["pregunta_original"]: f["pregunta"] for f in leer(AQUI/"memorias_preguntas.csv")}
LARGAS = sorted(PREGUNTAS, key=len, reverse=True)
SIN_TITULO = {"Cuantitativo", "Cualitativo", "Discusión y análisis", "Número", "Número, Moneda de presentación", "Moneda de presentación", "Puntos básicos", "Financial Inclusion"}
UNIDADES = {"$ Millones (moneda EEFF)": "millones de pesos", "Porcentaje (%)": "%", "Porcentaje": "%", "Puntos de base (bps)": "puntos base", "Texto": "", "Número": "", "Tasa": "%", "Años": "años", "MM$": "millones de pesos", "Valor cuentas": "millones de pesos", "N": "", "Moneda": "", "Cualitativo": "", "Desgloce": "", "Indicar": "", "numero": "", "-": ""}
numero = lambda x: re.fullmatch(r"-?\d+(\.\d+)?", x) is not None

def limpiar(x):
    x = re.sub(r"<br>.*", "", x)
    return re.sub(r"^\s*(\d+(\.\d+)*\.?(?:[ivx]+)?\)?|[ivx]+\))\s+", "", x).strip(" .:")

def pregunta_sasb(codigo, texto):
    if texto in SIN_TITULO:
        return f"Pregunta sin título en el formulario ({codigo})", ""
    if texto in PREGUNTAS:
        return PREGUNTAS[texto], ""
    if codigo == "FN-CB-410b.3a":
        return PREGUNTAS["Percentage of gross exposure included in the financed emissions calculation"], texto.replace("Porcentaje (%)", "").strip("% ")
    base = next((k for k in LARGAS if texto.startswith(k) and len(k) > 30), None)
    if base:
        return PREGUNTAS[base], re.sub(r":\s*[\d.]+$", "", texto[len(base):].strip(" .:"))
    return re.sub(r"^\(?\d\)\s*|^\.", "", texto).strip(" .:").replace("mporte total", "Importe total", 1).replace("IImporte", "Importe"), ""

def valor(x, unidad, pregunta):
    """Número redondeado, Sí o No, texto, o None si el banco no respondió. Avisa si un monto en millones es imposible."""
    if x.upper() in ("", "NA", "N.A.", "N/A", "N.A", "-"): return None, False
    if x in ("S", "N"): return {"S": "Sí", "N": "No"}[x], False
    if not numero(x): return x, False
    n = float(x); n = int(n) if n == int(n) else round(n, 4)
    return n, unidad == "millones de pesos" and n > (1e6 if "érdidas" in pregunta else 1.5e8)

filas, grupo, medidas = {}, None, []
for f in leer(C/"memorias_datos.csv"):
    b, ano, item = f["codigo"], f["mes"][:4], f["item"]
    c = [f[f"c{i}"] for i in range(1, 6)]
    tema = next(t for k, t in TEMAS if (item.startswith(k) if f["formulario"] == "461" else k in item))
    if f["formulario"] == "SASB":
        p, d = pregunta_sasb(item, f["descripcion"])
        u = next((v for k, v in UNIDADES.items() if f["unidad"].startswith(k)), "" if len(f["unidad"]) > 25 else f["unidad"])
        datos = [("", c[0])]
    else:
        p, d, u = limpiar(item), limpiar(f["descripcion"]), ""
        p = {"En relación con clientes": "Sanciones y prevención: clientes", "En relación con sus trabajadores": "Sanciones y prevención: trabajadores", "Medioambiental": "Sanciones y prevención: medio ambiente", "Libre Competencia": "Sanciones y prevención: libre competencia",
             "Otros": "Sanciones y prevención: otros temas", "La brecha salarial por sexo en función de la media y la mediana": "Brecha salarial en el directorio", "Equidad Salarial": "Brecha salarial por cargo"}.get(p, p)
        if p.startswith("Porcentaje del total del personal que fue capacitado"): p = "Personal capacitado en prevención del acoso y la violencia"
        if item.startswith("3.2.6"): d = "Mediana" if d.startswith("Mediana") else "Media"
        if any(c[1:]) and c[0] in ("Cargo, Responsabilidad o Función", "Cargo", "País-Nacionalidad", "Nacionalidad", "País"):
            grupo, medidas = (b, ano, item, f["descripcion"]), c   # encabezado de una tabla dentro del formulario
            continue
        if grupo == (b, ano, item, f["descripcion"]):
            n = 2 if medidas[1].startswith("Cargo") else 1
            if d.startswith(("Deberá reportar", "Brecha Salarial", "Cargo Postnatal", "Nacionalidad Postnatal", "Número de personal", "De acuerdo", "Otras nacionalidades")): d = ""
            d = ", ".join(x for x in [d, *(x.capitalize() if x.isupper() else x for x in c[:n])] if x)
            datos = [(re.sub(r"^Total de (?=Hombres|Mujeres)", "", m).replace("Hombre", "Hombres").replace("Hombress", "Hombres"), x) for m, x in zip(medidas[n:], c[n:]) if m]
        else:
            datos = [("", c[0])]
            if d.startswith("% "): u = "%"
    r = filas.setdefault((b, ano, tema, p, d, u, item if f["formulario"] == "SASB" else ""), [])
    for m, x in datos:
        v, raro = valor(x, u, p)
        r.append((m, v, raro))

T, P, D = [], [], []
def lugar(l, x):
    if x not in l: l.append(x)
    return l.index(x)
for t in ("Cuentas y préstamos", "Créditos hipotecarios", "Tarjetas y crédito de consumo", "Inclusión financiera", "Seguridad de los datos y fraude", "Ética y juicios", "Sanciones y cumplimiento"): lugar(T, t)   # primero, el negocio
for _, t in TEMAS: lugar(T, t)
B = sorted({k[0] for k in filas}, key=lambda c: bancos[c]["nombre"].lower())
orden = sorted(filas.items(), key=lambda kv: (T.index(kv[0][2]), kv[0][3]))
sal = [[B.index(b), int(a), lugar(P, (T.index(t), p)), lugar(D, d), u, [[m, v] + ([1] if raro else []) for m, v, raro in r]] for (b, a, t, p, d, u, _), r in orden]
guardar("memorias_datos.json", dict(bancos=[[c, bancos[c]["nombre"]] for c in B], temas=T, preguntas=P, detalles=D, filas=sal))
with open(S/"memorias_datos.csv", "w", newline="", encoding="utf-8-sig") as g:
    w = csv.writer(g, lineterminator="\n")
    w.writerow(["ano", "codigo", "banco", "tema", "pregunta", "detalle", "medida", "valor", "unidad", "aviso"])
    for (b, a, t, p, d, u, _), r in orden:
        for m, v, raro in r:
            w.writerow([a, b, bancos[b]["nombre"], t, p, d, m, "" if v is None else v, u, "parece estar en pesos y no en millones" if raro else ""])
print(f"✓ memorias.json: {sum(len(b['enlaces']) for b in bancos.values())} memorias de {sum(bool(b['enlaces']) for b in bancos.values())} bancos, y cifras de {cifras} para {sum(cifras in b['cifras'] for b in bancos.values())}")
print(f"✓ memorias_datos: {sum(len(r) for r in filas.values())} datos de {len(B)} bancos y {len(P)} preguntas")
