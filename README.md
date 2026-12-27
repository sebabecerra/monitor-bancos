# Monitor del sector bancario chileno

Panel interactivo con datos mensuales de los bancos en Chile, desde 1998: colocaciones, mora, provisiones, rentabilidad, márgenes y financiamiento.

**Ver el monitor:** https://sebabecerra.github.io/monitor-bancos/

Los datos son públicos y vienen de la Comisión para el Mercado Financiero (CMF). Este sitio no es una publicación oficial de la CMF.

## Qué hay en cada carpeta

| Carpeta | Contenido |
|---|---|
| `index.html` | La página del monitor |
| `web/` | Diseño (`estilo.css`), gráficos (`monitor.js`) y carga de datos (`base.js`) |
| `datos/panel_bancos.json` | Los datos del monitor: una fila por banco y mes |
| `notebooks/CMF_bancos.ipynb` | Descarga los datos desde la CMF, en Mac o en Colab |
| `codigo/monitor.py` | Calcula los indicadores y arma `panel_bancos.json` |
| `codigo/mora_abr_may_2019.csv` | Mora de abril y mayo de 2019, tomada del reporte mensual de la CMF |

## Cómo actualizarlo cada mes

1. Corre `notebooks/CMF_bancos.ipynb`: las celdas 1 a 5 y la 8 (mora). La 5 baja la solvencia.
2. Arma los datos:

   ```
   pip install -r requirements.txt
   python codigo/monitor.py
   ```

   Lee `Dropbox/bancos/data`. Para usar otra carpeta: `python codigo/monitor.py /ruta/a/bancos/data`.
3. Sube el cambio:

   ```
   git add datos/panel_bancos.json
   git commit -m "Actualiza datos"
   git push
   ```

La descarga necesita una clave gratuita de la [API de la CMF](https://api.cmfchile.cl/), guardada en `bancos/cmf_api_key.txt`. **La clave no va en este repositorio.**

## Cómo agregar un gráfico

1. Agrega la columna en `codigo/monitor.py` y vuelve a correrlo.
2. Define el gráfico en el objeto `G` de `web/monitor.js`, y en `CMP` lo que muestra al comparar bancos.
3. Copia una tarjeta en `index.html` y cambia su `data-g` por el nombre del gráfico.

Para verlo en tu computador: `python -m http.server` y abre http://localhost:8000.

## Cuidados al leer los datos

- Los montos son nominales, sin descontar inflación.
- La CMF cambió el plan de cuentas en enero de 2008 y en enero de 2022. Las series se empalmaron y pueden tener saltos.
- La mora de 90 días o más del banco con filiales existe desde enero de 2019.

El detalle de cada cálculo está al final de la página, en "Cómo se calcula".

## Licencias de terceros

[D3](https://d3js.org/) (ISC) y la tipografía Source Serif 4 (SIL OFL). Sus textos están en `web/`.

Autor: [Sebastián Becerra](https://sebabecerra.github.io/)
