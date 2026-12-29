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
2. Corre la celda **1 · Cargar el código**. Debe decir `✓ Código cargado`.
3. Corre la celda **2 · Conectar**. Debe decir `✓ Conectado`.
4. Corre la celda **⭐ Actualizar el monitor**.

La celda ⭐ baja solo lo que falta. Al final muestra hasta qué mes llegan los datos:

```
El monitor queda con datos hasta:
  Balances               2026-10
  Resultados             2026-10
  Mora                   2026-10
  Solvencia              2026-09
  Crecimiento real (UF)  2026-10

✓ Archivo listo para subir a GitHub
```

Que la solvencia quede un mes atrás es normal: la CMF la publica más tarde.

**Revisa que haya aparecido el mes nuevo.** Si no está, la CMF todavía no lo publica: prueba en unos días y no sigas al paso 2.

## Paso 2. Subir el archivo a GitHub

1. Abre https://github.com/sebabecerra/monitor-bancos/upload/main/datos
2. Arrastra el archivo `Dropbox/bancos/data/processed/monitor/panel_bancos.json`.
3. Aprieta el botón verde **Commit changes**.

## Paso 3. Comprobar

Espera unos dos minutos, abre el [monitor](https://sebabecerra.github.io/monitor-bancos/) y recarga con **Cmd + Shift + R**. El texto de arriba debe mostrar el mes nuevo.

**Crédito por sector y mora por comuna no se actualizan con la celda ⭐.** Hay que bajar los archivos nuevos de la CMF a `bancos/data/processed/clima`, correr `python codigo/detalle.py` y subir `datos/sectores.json` y `datos/comunas.json`.

## Si algo falla

| Qué ves | Qué hacer |
|---|---|
| `✗` en algunos archivos o "Faltaron…" | Corre de nuevo la celda ⭐. Sigue donde quedó |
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
| `index.html`, `sectores.html`, `comunas.html` | Las tres páginas |
| `web/estilo.css` | Colores y diseño |
| `web/monitor.js` | Los gráficos y las tablas |
| `web/base.js` | Carga los datos y guarda los filtros |
| `datos/panel_bancos.json` | Los datos: una fila por banco y mes |
| `notebooks/CMF_bancos.ipynb` | Descarga los datos de la CMF |
| `codigo/monitor.py` | Calcula los indicadores y arma `panel_bancos.json` |
| `web/detalle.js` | Crédito por sector y región, y mora por comuna |
| `datos/sectores.json`, `datos/comunas.json` | Los datos de esas dos páginas |
| `codigo/detalle.py` | Arma esos dos archivos con los de `bancos/data/processed/clima` |
| `codigo/mora_abr_may_2019.csv` | Mora de abril y mayo de 2019, tomada del reporte mensual de la CMF |

El notebook usa la copia de `monitor.py` que está en `Dropbox/bancos/data/processed/monitor/`. Si cambias una, cambia también la otra.

**Agregar un gráfico**

1. Agrega la columna en `monitor.py` y vuelve a correr la celda ⭐.
2. Define el gráfico en el objeto `G` de `web/monitor.js`, y en `CMP` lo que muestra al comparar bancos.
3. Copia una tarjeta en `index.html` y cambia su `data-g` por el nombre del gráfico.

**Verlo en tu computador:** en la carpeta del repositorio, `python -m http.server`, y abre http://localhost:8000

# Cuidados al leer los datos

- El botón Nominal / Real cambia los montos y el crecimiento de toda la página. Los montos reales son el monto dividido por la UF del mes, en millones de UF.
- Comercial y consumo antes de 2004 están empalmados: es una estimación.
- La CMF cambió el plan de cuentas en enero de 2008 y en enero de 2022. Las series se empalmaron y pueden tener saltos.
- La solvencia cambia de norma en diciembre de 2020, a Basilea III.
- La holgura de capital parte en diciembre de 2021. La del sistema es un promedio propio, no un dato de la CMF.
- La mora de 90 días o más del banco con filiales parte en enero de 2019.

El detalle de cada cálculo está al final de la página, en "Cómo se calcula".

# Licencias de terceros

[D3](https://d3js.org/) (ISC) y la tipografía Source Serif 4 (SIL OFL). Sus textos están en `web/`.

Autor: [Sebastián Becerra](https://sebabecerra.github.io/)
