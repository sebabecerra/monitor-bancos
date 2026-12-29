"""Arma panel_bancos.json para el monitor del sector bancario.
Entradas (carpeta bancos/data): raw/balances, raw/resultados, sus *_mensual y raw/estados_zip.
Montos en millones de pesos nominales. Un registro por institución y mes desde 1998.
Todo es consolidado (banco con sus filiales): balances b1, resultados r1 e información complementaria c1."""
import json, re, sys, zipfile
from pathlib import Path
import pandas as pd
# Uso: python monitor.py [carpeta data] [archivo de salida]. Sin argumentos usa Dropbox/bancos/data.
D = Path(sys.argv[1] if len(sys.argv) > 1 else Path.home()/"Library/CloudStorage/Dropbox/bancos/data").expanduser().resolve()
AQUI = Path(__file__).resolve().parent
WEB = AQUI.parent/"datos"                       # carpeta de datos de la página, si se corre dentro del repositorio
SALIDA = Path(sys.argv[2]) if len(sys.argv) > 2 else (WEB if WEB.is_dir() else AQUI)/"panel_bancos.json"
NOMBRES = {"001":"Banco de Chile","009":"Internacional","012":"BancoEstado","014":"Scotiabank","016":"BCI","017":"Banco do Brasil","027":"CorpBanca","028":"BICE","031":"HSBC","037":"Santander","039":"Itaú","041":"JP Morgan","043":"Nación Argentina","045":"Tokyo-Mitsubishi","049":"Security","051":"Falabella","052":"Deutsche","053":"Ripley","054":"Rabobank","055":"Consorcio","056":"Penta","057":"Paris","058":"DNB","059":"BTG Pactual","060":"China Construction","061":"Bank of China","062":"Tanner","504":"BBVA","063":"Tenpo","999":"Sistema bancario"}
# cuenta hasta 2021 (millones) y desde 2022 (pesos)
BAL = {"activos":("1000000","100000000"),"coloc":("5100000","500000000"),"com":("1302000","145000000"),"viv":("1304000","146000000"),"con":("1305000","148000000"),"vista":("2100000","241000000"),"plazo":("2200000","242000000"),"bonos":("2400000","245000000"),"patr":("3000000","300000000"),"prov":("1309000","149000000"),"coloc_ca":(None,"505000000"),"comex":("1302200","145400200")}
BAL.update({"cuo":("1305100","148000100"),"tar":("1305400","148000300")})
BAL.update({"p_com":(("1309001","1309100"),"149500100"),"p_viv":(("1309002","1309200"),"149600100"),"p_con":(("1309003","1309300"),"149700100")})   # provisiones por cartera; el código cambió en 2011
BAL.update({"a_com":("2700411","274000100"),"a_viv":("2700412","274000200"),"a_con":("2700413","274000300")})   # provisiones adicionales guardadas, por cartera, desde 2011
RES = {"gprov":("4500000","470000000"),"util":("5010000","590000000"),"ing":("5005000","550000000"),"gas":(None,"560000000"),"ion":("5006000",None),"rop":("5007000",None),"comi":("5004000","530000000"),"imp":("4800000","480000000"),"adic":(("4650212","4500700"),"472200100"),"det":("4630000","468000000"),"int1":("4100000","411000000"),"int2":(None,"415000000"),"net1":("5003000","520000000"),"net2":(None,"525000000")}
# Mora de 90 días o más: código hasta 2021 y desde 2022, archivo c1 (consolidado)
MORA = {"m_tot":("8910000","857000000"),"m_com":("8913000","857200000"),"m_viv":("8914000","857300000"),"m_con":("8915000","857400000")}
# Lo mismo para el banco solo, sin filiales (archivo c2), en pesos en todos los años. En 2008 se medía distinto.
SOLO = {"s_tot":("9910000","857000000"),"s_con":("9915000","857400000")}

def leer(prod, raiz, mapa):
    out = {}
    archivos = [f for y in range(2008, 2100) for f in (D/"raw"/prod/str(y)).glob("*.json")] + list((D/"raw"/f"{prod}_mensual").rglob("*.json"))
    for f in archivos:
        for x in json.loads(f.read_bytes())[raiz]:
            y, m, b = int(x["Anho"]), int(x["Mes"]), str(x["CodigoInstitucion"]).zfill(3)
            if b in ("900","970","980"): continue
            i = int(y >= 2022)
            c = x["CodigoCuenta"]
            if c in inv[prod][i]:
                v = float(x["MonedaTotal"].replace(".","").replace(",",".")) / (1e6 if i else 1)
                out.setdefault((b, pd.Period(year=y, month=m, freq="M")), {})[inv[prod][i][c]] = v
    return pd.DataFrame.from_dict(out, orient="index").reindex(columns=list(mapa))
def invertir(mapa, i):
    return {c: k for k, v in mapa.items() if v[i] for c in (v[i] if isinstance(v[i], tuple) else (v[i],))}
inv = {"balances": [invertir(BAL, i) for i in (0, 1)], "resultados": [invertir(RES, i) for i in (0, 1)]}
bal, res = leer("balances","CodigosBalances",BAL), leer("resultados","CodigosEstadosDeResultado",RES)

# 1998 a 2007: plan de cuentas antiguo, sin totales y en miles de pesos. Se suman las cuentas de cada concepto.
# Comprobación: en el sistema, activos - pasivos y patrimonio = utilidad del año, todos los meses.
VIEJO = {
 "com": "1105 1110 1125 1130 1135 1140 1205 1220 1225 1235 1248 1305 1315 1350 1401 1418 1421", "viv": "1245 1246 1247 1310 1416",
 "con": "1115 1210 1411", "interb": "1120 1215", "comex": "1125 1130 1220 1225", "vencida": "1401 1411 1416 1418 1421",
 "vista": "3005 3010 3015", "plazo": "3020 3025 3030 3035 3065", "bonos": "3075 3305 3310 3315 4190", "provs": "4205 4207", "gp": "6110"}
VIEJO = {k: set(v.split()) for k, v in VIEJO.items()}
def antiguos():
    cta = {}
    for prod, raiz in (("balances","CodigosBalances"),("resultados","CodigosEstadosDeResultado")):
        for y in range(1998, 2008):
            for f in (D/"raw"/prod/str(y)).glob("*.json"):
                if f.stem in ("900","970","980"): continue
                for x in json.loads(f.read_bytes())[raiz]:
                    c = x["CodigoCuenta"].ljust(10, "0")
                    if c.endswith("000000") and x["MonedaTotal"] not in (None, "null", ""):   # el resto son subcuentas ya incluidas
                        cta.setdefault((f.stem, pd.Period(year=y, month=int(x["Mes"]), freq="M")), {})[c[:4]] = float(x["MonedaTotal"].replace(",", "."))/1e3
    out = {}
    for k, v in cta.items():
        s = lambda *p: sum(m for c, m in v.items() if c.startswith(p))
        g = {n: sum(v.get(c, 0) for c in cs) for n, cs in VIEJO.items()}
        util = s("7","8") - s("5","6")
        ganados, pagados = s("71","72","73","74"), s("51","52","53","54")
        # activos sin contingentes, sin operaciones a futuro ni cuentas de conversión por ambos lados, y netos de provisiones
        act = s("1","2") - s("16") - min(s("2127"), s("4127")) - min(s("25"), s("45")) - s("42")
        out[k] = {"activos": act, "coloc": g["com"]+g["viv"]+g["con"]+g["interb"], "com": g["com"], "viv": g["viv"], "con": g["con"], "comex": g["comex"],
                  "vista": g["vista"], "plazo": g["plazo"], "bonos": g["bonos"], "prov": -g["provs"], "patr": s("43","44") + util, "util": util,
                  "int1": ganados, "net1": ganados - pagados, "gprov": -g["gp"], "vencida": g["vencida"], "cc": v.get("1105", 0)}
    return pd.DataFrame.from_dict(out, orient="index")
mora = {}
for z in sorted((D/"raw"/"estados_zip").rglob("*.zip")):
    y, m = int(z.stem[:4]), int(z.stem[4:])
    with zipfile.ZipFile(z) as f:
        for n in f.namelist():
            r = re.search(r"(?:^|/)c([12])(\d{6})(\d{3})\.txt$", n, re.I)
            tipo = r[1] if r else ""
            if not r: continue
            v = dict(l.split("\t")[:2] for l in f.read(n).decode("latin-1").splitlines()[1:] if "\t" in l)
            div = 1e6 if y >= 2022 or tipo == "2" else 1
            for k, c in (MORA if tipo == "1" else SOLO if y > 2008 else {"vencida": ("9910000",)*2}).items():
                if c[y >= 2022] in v:
                    mora.setdefault((r[3], pd.Period(year=y, month=m, freq="M")), {})[k] = float(v[c[y >= 2022]].strip().replace(",", "."))/div
nuevo = bal.join(res, how="outer")
nuevo = nuevo[nuevo.index.get_level_values(1) >= pd.Period("2008-01", "M")]

def empalme_2004(v):
    """En enero de 2004 los deudores en cuentas corrientes (1105), que estaban en comercial, se reparten entre comercial y consumo.
    Hacia atrás se pasa a consumo la misma parte de esa cuenta. El total no cambia. La parte de cada banco se estima con
    el salto de su cartera de consumo en ese mes, descontado su crecimiento normal; si el banco ya no existía, se usa la del sistema."""
    dic, ene, jun = (pd.Period(x, "M") for x in ("2003-12", "2004-01", "2004-06"))
    def parte(b):
        try: c0, c1, c6, cc = v.con[(b, dic)], v.con[(b, ene)], v.con[(b, jun)], v.cc[(b, dic)]
        except KeyError: return None
        if cc <= 0 or c1 <= 0: return 0.0
        mensual = min(max((c6/c1)**(1/5) - 1, -.03), .03) if c6 > 0 else 0
        return min(max((c1 - c0*(1 + mensual))/cc, 0), 1)
    sistema = parte("999")
    per = v.index.get_level_values(1); antes = per < ene
    pasa = pd.Series(0.0, v.index)
    for b in v.index.get_level_values(0).unique():
        if b != "999":
            p = parte(b); m = antes & (v.index.get_level_values(0) == b)
            pasa[m] = v.cc[m].fillna(0)*(sistema if p is None else p)
    suma = pasa.groupby(level=1).sum()
    m = antes & (v.index.get_level_values(0) == "999"); pasa[m] = suma.reindex(per[m]).values
    pasa = pasa.clip(upper=v.com.clip(lower=0))
    v["com"], v["con"] = v.com - pasa, v.con + pasa
    return v.drop(columns="cc")
t = pd.concat([empalme_2004(antiguos()), nuevo])
mo = pd.DataFrame.from_dict(mora, orient="index")
t = t.join(mo.drop(columns="vencida"), how="left")
t["vencida"] = t.vencida.fillna(mo.vencida)
for c in (*MORA, *SOLO): t[c] = t[c] if c in t else float("nan")
# De 2016 a 2018, y en abril y mayo de 2019, el ZIP viene sin mora consolidada. Se usa el índice por cartera (%) del
# Reporte Mensual de Información Financiera del Sistema Bancario de la CMF, hoja "Mora y Deteriorada".
for x in pd.read_csv(AQUI/"mora_reporte_mensual.csv", dtype={"banco": str}).itertuples():
    k = (x.banco, pd.Period(x.fecha, "M"))
    if k in t.index and pd.isna(t.loc[k, "m_tot"]):
        for m, base, pct in (("m_tot","coloc",x.total),("m_com","com",x.comercial),("m_viv","viv",x.vivienda),("m_con","con",x.consumo)):
            t.loc[k, m] = pct/100*t.loc[k, base]
# Solvencia: solvencia.csv lo arma capital() en el notebook. Hasta nov. 2020 viene de la API; después, de los Excel de Basilea III.
SOLV = {"IAC": "iac", "Nivel1_APR": "t1", "CET1_APR": "cet1", "CET1_activos": "cet1_act",
        "Holgura": "holg", "CB_min": "ho_min", "CB_cargos": "ho_car", "CB_colchones": "ho_col"}   # desde dic. 2021, % de los activos ponderados por riesgo
f = D/"processed"/"capital"/"solvencia.csv"
if f.exists():
    c = pd.read_csv(f, dtype={"Banco": str})
    c.index = pd.MultiIndex.from_arrays([c.Banco, pd.PeriodIndex(c.Anho.astype(str)+"-"+c.Mes.astype(str).str.zfill(2), freq="M")], names=["banco","per"])
    t.index.names = ["banco","per"]
    t = t.join(c.reindex(columns=list(SOLV)).rename(columns=SOLV), how="left")
for c in SOLV.values(): t[c] = t[c] if c in t else float("nan")
t.index.names = ["banco","per"]
# UF del último día de cada mes: su variación en 12 meses convierte el crecimiento nominal en real
f = D/"processed"/"indicadores"/"uf.csv"
UF = pd.read_csv(f).assign(per=lambda x: pd.PeriodIndex(x.Fecha, freq="M")).sort_values("Fecha").groupby("per").Valor.last() if f.exists() else pd.Series(dtype=float, index=pd.PeriodIndex([], freq="M"))
filas = []
for b, g in t.groupby(level=0):
    g = g.droplevel(0)
    g = g.reindex(pd.period_range(g.index.min(), g.index.max(), freq="M"))
    g["intg"] = g.int1 + g.int2.fillna(0)                  # intereses y reajustes ganados
    g["intn"] = g.net1 + g.net2.fillna(0)                  # ingreso neto
    g["coloc_ca"] = g.coloc_ca.fillna(g.coloc)            # antes de 2022 solo hay colocaciones totales
    g["gas"] = g.gas.fillna(g.rop - g.ion)                 # hasta 2021 el gasto sale por diferencia
    # provisiones adicionales: hasta 2010 estaban en otros gastos operacionales; desde 2011, en provisiones
    hay = g.gas.notna()
    g["adic"], g["det"] = g.adic.fillna(0).where(hay), g.det.fillna(0).where(hay)
    pre = pd.Series(g.index.year < 2011, g.index)
    g["pcli"] = g.gprov - g.adic.where(~pre, 0)
    g["gast"] = g.gas - g.det - g.adic.where(pre, 0)
    for c in ("pcli","adic","gast","det","util","comi","imp","ing","gas","intg","intn","gprov"):                       # acumulado del año -> suma móvil de 12 meses
        mes = g[c].where(g.index.month == 1, g[c] - g[c].shift(1))
        g[c+"12"] = mes.rolling(12, min_periods=12).sum()
        g[c+"R"] = (mes/UF.reindex(g.index)).rolling(12, min_periods=12).sum()   # lo mismo en millones de UF: cada mes dividido por su UF
    r = pd.DataFrame(index=g.index)
    for c in ("activos","coloc","com","viv","con","vista","plazo","bonos","patr"): r[c] = g[c].round(0)
    r["util12"] = g.util12.round(0)
    for c in ("activos","coloc","com","viv","con","util12"):
        base = g[c].shift(12)
        r["g_"+c] = ((g[c]/base - 1)*100).where(base > 0).round(2)
    # comparaciones de 12 meses que cruzan un cambio de definición: no se muestran
    r.loc[r.index.year == 2008, "g_activos"] = None                                 # cambia la norma contable
    uf = UF.reindex(r.index); uf12 = uf/UF.reindex(r.index - 12).values
    r["uf"] = uf.round(2)                                   # monto real = monto / uf, en millones de UF
    r["r_util12"] = ((g.utilR/g.utilR.shift(12) - 1)*100).where(g.utilR.shift(12) > 0).round(2)
    r["R_util12"] = g.utilR.round(3)
    for c in ("coloc","com","viv","con","activos"): r["r_"+c] = (((1 + r["g_"+c].astype(float)/100)/uf12 - 1)*100).round(2)
    prom = lambda c: g[c].rolling(13, min_periods=13).mean()
    r["roe"] = (g.util12/prom("patr")*100).round(2)
    r["roa"] = (g.util12/prom("activos")*100).round(3)
    r["efic"] = (-g.gas12/g.ing12*100).where(g.ing12 > 0).round(2)
    r["mi_ing"] = (g.intg12/prom("activos")*100).round(2)
    r["mi_net"] = (g.intn12/prom("activos")*100).round(2)
    r["mi_gas"] = ((g.intg12 - g.intn12)/prom("activos")*100).round(2)
    com0 = g.com.shift(12)
    r["inc_comex"] = ((g.comex.fillna(0) - g.comex.fillna(0).shift(12))/com0*100).where(com0 > 0).round(2)
    r["inc_resto"] = (((g.com - g.comex.fillna(0)) - (g.com - g.comex.fillna(0)).shift(12))/com0*100).where(com0 > 0).round(2)
    r["roe_prom"] = round(r.roe[r.index >= pd.Period("2010-01", "M")].mean(), 2)
    r["prov"] = (-g["prov"]/g.coloc*100).where(g.coloc > 0).round(2)
    r["apal"] = (g.patr/g.activos*100).round(2)
    r["mora"] = (g.m_tot/g.coloc_ca*100).where(g.coloc_ca > 0).round(2)
    for c in ("com","viv","con"): r["mora_"+c] = (g["m_"+c]/g[c]*100).where(g[c] > 0).round(2)
    r["mora_solo"] = (g.s_tot/g.coloc_ca*100).where(g.coloc_ca > 0).round(2)   # sin filiales, sobre colocaciones con filiales: queda bajo la real
    r["vencida"] = (g.vencida/g.coloc*100).where(g.coloc > 0).round(2)              # medida antigua: solo la parte vencida
    r["solo_con"] = (g.s_con/g.con*100).where(g.con > 0).round(2)
    for c in ("com","viv","con"): r["prov_"+c] = (-g["p_"+c]/g[c]*100).where(g[c] > 0).round(2)
    r["gprov"] = (-g.gprov12/prom("coloc")*100).where(prom("coloc") > 0).round(2)
    # qué explica la utilidad: cada parte de 12 meses sobre los activos promedio. Suman el ROA
    hay = g.ing12.notna() & g.gprov12.notna()
    partes = {"ut_int": g.intn12, "ut_com": g.comi12, "ut_gas": g.gas12, "ut_prov": g.gprov12, "ut_imp": g.imp12}
    partes["ut_otro"] = g.util12 - sum(partes.values())
    for c, v in partes.items(): r[c] = (v/prom("activos")*100).where(hay).round(3)
    # por qué cambió la utilidad: cada parte de 12 meses menos la de un año antes, miles de millones. Suman el cambio de la utilidad
    dif = lambda x: (x - x.shift(12))/1e3
    cam = {"ca_ing": dif(g.ing12), "ca_gas": dif(g.gast12), "ca_det": dif(g.det12), "ca_cli": dif(g.pcli12), "ca_adi": dif(g.adic12)}
    cam["ca_otro"] = dif(g.util12) - sum(cam.values())
    ok = cam["ca_otro"].notna()
    for c, v in cam.items(): r[c] = v.where(ok).round(2)
    r["ca_util"] = dif(g.util12).where(ok).round(2)
    difUF = lambda x: x - x.shift(12)
    camR = {"R_ca_"+k: difUF(g[v]) for k, v in (("ing","ingR"),("gas","gastR"),("det","detR"),("cli","pcliR"),("adi","adicR"))}
    camR["R_ca_otro"] = difUF(g.utilR) - sum(camR.values()); camR["R_ca_util"] = difUF(g.utilR)
    for c, v in camR.items(): r[c] = v.where(ok).round(3)
    d11 = r.index >= pd.Period("2011-01","M")   # provisiones adicionales: % de cada cartera y del total
    for c in ("com","viv","con"): r["adi_"+c] = (g["a_"+c].fillna(0)/g[c]*100).where((g[c] > 0) & d11).round(3)
    r["adi_tot"] = ((g.a_com.fillna(0)+g.a_viv.fillna(0)+g.a_con.fillna(0))/g.coloc_ca*100).where((g.coloc_ca > 0) & d11).round(3)
    con0 = g.con.shift(12)
    for c in ("cuo","tar"): r["inc_"+c] = ((g[c].fillna(0) - g[c].fillna(0).shift(12))/con0*100).where((con0 > 0) & (r.index >= pd.Period("2009-01","M"))).round(2)
    r["inc_ocon"] = (r.g_con - r.inc_cuo - r.inc_tar).round(2)
    # aportes al crecimiento real
    ap = lambda x, base: ((x.fillna(0)/uf12 - x.fillna(0).shift(12))/base*100)
    r["R_inc_comex"] = ap(g.comex, com0).where(com0 > 0).round(2); r["R_inc_resto"] = (r.r_com - r.R_inc_comex).round(2)
    for c in ("cuo","tar"): r["R_inc_"+c] = ap(g[c], con0).where(r["inc_"+c].notna()).round(2)
    r["R_inc_ocon"] = (r.r_con - r.R_inc_cuo - r.R_inc_tar).round(2)
    for c in ("com","viv","con"): r["cob_"+c] = (-g["p_"+c]/g["m_"+c]*100).where(g["m_"+c] > 0).round(1)
    for c in SOLV.values(): r[c] = g[c].round(2)
    r["iac_u"] = g.iac.ffill(limit=3).round(2)              # último dato: la solvencia sale uno o dos meses después que el resto
    r["holg_u"] = g.holg.ffill(limit=3).round(2)
    r["cobertura"] = (-g["prov"]/g.m_tot*100).where(g.m_tot > 0).round(1)
    r["d_mora"] = (r.mora - r.mora.shift(12)).round(2)
    r["d_roe"] = (r.roe - r.roe.shift(12)).round(2)
    r["d_efic"] = (r.efic - r.efic.shift(12)).round(2)
    r.insert(0,"banco",b); r.insert(1,"nombre",NOMBRES.get(b,b)); r.insert(0,"fecha",[str(p) for p in r.index])
    filas.append(r[r.fecha >= "1998-01"])
p = pd.concat(filas, ignore_index=True)
p = p[p.activos.notna()].replace([float("inf"), float("-inf")], float("nan"))
tot = p[p.banco=="999"].set_index("fecha")
p["cuota"] = (p.coloc/p.fecha.map(tot.coloc)*100).round(2)
if __name__ == "__main__":
    rows = [{k:(None if pd.isna(v) else (int(v) if isinstance(v,float) and v.is_integer() else v)) for k,v in f.items()} for f in p.to_dict("records")]
    meta = {"fuente": "CMF, estados financieros mensuales de bancos (API y archivos ZIP)", "unidad": "Millones de pesos nominales y porcentajes"}
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(json.dumps({"meta": meta, "rows": rows}, ensure_ascii=False, allow_nan=False, separators=(",", ":")), encoding="utf-8")
    print(len(rows), p.fecha.min(), p.fecha.max())
