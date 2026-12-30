# Monitor del sector bancario chileno

Panel interactivo con datos mensuales de los bancos en Chile, desde 1998: colocaciones, mora, provisiones, rentabilidad, financiamiento y solvencia. Permite comparar hasta cuatro bancos.

**Ver el monitor:** https://sebabecerra.github.io/monitor-bancos/

Los datos son públicos y vienen de la Comisión para el Mercado Financiero (CMF). Este sitio no es una publicación oficial de la CMF.

---

# Cómo actualizar el monitor

**Cuándo:** una vez al mes, en los primeros días. La CMF publica cada mes a fines del mes siguiente. Por ejemplo, los datos de noviembre se bajan a principios de enero.

**Dónde:** en el Mac, con la carpeta `bancos` de Dropbox. No hace falta usar la terminal.

## Paso 1. Bajar los datos y armar el archivo

1. Abre `Dropbox/bancos/notebooks/CMF_bancos.ipynb`.
2. Corre la celda **1. Conectar**. Debe decir `✓ Conectado` y `✓ La CMF responde`.
3. Corre las celdas **2 a 9**, en orden. Cada una es una fuente y dice qué bajó. La 9 arma los archivos del monitor.

Las celdas 10 a 18 (fraude, pérdidas operacionales, otros Excel, BEST, fichas, desempleo, permisos de edificación, ingresos y memorias) no las usa el monitor. Corre solo las que necesites.

Para correr todo de una vez, usa el menú **Run → Run All Cells**. Si una parte falla, las demás siguen.

Cada celda baja solo lo que falta. La celda 9 muestra hasta qué mes llegan los datos:

```
El monitor queda con datos hasta:
  Balances               2026-10
  Resultados             2026-10
  Mora                   2026-10
  Solvencia              2026-09
  Crecimiento real (UF)  2026-10

✓ Archivo listo en la carpeta
```

La última celda, **Resumen**, marca con ✓ o ⚠ cada parte.

Que la solvencia quede un mes atrás es normal: la CMF la publica más tarde.

**Revisa que haya aparecido el mes nuevo.** Si no está, la CMF todavía no lo publica: prueba en unos días y no sigas al paso 2.

## Paso 2. Subir los archivos a GitHub

1. Abre https://github.com/sebabecerra/monitor-bancos/upload/main/datos
2. Arrastra los seis archivos `.json` de `Dropbox/bancos/data/processed/monitor`.
3. Aprieta el botón verde **Commit changes**.

## Paso 3. Comprobar

Espera unos dos minutos, abre el [monitor](https://sebabecerra.github.io/monitor-bancos/) y recarga con **Cmd + Shift + R**. El texto de arriba debe mostrar el mes nuevo.

## Qué se actualiza solo y qué no

| Datos | Cómo se actualizan |
|---|---|
| Balances, resultados, mora, solvencia, UF, mora por comuna, indicadores del INE | Solos, con las celdas 2 a 9 |
| Sucursales por comuna | La CMF las publica solo en [BEST+](https://best.cmfchile.cl/datos/reportes?filtrar=sucursales), sin enlace directo. Descarga el mes, guárdalo en `bancos/data/raw/sucursales` y corre las celdas 6 y 9 |
| Crédito por sector y región | También está solo en BEST+. Va en `bancos/data/processed/clima/credito_sector_region_banco.csv.gz` |
| Memorias de los bancos | Una vez al año, desde abril. Agrega los enlaces nuevos en `codigo/memorias_enlaces.csv`, los años nuevos que tenga la CMF en `codigo/memorias_cmf_bancos.csv`, copia `memorias_cifras.csv` y `memorias_datos.csv`, que deja el notebook, a `codigo` y corre `python codigo/memorias.py` |
| Incendios (CONAF) y sequía (ARClim) | Una vez al año o menos, a mano, en `bancos/data/processed/clima` |

## Si algo falla

| Qué ves | Qué hacer |
|---|---|
| `✗` en algunos archivos o "Faltaron…" | Corre de nuevo esa celda. Sigue donde quedó |
| `HTTP 403` o "La CMF rechaza la clave" | Espera unas horas. Si sigue igual, revisa la clave en `bancos/cmf_api_key.txt` |
| "No existe la carpeta" | Abre Dropbox en el Mac y espera a que sincronice |
| Un banco nuevo aparece como "sin código" | Hay que agregarlo al código, en `CODIGO` del notebook y en `NOMBRES` de `codigo/monitor.py` |
| La página sigue con el mes anterior | Espera dos minutos y recarga con Cmd + Shift + R |
| Se subió un archivo malo | En GitHub abre `datos/panel_bancos.json`, entra a **History**, baja la versión anterior y súbela de nuevo |

La clave de la [API de la CMF](https://api.cmfchile.cl/) es gratuita y va solo en `bancos/cmf_api_key.txt`. **Nunca la subas a este repositorio.**

---

# Para cambiar el código

| Archivo | Qué hace |
|---|---|
| `index.html`, `sectores.html`, `comunas.html`, `clima.html`, `sucursales.html` | Las cinco páginas de gráficos |
| `catalogo.html`, `web/catalogo.js`, `web/catalogo.css` | El buscador de datos |
| `memorias.html`, `web/memorias.js`, `web/memorias.css` | Comparación de cifras, buscador de todos los datos de las memorias y enlaces a los PDF |
| `codigo/memorias.py`, `codigo/memorias_enlaces.csv`, `codigo/memorias_cmf.csv`, `codigo/memorias_cmf_bancos.csv`, `codigo/memorias_preguntas.csv`, `codigo/memorias_cifras.csv`, `codigo/memorias_datos.csv` | Arman `datos/memorias.json`, `datos/memorias_datos.json` y `datos/memorias_datos.csv`. `memorias_preguntas.csv` trae en español las preguntas del formulario SASB. Los enlaces se agregan a mano en `memorias_enlaces.csv`, una fila por banco y año |
| `experimental.html`, `web/red.js`, `web/red.css` | La red de bancos por cartera común. Se calcula en el navegador con `datos/sectores.json`, sin pasos extra al actualizar |
| `codigo/catalogo.py` | Las descripciones de tablas y variables. Arma `datos/catalogo.json`. Si agregas un dato al monitor, descríbelo aquí |
| `datos/cuentas.json` | Códigos de los balances y resultados de la CMF, con su nombre |
| `web/estilo.css` | Colores y diseño |
| `web/monitor.js` | Los gráficos y las tablas |
| `web/base.js` | Carga los datos y guarda los filtros |
| `datos/panel_bancos.json` | Los datos: una fila por banco y mes |
| `notebooks/CMF_bancos.ipynb` | El único notebook: una celda por fuente, también las que no están en el monitor |
| `codigo/monitor.py` | Calcula los indicadores y arma `panel_bancos.json` |
| `web/detalle.js` | Los gráficos de las otras cuatro páginas |
| `datos/sectores.json`, `comunas.json`, `clima.json`, `sucursales.json` | Los datos de esas páginas |
| `codigo/detalle.py` | Arma esos cuatro archivos con los de `bancos/data/processed/clima` |
| `codigo/mora_reporte_mensual.csv` | Mora de 2016 a 2018, y de abril y mayo de 2019, tomada del reporte mensual de la CMF. La arma la celda 4 del notebook |

El notebook usa las copias de `monitor.py`, `detalle.py`, `catalogo.py` y `siet_indicadores.csv` que están en `Dropbox/bancos/data/processed/monitor/`. Si cambias una, cambia también la otra.

**Agregar un gráfico**

1. Agrega la columna en `monitor.py` y vuelve a correr la celda 9.
2. Define el gráfico en el objeto `G` de `web/monitor.js`, y en `CMP` lo que muestra al comparar bancos.
3. Copia una tarjeta en `index.html` y cambia su `data-g` por el nombre del gráfico.

**Verlo en tu computador:** en la carpeta del repositorio, `python -m http.server`, y abre http://localhost:8000

# Cuidados al leer los datos

- El botón Nominal / Real cambia los montos y el crecimiento de toda la página. Los montos reales son el monto dividido por la UF del mes, en millones de UF.
- Comercial y consumo antes de 2004 están empalmados: es una estimación.
- La CMF cambió el plan de cuentas en enero de 2008 y en enero de 2022. Las series se empalmaron y pueden tener saltos.
- La solvencia cambia de norma en diciembre de 2020, a Basilea III.
- La holgura de capital parte en diciembre de 2021. La del sistema es un promedio propio, no un dato de la CMF.
- La mora de 90 días o más del banco con filiales parte en enero de 2016.
- Riesgo climático mide exposición, no pérdidas. CONAF anota cada incendio en la comuna donde partió.
- Los indicadores del INE (SIET-Chile) son una foto de 2024. Se usan bajo licencia [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es): citar al INE, avisar los cambios y compartir lo derivado con la misma licencia.

El detalle de cada cálculo está al final de la página, en "Cómo se calcula".

# Licencias de terceros

[D3](https://d3js.org/) (ISC) y la tipografía Source Serif 4 (SIL OFL). Sus textos están en `web/`.

Autor: [Sebastián Becerra](https://sebabecerra.github.io/)
