"""Arma catalogo.json, los datos de la página Catálogo: qué tablas y variables hay, desde cuándo, hasta cuándo y de dónde salen.
Las descripciones están escritas aquí. Las fechas se leen de los archivos del monitor y, si existe, de la carpeta bancos/data.
Uso: python catalogo.py [carpeta de los .json del monitor] [carpeta bancos/data]. Sin argumentos usa datos/ del repositorio.
Para agregar una tabla, copia un bloque T(...). Para agregar una variable del monitor, suma una línea en PANEL."""
import csv, json, re, sys
from pathlib import Path
AQUI = Path(__file__).resolve().parent
S = Path(sys.argv[1]) if len(sys.argv) > 1 else AQUI.parent/"datos"
D = Path(sys.argv[2]).expanduser() if len(sys.argv) > 2 else None
CMF, BEST = "https://www.cmfchile.cl/cmf/estadisticas/Estadisticas-Bancos-Instituciones-Financieras/", "https://best.cmfchile.cl/"
CITA, INE = "Se puede publicar citando a la CMF", "CC BY-SA 4.0: citar al INE, avisar los cambios y compartir lo derivado con la misma licencia"
DUDA = "Las reglas de la API de BEST se contradicen: hay que aclararlo con la CMF antes de publicar los datos"
TABLAS, VARS = [], []

def T(id, nombre, tema, que, nivel, frec, desde, hasta, estado, fuente, enlace, uso="", archivo="", codigo="", pagina="", cuidado="", claves=""):
    """estado: monitor (se ve en la página), carpeta (bajado), notebook (lo baja el notebook, aún no corrido), clave (igual, con clave de BEST) o mano."""
    TABLAS.append(dict(id=id, nombre=nombre, tema=tema, que=que, nivel=nivel, frec=frec, desde=desde, hasta=hasta, estado=estado, fuente=fuente,
                       enlace=enlace, uso=uso, archivo=archivo, codigo=codigo, pagina=pagina, cuidado=cuidado, claves=claves))
def V(tabla, *filas):
    """Cada fila: columna, nombre, qué es, unidad y, opcional, desde."""
    for c, n, q, u, *d in filas:
        VARS.append(dict(tabla=tabla, col=c, nombre=n, que=q, unidad=u, desde=d[0] if d else None))
leer = lambda ruta, dtype="{'Banco': str}": f'pd.read_csv(BANCOS/"{ruta}", dtype={dtype})' if dtype else f'pd.read_csv(BANCOS/"{ruta}")'

# ---------- Bancos ----------
T("panel", "Indicadores mensuales por banco", "Balance y resultados", "Más de 70 indicadores ya calculados para cada banco y para el sistema: colocaciones, mora, provisiones, rentabilidad, financiamiento y solvencia.",
  ["Banco", "Sistema"], "Mensual", "1998-01", "", "monitor", "CMF, estados financieros mensuales", "https://api.cmfchile.cl/", CITA + " y enlazando a su sitio", "data/processed/monitor/panel_bancos.json",
  'import requests\nurl = "https://sebabecerra.github.io/monitor-bancos/datos/panel_bancos.json"\npanel = pd.DataFrame(requests.get(url).json()["rows"])', "index.html",
  "Las cuentas cambiaron en enero de 2008 y enero de 2022: las series están empalmadas y pueden saltar. El crecimiento incluye fusiones.", "monitor panel")
T("balances", "Balances, cuenta por cuenta", "Balance y resultados", "El balance completo de cada banco, tal como lo publica la CMF, con el monto por moneda. Un archivo por año.",
  ["Banco", "Sistema"], "Mensual", "1998-01", "2026-10", "carpeta", "CMF, API de bancos", "https://api.cmfchile.cl/", CITA + " y enlazando a su sitio", "data/processed/balances/2026/balances_2026.csv",
  'b = pd.read_csv(BANCOS/"data/processed/balances/2026/balances_2026.csv", dtype=str)\nb["monto"] = b.MonedaTotal.str.replace(".", "").str.replace(",", ".").astype(float)\nb[b.CodigoCuenta == "500000000"]   # colocaciones',
  cuidado="Desde 2022 los montos están en pesos. De 2008 a 2021, en millones. Antes de 2008, en miles. Los códigos cambian en 2008 y 2022: búscalos en Cuentas contables.", claves="activos pasivos patrimonio cuentas contables")
T("resultados", "Estados de resultados, cuenta por cuenta", "Balance y resultados", "Ingresos, gastos, provisiones y utilidad de cada banco, cuenta por cuenta. Un archivo por año.",
  ["Banco", "Sistema"], "Mensual", "1998-01", "2026-10", "carpeta", "CMF, API de bancos", "https://api.cmfchile.cl/", CITA + " y enlazando a su sitio", "data/processed/resultados/2026/resultados_2026.csv",
  'r = pd.read_csv(BANCOS/"data/processed/resultados/2026/resultados_2026.csv", dtype=str)\nr["monto"] = r.MonedaTotal.str.replace(".", "").str.replace(",", ".").astype(float)\nr[r.CodigoCuenta == "590000000"]   # utilidad',
  cuidado="Los montos se acumulan de enero a cada mes. Las unidades y los códigos cambian en 2008 y 2022, igual que en los balances.", claves="ingresos gastos utilidad cuentas contables")
T("estados", "Archivos mensuales de la CMF, con mora", "Riesgo de crédito", "Un ZIP por mes con balance, resultado e información complementaria de cada banco. De aquí sale la mora de 90 días o más por cartera.",
  ["Banco", "Sistema"], "Mensual", "2008-01", "2026-10", "carpeta", "CMF, información financiera mensual", CMF, CITA, "data/raw/estados_zip/2026/202610.zip",
  'import zipfile\nz = zipfile.ZipFile(BANCOS/"data/raw/estados_zip/2026/202610.zip")\nz.namelist()   # c1 = banco con filiales, c2 = banco solo',
  cuidado="De 2016 a 2018, y en abril y mayo de 2019, no traen la mora del banco con filiales.", claves="morosidad cartera vencida zip")
T("mora_reporte", "Mora por cartera, 2016 a mayo de 2019", "Riesgo de crédito", "Completa los meses que no vienen en los archivos mensuales: mora total, comercial, de vivienda y de consumo, en %.",
  ["Banco", "Sistema"], "Mensual", "2016-01", "2019-05", "carpeta", "CMF, Reporte Mensual de Información Financiera", CMF + "Reportes-Financieros-Mensuales/", CITA, "data/processed/monitor/mora_reporte_mensual.csv",
  leer("data/processed/monitor/mora_reporte_mensual.csv", "{'banco': str}"), claves="morosidad")
T("solvencia", "Solvencia de cada banco", "Capital", "Índice de adecuación de capital, capital básico y nivel 1, en %. Une la norma antigua con Basilea III.",
  ["Banco", "Sistema"], "Mensual", "2002-06", "2026-09", "carpeta", "CMF, API y Excel de solvencia", "https://www.cmfchile.cl/portal/estadisticas/626/w4-propertyvalue-43981.html", CITA, "data/processed/capital/solvencia.csv",
  leer("data/processed/capital/solvencia.csv"), cuidado="Desde diciembre de 2020 rige Basilea III, así que las dos partes no se miden igual. Sale uno o dos meses después que el resto.", claves="basilea iac cet1")
V("solvencia", ("IAC", "Índice de adecuación de capital", "Patrimonio efectivo sobre activos ponderados por riesgo", "%"), ("CET1_activos", "Capital básico sobre activos totales", "", "%"),
  ("Nivel1_APR", "Capital nivel 1", "Sobre activos ponderados por riesgo", "%", "2020-12"), ("CET1_APR", "Capital básico", "Sobre activos ponderados por riesgo", "%", "2020-12"))
T("capital", "Montos de capital, norma antigua", "Capital", "Capital básico y patrimonio efectivo de cada banco, en millones de pesos, con sus índices.",
  ["Banco", "Sistema"], "Mensual", "2002-06", "2020-11", "carpeta", "CMF, API de bancos", "https://api.cmfchile.cl/", CITA + " y enlazando a su sitio", "data/processed/capital/capital.csv",
  leer("data/processed/capital/capital.csv"), cuidado="La API termina en noviembre de 2020. Para lo que sigue, usa Solvencia de cada banco.", claves="patrimonio efectivo")
V("capital", ("Capital_basico_MM", "Capital básico, monto", "", "Millones de pesos"), ("Patrimonio_efectivo_MM", "Patrimonio efectivo, monto", "", "Millones de pesos"),
  ("IRS_pct", "Patrimonio efectivo sobre activos por riesgo", "", "%"), ("IRE_pct", "Capital básico sobre activos totales", "", "%"))
T("accionistas", "Accionistas de los bancos", "Estructura", "Quiénes son los dueños de cada banco, con su participación y número de acciones. Una foto al año.",
  ["Banco"], "Anual", "1998-12", "2014-12", "carpeta", "CMF, API de bancos", "https://api.cmfchile.cl/", CITA + " y enlazando a su sitio", "data/processed/fichas/accionistas.csv",
  leer("data/processed/fichas/accionistas.csv"), cuidado="Bajado hasta 2014. La celda 14 del notebook prueba los años siguientes, y también los ejecutivos y el perfil.", claves="dueños propiedad")
V("accionistas", ("Participacion", "Participación de cada accionista", "", "%"), ("NumeroAcciones", "Número de acciones", "", "Acciones"))

# ---------- Territorio ----------
T("memorias", "Memorias anuales de los bancos", "Estructura", "Todos los datos que cada banco informa a la CMF en su memoria (personas, sueldos, sanciones, créditos, fraude, clima), siete cifras para comparar y el enlace a cada memoria.",
  ["Banco"], "Anual", "1999", "2025", "monitor", "Sitios de los bancos y CMF, norma 461", "https://www.cmfchile.cl/institucional/estadisticas/reporte_form_461.php", "Las cifras se pueden publicar citando a la CMF. Las memorias son de cada banco: enlazarlas, no copiarlas", "data/processed/cmf_extra/memorias_cifras.csv",
  leer("data/processed/cmf_extra/memorias_cifras.csv", ""), "memorias.html", "Parten en 2024 con tres bancos y en 2025 son 15. Los llena cada banco, así que pueden no ser comparables, y algunos montos vienen en pesos y no en millones. La tabla completa es data/processed/cmf_extra/memorias_datos.csv.", "reporte anual sostenibilidad directorio gerencia sasb norma 461 teletrabajo brecha salarial denuncias")
V("memorias", ("dotacion", "Personas que trabajan en el banco", "", "Personas", "2024"), ("mujeres", "Mujeres en el banco", "Parte del total de personas", "%", "2024"), ("mujeres_gerencia", "Mujeres en gerencias", "Alta gerencia y gerencia", "%", "2024"),
  ("mujeres_directorio", "Mujeres en el directorio", "Solo titulares", "%", "2024"), ("capacitados", "Personal capacitado", "", "%", "2024"), ("sanciones_clientes", "Sanciones por temas de clientes", "Según informa el banco", "Número", "2024"), ("multas_clientes", "Multas por temas de clientes", "Según informa el banco", "Pesos", "2024"))
T("sectores", "Crédito por sector, región y banco", "Territorio y sectores", "Cuánto presta cada banco en cada región a 23 sectores de la economía, más consumo y vivienda.",
  ["Banco", "Región", "Sector"], "Trimestral", "2012-08", "", "monitor", "CMF, BEST+", BEST + "datos/reportes", CITA, "data/processed/clima/credito_sector_region_banco.csv.gz",
  leer("data/processed/clima/credito_sector_region_banco.csv.gz", ""), "sectores.html", "Suma menos que las colocaciones de los balances: es otra medición. Ñuble aparece como región desde noviembre de 2018.", "colocaciones actividad económica")
V("sectores", ("monto", "Crédito por sector y región", "Saldo de colocaciones por actividad económica", "Millones de pesos"))
T("sectores_antiguo", "Crédito por sector, 2005 a 2012", "Territorio y sectores", "Crédito por sector y región, y por sector y banco. No cruza las tres cosas a la vez.",
  ["Banco", "Región", "Sector"], "Trimestral", "2005-08", "2012-05", "carpeta", "CMF, BEST+", BEST + "datos/reportes", CITA, "data/processed/clima/credito_sector_antiguo.csv.gz",
  leer("data/processed/clima/credito_sector_antiguo.csv.gz", ""), cuidado="La columna corte dice si la fila es por región o por banco: no se suman. No está revisado si se puede unir con la serie desde 2012.")
T("comunas", "Deuda y mora por comuna y banco", "Territorio y sectores", "Deuda al día, con atraso de menos de 90 días y de 90 días o más, en cada comuna y banco.",
  ["Banco", "Comuna", "Región"], "Mensual", "2008-01", "", "monitor", "CMF, Morosidad por comuna", CMF + "Estadisticas-Regionales/", CITA, "data/processed/clima/mora_comuna_banco.csv.gz",
  leer("data/processed/clima/mora_comuna_banco.csv.gz", ""), "comunas.html", "La deuda puede estar registrada donde está la oficina del banco: Santiago y Las Condes juntan cerca de dos tercios. No separa empresas de personas.", "morosidad")
V("comunas", ("deuda", "Deuda por comuna", "Toda la deuda registrada en la comuna", "Millones de pesos"), ("mora90", "Deuda en mora por comuna", "Deuda con 90 días o más de atraso", "Millones de pesos"),
  ("mora_pct", "Mora por comuna", "Deuda con 90 días o más de atraso sobre toda la deuda de la comuna", "%"))
T("sucursales", "Sucursales y personal por comuna y banco", "Territorio y sectores", "Cuántas oficinas y personas tiene cada banco en cada comuna. Diciembre de cada año, más el último mes.",
  ["Banco", "Comuna", "Región"], "Anual", "2013-12", "", "monitor", "CMF, BEST+", BEST + "datos/reportes?filtrar=sucursales", CITA, "data/processed/clima/sucursales_comuna_banco.csv.gz",
  leer("data/processed/clima/sucursales_comuna_banco.csv.gz", ""), "sucursales.html", "Incluye la casa matriz. No cuenta cajeros ni puntos de atención en comercios.", "oficinas empleados")
V("sucursales", ("sucursales", "Sucursales por comuna", "Oficinas del banco", "Oficinas"), ("personas", "Personal por comuna", "Personas que trabajan para el banco en la comuna", "Personas"))

# ---------- Clima y contexto ----------
T("incendios", "Incendios forestales por comuna", "Clima y contexto", "Número de incendios y hectáreas quemadas en cada comuna y temporada.",
  ["Comuna"], "Anual", "1984-1985", "2023-2024", "monitor", "CONAF", "https://www.conaf.cl/", "Falta revisar las condiciones de CONAF", "data/processed/clima/incendios_comuna.csv",
  leer("data/processed/clima/incendios_comuna.csv", ""), "clima.html", "CONAF anota el incendio completo en la comuna donde partió, aunque se queme la de al lado.")
V("incendios", ("incendios", "Número de incendios", "", "Incendios"), ("ha_total", "Superficie quemada", "", "Hectáreas"), ("ha_forestal", "Superficie forestal quemada", "", "Hectáreas"))
T("arclim", "Sequía, lluvia y calor por comuna", "Clima y contexto", "Clima de 1980-2010 y proyección a 2035-2065, con emisiones medias y altas.",
  ["Comuna"], "Una foto", "1980-2010", "2035-2065", "monitor", "ARClim, Ministerio del Medio Ambiente", "https://arclim.mma.gob.cl/", "Falta revisar las condiciones de ARClim", "data/processed/clima/clima_comuna.csv",
  leer("data/processed/clima/clima_comuna.csv", ""), "clima.html", "Son proyecciones, no datos observados. El monitor muestra solo la sequía.", "cambio climático")
V("arclim", *[(c, n, "Presente, futuro y cambio, con emisiones medias (SSP2-4.5) y altas (SSP5-8.5)", u) for c, n, u in (
  ("drought_periods", "Períodos de sequía", "Índice de ARClim"), ("spi", "Índice de precipitación estandarizado", "Índice"), ("consecutive_dry_days", "Días secos seguidos", "Días"), ("pr_sum", "Lluvia acumulada", "Milímetros"),
  ("hot_days", "Días calurosos", "Días"), ("mean_temperature", "Temperatura media", "Grados Celsius"), ("max_5day_precip", "Lluvia máxima en cinco días", "Milímetros"), ("martonne", "Índice de aridez de De Martonne", "Índice"))])
T("siet", "Indicadores del INE por comuna", "Clima y contexto", "Pobreza, internet, hacinamiento, acceso a salud y educación, amenazas naturales y más, para 345 comunas.",
  ["Comuna"], "Una foto", "2024", "2024", "monitor", "INE, SIET-Chile", "https://www.siet-chile.cl/", INE, "data/processed/clima/siet_comuna.csv",
  leer("data/processed/clima/siet_comuna.csv", ""), "comunas.html", "Es una foto de 2024, no una serie. El monitor usa ocho de los indicadores; el resto está en el archivo.", "siet censo")
with open(AQUI/"siet_indicadores.csv", encoding="utf-8") as f:
    V("siet", *[(x["codigo"], x["indicador"], x["descripcion"], x["unidad"]) for x in csv.DictReader(f)])

# ---------- Economía ----------
T("indicadores", "UF, UTM, IPC, dólar, euro y tasas", "Economía", "Valores para pasar montos a reales y seguir las tasas máximas de crédito. Un archivo por indicador.",
  ["País"], "Diaria o mensual", "1998-01", "2026-11", "carpeta", "CMF, API", "https://api.cmfchile.cl/", CITA + " y enlazando a su sitio", "data/processed/indicadores/uf.csv",
  leer("data/processed/indicadores/uf.csv", "") + '   # o utm, ipc, dolar, euro, tmc, tip', cuidado="El euro parte en 2000. La tasa máxima y la de interés promedio, en mayo de 1999.", claves="inflación tipo de cambio")
V("indicadores", ("uf", "UF", "Unidad de fomento", "Pesos"), ("utm", "UTM", "Unidad tributaria mensual", "Pesos"), ("ipc", "IPC", "Variación mensual del índice de precios al consumidor", "%"), ("dolar", "Dólar observado", "", "Pesos"),
  ("euro", "Euro", "", "Pesos", "2000-01"), ("tmc", "Tasa máxima convencional", "Tope legal de interés, por tipo de operación", "% anual", "1999-05"), ("tip", "Tasa de interés promedio", "Interés corriente, por tipo de operación", "% anual", "1999-05"))

# ---------- Lo que baja el notebook y falta correr ----------
def N(id, nombre, tema, que, nivel, desde, pagina, serie, hasta="", cuidado="", claves="", tabla="", frec="Mensual"):
    parte = {"fraude": "10, Fraude", "reporte_mensual": "11, Pérdidas operacionales"}.get(serie, "12, Otros Excel de la CMF")
    T(id, nombre, tema, que, nivel, frec, desde, hasta, "notebook", "CMF", CMF + pagina, CITA, tabla or f"data/raw/cmf_extra/{serie}", f"# En el notebook: celda 1 y después la {parte}", cuidado=cuidado, claves=claves)
N("fraude", "Fraude en medios de pago por institución", "Otros riesgos", "Personas que reclamaron, monto reclamado y monto restituido, por banco y tarjeta de tienda.", ["Banco"], "2025-01", "Fraudes-asociados-a-medios-de-pago-Ley-20-009/", "fraude",
  cuidado="Lo anterior a 2025 usa otra metodología. La restitución de Itaú figura en cero desde enero de 2026: parece un problema de reporte.", tabla="data/processed/cmf_extra/fraude_institucion.csv", claves="tarjetas reclamos")
V("fraude", ("personas", "Personas con reclamos por fraude", "", "Personas"), ("reclamado", "Monto reclamado por fraude", "", "Según el archivo de la CMF"), ("restituido", "Monto restituido por fraude", "", "Según el archivo de la CMF"))
N("operacional", "Pérdidas por riesgo operacional", "Otros riesgos", "Pérdida bruta, recuperada y neta de cada banco por causa: fraude, fallas de sistemas, procesos y otras.", ["Banco"], "2018-12", "Reportes-Financieros-Mensuales/", "reporte_mensual",
  cuidado="Los montos se acumulan de enero a cada mes.", tabla="data/processed/cmf_extra/riesgo_operacional.csv")
V("operacional", ("bruta_total", "Pérdida operacional bruta", "También por causa, en las columnas bruta_", "Millones de pesos"), ("recup_total", "Pérdida operacional recuperada", "También por causa, en las columnas recup_", "Millones de pesos"), ("neta", "Pérdida operacional neta", "", "Millones de pesos"))
N("mora_region", "Mora por región, comuna y cartera", "Riesgo de crédito", "Índice de mora de los créditos comerciales, de consumo y de vivienda por lugar.", ["Región", "Comuna"], "2008-01", "Estadisticas-Regionales/", "mora_region_cartera", cuidado="No separa por banco.")
N("cuentas_region", "Cuentas corrientes por región", "Territorio y sectores", "Número y saldo de las cuentas corrientes, de personas y de empresas.", ["Región"], "2009-01", "Estadisticas-Regionales/", "cuentas_region", cuidado="No separa por banco.")
N("provisiones", "Provisiones en detalle", "Riesgo de crédito", "Provisiones de cada banco según el estado del crédito: normal, subestándar o en incumplimiento.", ["Banco"], "2022-01", "Reportes-Financieros-Mensuales/", "provisiones", cuidado="La CMF publica desde 2008; el notebook baja desde 2022, cuando cambiaron las cuentas.")
N("derivados", "Bonos y derivados de los bancos", "Balance y resultados", "Cartera de cada banco por tipo de emisor y forma de valorización.", ["Banco"], "2022-01", "Reportes-Financieros-Mensuales/", "derivados", cuidado="La CMF publica desde 2008; el notebook baja desde 2022.", claves="instrumentos financieros")
N("exterior", "Activos y pasivos en el exterior", "Balance y resultados", "Lo que tienen fuera de Chile BancoEstado, BCI, Itaú y BTG Pactual.", ["Banco"], "2022-01", "Reportes-Financieros-Mensuales/", "exterior", cuidado="La CMF publica desde 2013; el notebook baja desde 2022.")
N("garantias", "Garantías FOGAPE y FOGAES", "Riesgo de crédito", "Créditos con garantía del Estado, por banco, tamaño de empresa y sector.", ["Banco"], "2022-12", "Creditos-FOGAPE-y-FOGAES/", "garantias", "2024-12", "Dejó de actualizarse en diciembre de 2024.")

# ---------- Archivos del INE que baja el notebook ----------
def E(id, nombre, tema, que, nivel, frec, desde, pagina, celda, cuidado="", claves=""):
    T(id, nombre, tema, que, nivel, frec, desde, "", "notebook", "INE", "https://www.ine.gob.cl/estadisticas-por-tema/" + pagina, INE, f"data/processed/ine/{id}.csv", f"# En el notebook: celda 1 y después la {celda}", cuidado=cuidado, claves=claves)
E("desempleo_region", "Desempleo por región", "Economía", "Tasa de desempleo y personas ocupadas y desocupadas, por región y sexo. Cada mes es el último de un trimestre móvil.", ["País", "Región"], "Mensual", "2010-03", "mercado-laboral/ocupacion-y-desocupacion", "15, Desempleo por región",
  "En regiones chicas el número de desocupados suele ser poco fiable, según el INE: la tabla lo indica en dos columnas.", "empleo desocupación ocupados")
V("desempleo_region", ("tasa_desempleo", "Tasa de desempleo", "", "%"), ("tasa_ocupacion", "Tasa de ocupación", "", "%"), ("tasa_participacion", "Tasa de participación laboral", "", "%"), ("ocupados_miles", "Personas ocupadas", "", "Miles de personas"), ("desocupados_miles", "Personas desocupadas", "", "Miles de personas"))
E("permisos_mes", "Permisos de edificación del país", "Economía", "Viviendas y metros cuadrados autorizados en el país y en la Región Metropolitana.", ["País", "Región"], "Mensual", "1991-01", "industria-energia-y-construccion/permisos-de-edificacion", "16, Permisos de edificación",
  "Son autorizaciones, no obras terminadas ni ventas. 2025 y 2026 son provisionales. La única región separada es la Metropolitana.", "construcción vivienda inmobiliario")
V("permisos_mes", ("viviendas_nuevas", "Viviendas nuevas autorizadas", "", "Viviendas"), ("m2_vivienda_nueva", "Superficie autorizada de vivienda nueva", "", "Metros cuadrados"), ("m2_total", "Superficie total autorizada", "Vivienda y otros usos", "Metros cuadrados"))
E("permisos_comuna", "Permisos de edificación por comuna", "Territorio y sectores", "Viviendas y metros cuadrados autorizados en cada comuna.", ["Comuna"], "Mensual", "2019-01", "industria-energia-y-construccion/permisos-de-edificacion", "16, Permisos de edificación",
  "Son autorizaciones, no obras terminadas ni ventas. Una comuna sin permisos en un mes no aparece.", "construcción vivienda inmobiliario")
V("permisos_comuna", ("viviendas_nuevas", "Viviendas nuevas autorizadas por comuna", "", "Viviendas"), ("m2_vivienda_nueva", "Superficie autorizada de vivienda nueva por comuna", "", "Metros cuadrados"), ("m2_no_vivienda_nueva", "Superficie nueva para otros usos por comuna", "", "Metros cuadrados"), ("m2_ampliacion", "Superficie de ampliaciones por comuna", "", "Metros cuadrados"))
E("ingresos_region", "Ingresos del trabajo por región", "Economía", "Ingreso medio y mediano del trabajo principal, por región y sexo.", ["País", "Región"], "Anual", "2010", "mercado-laboral/encuesta-suplementaria-de-ingresos", "17, Ingresos (ESI)",
  "Pesos corrientes, sin descontar inflación. Son ingresos netos de personas ocupadas: no incluye pensiones ni ingresos del hogar. La mediana es un cálculo propio y puede diferir levemente de la del INE.", "salarios sueldos ESI")
V("ingresos_region", ("ingreso_medio", "Ingreso medio del trabajo", "", "Pesos corrientes"), ("ingreso_mediano", "Ingreso mediano del trabajo", "", "Pesos corrientes"), ("ocupados", "Personas ocupadas con ingreso", "", "Personas"))

def B(id, nombre, tema, que, nivel, desde, cuadro, archivo, cuidado="", claves=""):
    T(id, nombre, tema, que, nivel, "Mensual", desde, "", "clave", "CMF, BEST", BEST + "series/cuadro/" + cuadro, DUDA, f"data/processed/best/{archivo}.csv", "# En el notebook: celda 1 y después la 13, BEST", cuidado=cuidado, claves=claves)
B("liquidez", "Liquidez del sistema, LCR y NSFR", "Liquidez y tasas", "Liquidez a 30 días y financiamiento estable: promedio, mediana y percentiles.", ["Sistema"], "2020-03", "CMF_BCOS_IND_LIQ_LCR_STO_RAZ_PORC_MONT", "liquidez", "La CMF no la publica por banco.")
B("mora_tamano", "Mora de empresas por tamaño", "Riesgo de crédito", "Mora de las empresas micro, pequeñas, medianas, grandes y mega.", ["Sistema"], "2009-01", "SBIF_CART_CCO_TAMDEU_MIC_TRMR_PORC_MONT", "mora_tamano", claves="pyme")
B("hogares", "Deuda y carga financiera de los hogares", "Hogares y vivienda", "Cómo se reparten la deuda, la carga financiera y el apalancamiento entre los deudores.", ["Sistema"], "2017-01", "CMF_IND_ENDEU_CARGA_TOT_DISTRIB_PORC_MONT", "hogares", claves="endeudamiento personas")
B("vivienda", "Crédito sobre el valor de la vivienda", "Hogares y vivienda", "Qué parte del valor de la vivienda financia el crédito, por banco y en el sistema.", ["Banco", "Sistema"], "2019-07", "CMF_RC_LTVP_RAZ_FLU_PROMP_AGIFI_MONT", "vivienda", "BancoEstado marca 47% en mayo de 2026 y cerca de 76% en los demás meses: dato dudoso.", "ltv hipotecario")
B("deteriorada", "Cartera deteriorada", "Riesgo de crédito", "Créditos con problemas de pago, por banco y en el sistema.", ["Banco", "Sistema"], "", "CMF_CONT_CARDETER_CONSOL_STO_RAZ_PORC_MONT", "deteriorada")
B("tasas", "Tasas de depósitos e hipotecaria por banco", "Liquidez y tasas", "Cuánto paga cada banco por los depósitos a plazo y cuánto cobra por el crédito hipotecario.", ["Banco"], "2013-01", "CMF_DEPCAP_APLZ_DEP_AGIFI_TASA", "tasas", "La fecha de inicio es la de depósitos; la de la hipotecaria falta confirmarla.", "interés")
B("red", "Empleados y oficinas por banco", "Estructura", "Total de empleados y oficinas de cada banco en el país.", ["Banco"], "", "SBIF_EMP_OFI_SUC_AGIFI_NUM_MONT", "red", claves="sucursales personal")

# ---------- A mano ----------
def M(id, nombre, tema, que, nivel, desde, hasta, claves=""):
    T(id, nombre, tema, que, nivel, "Mensual", desde, hasta, "mano", "CMF, BEST+", BEST + "datos/reportes", CITA, cuidado="Se vio en el listado de reportes, sin abrir cada archivo.", claves=claves)
M("coloc_comuna", "Crédito por comuna y banco", "Territorio y sectores", "Colocaciones por comuna, banco y moneda.", ["Banco", "Comuna"], "2012-01", "2026-10", "colocaciones")
M("capt_comuna", "Depósitos por comuna y banco", "Territorio y sectores", "Captaciones por comuna, banco y producto.", ["Banco", "Comuna"], "2012-01", "2026-10", "captaciones")
M("depo_sector", "Depósitos según quién deposita", "Liquidez y tasas", "Depósitos por tipo de depositante.", ["Sistema"], "2012-01", "2026-10", "sector institucional")
M("bonos_emision", "Emisión de bonos bancarios", "Liquidez y tasas", "Emisión y colocación de bonos por banco.", ["Banco"], "2005-10", "2026-10")
M("tarjetas", "Tarjetas de crédito y débito", "Hogares y vivienda", "Tarjetas por emisor y marca, con su mora.", ["Banco"], "", "2026-09")
M("genero", "Condiciones de crédito por género", "Hogares y vivienda", "Monto, tasa y plazo de los créditos a mujeres y hombres.", ["Sistema"], "", "2026-09", "mujeres hombres")
M("internet", "Banca por internet", "Otros riesgos", "Transferencias y tráfico por banco.", ["Banco"], "", "2026-09", "digital")
T("bde", "Series del Banco Central", "Economía", "Tasas, inflación, dólar y desempleo, para dar contexto.", ["País"], "Diaria o mensual", "", "", "mano", "Banco Central de Chile", "https://si3.bcentral.cl/estadisticas/Principal1/Web_Services/terminos_condiciones.html",
  "Se puede publicar citando al Banco Central", cuidado="Tiene API gratuita, pero pide registrarse. El notebook todavía no la usa.", claves="macro bde")

# ---------- Variables del monitor (columnas de panel_bancos.json) ----------
MM, P, PP, A = "Millones de pesos", "%", "Puntos porcentuales", "% de los activos"
PANEL = [("coloc", "Colocaciones", "Todo lo que el banco ha prestado", MM), ("activos", "Activos", "", MM), ("com", "Créditos comerciales", "Préstamos a empresas", MM), ("viv", "Créditos de vivienda", "Créditos hipotecarios", MM), ("con", "Créditos de consumo", "", MM),
  ("vista", "Depósitos a la vista", "Cuentas corrientes y otros saldos que se pueden retirar en cualquier momento", MM), ("plazo", "Depósitos a plazo", "", MM), ("bonos", "Bonos emitidos", "Deuda del banco en bonos y otros instrumentos", MM), ("patr", "Patrimonio", "", MM),
  ("cuota", "Participación de mercado", "Colocaciones del banco sobre las del sistema", P),
  ("util12", "Utilidad de 12 meses", "Suma de los últimos 12 meses", MM), ("roe", "ROE, rentabilidad sobre patrimonio", "Utilidad de 12 meses sobre el patrimonio promedio", P), ("roa", "ROA, rentabilidad sobre activos", "Utilidad de 12 meses sobre los activos promedio", P),
  ("efic", "Eficiencia", "Gasto por cada 100 de ingreso; menos es mejor", P), ("d_roe", "Cambio del ROE en 12 meses", "", PP), ("d_efic", "Cambio de la eficiencia en 12 meses", "", PP),
  ("mi_ing", "Intereses ganados", "Intereses y reajustes de 12 meses", A), ("mi_gas", "Intereses pagados", "Intereses y reajustes de 12 meses", A), ("mi_net", "Margen de intereses", "Intereses ganados menos pagados", A),
  ("mora", "Mora de 90 días o más", "Sobre las colocaciones, banco con filiales", P), ("mora_com", "Mora comercial", "90 días o más, sobre los créditos comerciales", P), ("mora_viv", "Mora de vivienda", "90 días o más, sobre los créditos de vivienda", P), ("mora_con", "Mora de consumo", "90 días o más, sobre los créditos de consumo", P),
  ("d_mora", "Cambio de la mora en 12 meses", "", PP), ("mora_solo", "Mora del banco sin filiales", "Queda algo bajo la real, porque se divide por colocaciones con filiales", P), ("solo_con", "Mora de consumo del banco sin filiales", "", P), ("vencida", "Cartera vencida, medida antigua", "Solo la parte vencida de cada crédito. Termina en 2008", P),
  ("prov", "Provisiones", "Pérdida que el banco espera, sobre las colocaciones", P), ("prov_com", "Provisiones comerciales", "", P), ("prov_viv", "Provisiones de vivienda", "", P), ("prov_con", "Provisiones de consumo", "", P), ("gprov", "Gasto por riesgo de crédito", "Provisiones y castigos de 12 meses, menos lo recuperado, sobre las colocaciones promedio", P),
  ("adi_tot", "Provisiones adicionales", "Guardadas por decisión del banco, sobre las colocaciones", P), ("adi_com", "Provisiones adicionales comerciales", "", P), ("adi_viv", "Provisiones adicionales de vivienda", "", P), ("adi_con", "Provisiones adicionales de consumo", "", P),
  ("cobertura", "Cobertura de la mora", "Provisiones sobre la deuda en mora", P), ("cob_com", "Cobertura de la mora comercial", "", P), ("cob_viv", "Cobertura de la mora de vivienda", "", P), ("cob_con", "Cobertura de la mora de consumo", "", P),
  ("iac", "Solvencia, índice de adecuación de capital", "Patrimonio efectivo sobre activos ponderados por riesgo", P), ("t1", "Capital nivel 1", "Sobre activos ponderados por riesgo", P), ("cet1", "Capital básico, CET1", "Sobre activos ponderados por riesgo", P), ("cet1_act", "Capital básico sobre activos totales", "", P),
  ("holg", "Holgura de capital", "Capital básico que sobra tras mínimos, cargos y colchones, sobre activos ponderados por riesgo", PP), ("ho_min", "Capital que se va en mínimos legales", "", PP), ("ho_car", "Capital que se va en cargos", "Cargos sistémico y de supervisión", PP), ("ho_col", "Capital que se va en colchones", "Colchones de conservación y contracíclico", PP),
  ("apal", "Patrimonio sobre activos", "", P)]
for c, n in (("coloc", "las colocaciones"), ("activos", "los activos"), ("com", "los créditos comerciales"), ("viv", "los créditos de vivienda"), ("con", "los créditos de consumo"), ("util12", "la utilidad")):
    PANEL += [("g_" + c, f"Crecimiento de {n}", "Variación nominal en 12 meses", P), ("r_" + c, f"Crecimiento real de {n}", "Variación en 12 meses, descontada la UF", P)]
PANEL += [("ut_" + c, "Aporte a la utilidad: " + n, "Parte del ROA en 12 meses", A) for c, n in (("int", "intereses"), ("com", "comisiones"), ("gas", "gastos"), ("prov", "provisiones"), ("imp", "impuestos"), ("otro", "otros"))]
PANEL += [("ca_" + c, "Cambio de la utilidad: " + n, "Últimos 12 meses frente a los 12 anteriores", "Miles de millones de pesos") for c, n in (("util", "total"), ("ing", "ingresos"), ("gas", "gastos"), ("det", "deterioro"), ("cli", "provisiones por clientes"), ("adi", "provisiones adicionales"), ("otro", "otros"))]
PANEL += [("inc_" + c, "Aporte al crecimiento " + n, "Variación nominal en 12 meses", PP) for c, n in (("comex", "comercial: comercio exterior"), ("resto", "comercial: resto"), ("cuo", "del consumo: cuotas"), ("tar", "del consumo: tarjetas"), ("ocon", "del consumo: otros"))]

# ---------- Fechas ----------
j = lambda n: json.loads((S/n).read_text(encoding="utf-8"))
filas = j("panel_bancos.json")["rows"]
de = {t["id"]: t for t in TABLAS}
de["panel"]["hasta"] = max(f["fecha"] for f in filas)
for c, n, q, u in PANEL:
    f = [x["fecha"] for x in filas if x.get(c) is not None]
    if not f: sys.exit(f"panel_bancos.json no trae la columna {c}")
    VARS.append(dict(tabla="panel", col=c, nombre=n, que=q, unidad=u, desde=min(f), hasta=max(f)))
for k in ("sectores", "comunas", "sucursales"):
    p = j(k + ".json")["periodos"]; de[k]["desde"], de[k]["hasta"] = p[0], p[-1]
def ultimo(ruta, col):
    """Último período de un CSV de la carpeta bancos, o None si no está o Dropbox no lo tiene descargado."""
    try:
        with open(D.parent/ruta, encoding="utf-8") as f:
            v = [col(x) for x in csv.DictReader(f)]
        return max(x for x in v if x) if v else None
    except (OSError, KeyError, ValueError): return None
if D:
    am = lambda x: f"{x['Anho']}-{int(x['Mes']):02}"
    for k, col in (("solvencia", am), ("indicadores", lambda x: x["Fecha"][:7]), ("fraude", lambda x: x["mes"]), ("operacional", lambda x: x["mes"]),
                   *((k, lambda x: x["mes"]) for k in ("desempleo_region", "permisos_mes", "permisos_comuna")), ("ingresos_region", lambda x: x["anio"])):
        de[k]["hasta"] = ultimo(de[k]["archivo"], col) or de[k]["hasta"]
    for k in ("balances", "resultados"):     # los archivos son por año: el último mes sale del más nuevo
        a = max((D/"processed"/k).glob(f"*/{k}_????.csv"), default=None)
        if a:
            r = f"data/processed/{k}/{a.parent.name}/{a.name}"
            de[k]["codigo"] = de[k]["codigo"].replace(de[k]["archivo"], r); de[k]["archivo"] = r
            de[k]["hasta"] = ultimo(r, am) or de[k]["hasta"]
    z = max((p.stem for p in (D/"raw"/"estados_zip").rglob("*.zip") if re.fullmatch(r"\d{6}", p.stem)), default=None)
    if z: de["estados"]["hasta"] = f"{z[:4]}-{z[4:]}"
    for t in TABLAS:                        # lo que el notebook ya bajó deja de figurar como pendiente
        a = D.parent/t["archivo"]
        if t["estado"] in ("notebook", "clave") and (any(a.iterdir()) if a.is_dir() else a.is_file()):
            t["estado"] = "carpeta"
            if a.suffix == ".csv": t["codigo"] = leer(t["archivo"], "")
for v in VARS:
    t = de[v["tabla"]]; v["desde"] = v["desde"] or t["desde"]; v.setdefault("hasta", t["hasta"])
VARS.sort(key=lambda v: v["tabla"] != "panel")
(S/"catalogo.json").write_text(json.dumps({"hasta": de["panel"]["hasta"], "tablas": TABLAS, "variables": VARS}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"✓ catalogo.json: {len(TABLAS)} tablas y {len(VARS)} variables, con datos hasta {de['panel']['hasta']}")
