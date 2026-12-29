"""Arma memorias.json, los datos de la página Memorias: el enlace a la memoria de cada banco y las cifras que publica la CMF de esas memorias.
Usa memorias_enlaces.csv (a mano: una fila por banco y año), memorias_cmf.csv (empresas controladoras con ficha en la CMF) y memorias_cifras.csv (lo deja la celda Memorias del notebook en data/processed/cmf_extra).
Uso: python memorias.py [carpeta de salida] [memorias_cifras.csv]. Sin argumentos usa datos/ y el archivo del repositorio."""
import csv, json, sys
from pathlib import Path
AQUI = Path(__file__).resolve().parent
S = Path(sys.argv[1]) if len(sys.argv) > 1 else AQUI.parent/"datos"
C = Path(sys.argv[2]) if len(sys.argv) > 2 else AQUI/"memorias_cifras.csv"
leer = lambda p: list(csv.DictReader(open(p, encoding="utf-8")))

bancos = {}
for f in leer(AQUI/"memorias_enlaces.csv"):
    b = bancos.setdefault(f["codigo"], dict(codigo=f["codigo"], nombre=f["banco"], pagina=f["pagina_del_banco"], enlaces={}, cifras={}))
    if f["enlace"]:
        b["enlaces"][f["ano"]] = f["enlace"]
for f in leer(AQUI/"memorias_cmf.csv"):
    bancos[f["codigo"]]["cmf"] = dict(empresa=f["empresa"], desde=f["desde"], enlace=f"https://www.cmfchile.cl/institucional/mercados/entidad.php?mercado=V&rut={f['rut']}&tipoentidad=RVEMI&vig=VI&control=svs&pestania=49")
for f in leer(C):
    if f["codigo"] not in bancos: sys.exit(f"Falta el banco {f['codigo']} en memorias_enlaces.csv")
    bancos[f["codigo"]]["cifras"][f["mes"][:4]] = {k: float(v) if v else None for k, v in f.items() if k not in ("mes", "codigo")}
cifras = max(a for b in bancos.values() for a in b["cifras"])
(S/"memorias.json").write_text(json.dumps(dict(ano_cifras=cifras, bancos=sorted(bancos.values(), key=lambda b: b["nombre"].lower())), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"✓ memorias.json: {sum(len(b['enlaces']) for b in bancos.values())} memorias de {sum(bool(b['enlaces']) for b in bancos.values())} bancos, y cifras de {cifras} para {sum(cifras in b['cifras'] for b in bancos.values())}")
