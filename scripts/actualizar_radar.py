import json
import os
import re
import time
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta

COL_TZ = timezone(timedelta(hours=-5))
DATA_PATH = os.path.join("data", "radar_diario.json")

# 1. API oficial de Datos Abiertos Colombia (TRM Superfinanciera - últimos 30 días)
TRM_API = "https://www.datos.gov.co/resource/32sa-8pi3.json?$order=vigenciadesde%20DESC&$limit=30"

# 1B. API oficial SDMX del Banco de la República (totoro.banrep.gov.co/sdmx/rest)
BANREP_SDMX_BASE = "https://totoro.banrep.gov.co/sdmx/rest/data/BANREP.CIE,{flow},1.0/?startPeriod={start}&dimensionAtObservation=TIME_PERIOD&detail=dataonly"
BANREP_SDMX_FLOWS = {
    "tpm": ("DF_TPM", "Tasa de Política Monetaria (TPM)", "%"),
    "uvr": ("DF_UVR", "Unidad de Valor Real (UVR)", "COP"),
    "dtf": ("DF_DTF", "DTF (90 días E.A.)", "%"),
    "tib": ("DF_TIB", "Tasa Interbancaria (TIB)", "%"),
    "colcap": ("DF_COLCAP", "Índice MSCI COLCAP", "pts"),
}

# 1C. API MCP de Croma (registros públicos y legislación de Colombia — requiere CROMA_API_KEY en entorno/Secrets)
CROMA_MCP_URL = "https://api.croma.run/mcp"

# 2. API oficial del Banco Mundial (World Bank Open Data v2 - Colombia)
WORLD_BANK_INDICATORS = {
    "crecimiento_pib": ("NY.GDP.MKTP.KD.ZG", "Crecimiento PIB anual (%)", "%"),
    "inflacion_anual_wb": ("FP.CPI.TOTL.ZG", "Inflación anual IPC (%)", "%"),
    "desempleo": ("SL.UEM.TOTL.ZS", "Tasa de desempleo (%)", "%"),
    "pib_per_capita_usd": ("NY.GDP.PCAP.CD", "PIB per cápita (USD)", "USD"),
}

# 3. Fuentes oficiales e institucionales comprobadas (Congreso, BanRep, DANE, DIAN, DNP, BID, Banco Mundial)
OFFICIAL_FEEDS = [
    ("Banco de la República", "Monetaria y Macro", "https://www.banrep.gov.co/es/rss.xml"),
    ("Congreso de la República", "Congreso y Reforma", "https://news.google.com/rss/search?q=(site:senado.gov.co+OR+site:camara.gov.co)+(%22Ley+de+Rescate%22+OR+%22reforma+tributaria%22+OR+presupuesto+OR+econom%C3%ADa)&hl=es-419&gl=CO&ceid=CO:es-419"),
    ("DANE", "Inflación y Empleo", "https://news.google.com/rss/search?q=site:dane.gov.co+(IPC+OR+inflaci%C3%B3n+OR+PIB+OR+desempleo+OR+mercado+laboral)&hl=es-419&gl=CO&ceid=CO:es-419"),
    ("DIAN", "Tributario y Recaudo", "https://news.google.com/rss/search?q=site:dian.gov.co+(recaudo+OR+renta+OR+UVT+OR+IVA+OR+tributaria)&hl=es-419&gl=CO&ceid=CO:es-419"),
    ("DNP", "Planeación y Gasto", "https://news.google.com/rss/search?q=site:dnp.gov.co+(presupuesto+OR+inversi%C3%B3n+OR+regal%C3%ADas+OR+econom%C3%ADa+OR+fiscal)&hl=es-419&gl=CO&ceid=CO:es-419"),
    ("BID", "Multilateral (BID)", "https://news.google.com/rss/search?q=site:iadb.org+Colombia+(econom%C3%ADa+OR+fiscal+OR+crecimiento+OR+productividad)&hl=es-419&gl=CO&ceid=CO:es-419"),
    ("Banco Mundial", "Multilateral (BM)", "https://news.google.com/rss/search?q=(site:bancomundial.org+OR+site:worldbank.org)+Colombia+(econom%C3%ADa+OR+crecimiento+OR+fiscal+OR+pobreza)&hl=es-419&gl=CO&ceid=CO:es-419"),
]

# 4. Feeds RSS de prensa económica complementaria
RSS_FEEDS = [
    ("Google News - Ley de Rescate", "https://news.google.com/rss/search?q=%22Ley+de+Rescate%22+OR+%22reforma+tributaria%22+Colombia&hl=es-419&gl=CO&ceid=CO:es-419"),
    ("Google News - Macro Colombia", "https://news.google.com/rss/search?q=(inflaci%C3%B3n+DANE+OR+%22Banco+de+la+Rep%C3%BAblica%22+OR+DIAN)+Colombia&hl=es-419&gl=CO&ceid=CO:es-419"),
    ("Portafolio", "https://www.portafolio.co/rss/economia"),
]

KEYWORDS_IMPACTO = {
    "Congreso y Reforma": ["rescate", "reforma tributaria", "ponencia", "plenaria", "senado", "cámara", "artículo", "proyecto de ley"],
    "Bolsillo y Clase Media": ["renta", "uvt", "salario", "salud", "iva", "remesas", "cdt", "gasolina", "soat", "inflación", "ipc"],
    "Empresas y Empleo": ["empresas", "sobretasa", "mipymes", "parafiscales", "desempleo", "mercado laboral", "ica", "productividad"],
    "Macro y BanRep": ["dólar", "trm", "banco de la república", "tasas de interés", "política monetaria", "déficit", "deuda", "regla fiscal", "pib"],
}


def fetch_url(url, timeout=15):
    if "news.google.com" in url:
        time.sleep(1.2)
    req = urllib.request.Request(url, headers={"User-Agent": "ObservatorioCiudadanoCO/2.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def obtener_trm():
    try:
        raw = fetch_url(TRM_API)
        datos = json.loads(raw)
        if not datos:
            return None, []
        actual = float(datos[0]["valor"])
        anterior = float(datos[1]["valor"]) if len(datos) > 1 else actual
        var_pct = ((actual - anterior) / anterior) * 100 if anterior else 0.0

        historico = []
        for row in reversed(datos[:30]):
            try:
                historico.append({
                    "fecha": row.get("vigenciadesde", "")[:10],
                    "valor": round(float(row["valor"]), 2),
                })
            except Exception:
                continue

        trm_info = {
            "valor": round(actual, 2),
            "variacion_dia": f"{var_pct:+.2f}%",
            "vigencia": datos[0].get("vigenciadesde", "")[:10],
            "fuente": "Superfinanciera / Datos Abiertos Colombia",
        }
        return trm_info, historico
    except Exception as e:
        print(f"Error consultando TRM: {e}")
        return None, []


def obtener_sdmx_banrep():
    hoy_str = datetime.now(COL_TZ).strftime("%Y-%m-%d")
    start_dt = (datetime.now(COL_TZ) - timedelta(days=45)).strftime("%Y-%m-%d")
    resultados = {}
    ok = False
    for key, (flow, label, unit) in BANREP_SDMX_FLOWS.items():
        try:
            url = BANREP_SDMX_BASE.format(flow=flow, start=start_dt)
            req = urllib.request.Request(
                url,
                headers={"User-Agent": "ObservatorioCiudadanoCO/2.0", "Accept": "application/xml"},
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                xml_raw = resp.read().decode("utf-8", errors="ignore")
            root = ET.fromstring(xml_raw)

            # Extraer observaciones agrupadas por cada <Series> para no mezclar variaciones con valores
            series_list = []
            for s_elem in root.iter():
                if s_elem.tag.endswith("Series"):
                    s_obs = {}
                    for obs in s_elem:
                        if obs.tag.endswith("Obs"):
                            tp = obs.attrib.get("TIME_PERIOD")
                            ov = obs.attrib.get("OBS_VALUE")
                            if tp is None or ov is None:
                                for ch in obs:
                                    if ch.tag.endswith("ObsDimension"):
                                        tp = ch.attrib.get("value")
                                    elif ch.tag.endswith("ObsValue"):
                                        ov = ch.attrib.get("value")
                            if tp and ov and tp <= hoy_str:
                                try:
                                    s_obs[tp] = float(ov)
                                except ValueError:
                                    pass
                    if s_obs:
                        series_list.append(s_obs)

            if not series_list:
                continue

            # Seleccionar la serie principal (nivel > 100 para UVR/COLCAP; tasa 0..50% para TPM/DTF/TIB)
            chosen = series_list[0]
            if key in ("uvr", "colcap"):
                high_series = [s for s in series_list if s[sorted(s.keys())[-1]] > 100]
                if high_series:
                    chosen = high_series[0]
            elif key in ("tpm", "dtf", "tib"):
                rate_series = [s for s in series_list if 0 < s[sorted(s.keys())[-1]] < 50]
                if rate_series:
                    chosen = rate_series[0]

            fechas = sorted(chosen.keys())
            ult_f = fechas[-1]
            ult_v = chosen[ult_f]
            ant_v = chosen[fechas[-2]] if len(fechas) > 1 else ult_v
            diff = ult_v - ant_v
            resultados[key] = {
                "nombre": label,
                "valor": round(ult_v, 4 if key == "uvr" else 2),
                "cambio": round(diff, 4 if key == "uvr" else 2),
                "unidad": unit,
                "fecha": ult_f,
                "fuente": "Banco de la República (API SDMX)",
            }
            ok = True
        except Exception as e:
            print(f"Error consultando BanRep SDMX ({flow}): {e}")
    return resultados, ok


def _croma_call(url, headers, payload):
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        sid = resp.headers.get("Mcp-Session-Id") or resp.headers.get("mcp-session-id")
        if sid:
            headers["Mcp-Session-Id"] = sid
        raw = resp.read().decode("utf-8", errors="ignore")
    if raw.lstrip().startswith("{"):
        return json.loads(raw)
    for line in raw.splitlines():
        if line.startswith("data:"):
            chunk = line[5:].strip()
            if chunk.startswith("{"):
                return json.loads(chunk)
    return {}


def _croma_tool(url, headers, req_id, tool_name, arguments):
    res = _croma_call(url, headers, {
        "jsonrpc": "2.0",
        "id": req_id,
        "method": "tools/call",
        "params": {"name": tool_name, "arguments": arguments},
    })
    content = res.get("result", {}).get("content", [])
    if content and isinstance(content[0], dict) and content[0].get("text"):
        return json.loads(content[0]["text"])
    return {}


def obtener_croma_mcp():
    token = (os.environ.get("CROMA_API_KEY") or "").strip()
    if not token:
        return None, "Pendiente API Key"
    if token.lower().startswith("bearer "):
        token = token[7:].strip()

    try:
        headers = {
            "User-Agent": "ObservatorioCiudadanoCO/2.0",
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
            "Authorization": f"Bearer {token}",
        }
        _croma_call(CROMA_MCP_URL, headers, {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "initialize",
            "params": {
                "protocolVersion": "2024-11-05",
                "capabilities": {},
                "clientInfo": {"name": "observatorio-radar", "version": "2.0"},
            },
        })

        out = {
            "conectado": True,
            "ultima_verificacion": datetime.now(COL_TZ).isoformat(timespec="seconds"),
            "ipc_oficial": None,
            "mercado_laboral_dane": {},
            "gaceta_congreso": [],
            "fuente": "Croma MCP (api.croma.run/mcp)",
        }

        # 1. Inflación anual oficial DANE / BanRep (serie 15270)
        try:
            ipc_res = _croma_tool(CROMA_MCP_URL, headers, 2, "banrep_series", {
                "series_code": "15270",
                "from_date": "2025-01-01",
            })
            obs = ipc_res.get("observations") or ipc_res.get("data") or ipc_res.get("results") or []
            valid_obs = [o for o in obs if o.get("value") is not None]
            if valid_obs:
                valid_obs.sort(key=lambda x: str(x.get("date") or x.get("period") or ""))
                ult = valid_obs[-1]
                out["ipc_oficial"] = {
                    "valor": round(float(ult["value"]), 2),
                    "periodo": str(ult.get("date") or ult.get("period") or "")[:7],
                    "meta_banrep": 3.0,
                    "fuente": "DANE / BanRep (Croma MCP · Serie 15270)",
                }
        except Exception as e:
            print(f"Error Croma IPC 15270: {e}")

        # 2. Mercado laboral nacional mensual (DANE GEIH)
        try:
            from_dt = (datetime.now(COL_TZ) - timedelta(days=150)).strftime("%Y-%m-01")
            lab_res = _croma_tool(CROMA_MCP_URL, headers, 3, "dane_labour_market", {
                "territory_level": "national",
                "domain": "total",
                "period_type": "monthly",
                "from_date": from_dt,
                "per_page": 60,
            })
            rows = lab_res.get("results") or []
            wanted = {
                "unemployment_rate": ("desempleo", "Tasa de Desempleo (TD)"),
                "employment_rate": ("ocupacion", "Tasa de Ocupación (TO)"),
                "participation_rate": ("participacion", "Tasa Global de Participación (TGP)"),
            }
            for code, (k, label) in wanted.items():
                matches = [r for r in rows if r.get("indicator_code") == code and r.get("value") is not None]
                if matches:
                    matches.sort(key=lambda x: str(x.get("period") or ""))
                    ult = matches[-1]
                    out["mercado_laboral_dane"][k] = {
                        "nombre": label,
                        "valor": round(float(ult["value"]), 2),
                        "periodo": str(ult.get("period") or ""),
                        "fuente": "DANE GEIH (Croma MCP)",
                        "url_oficial": ult.get("source_document_url") or "",
                    }
        except Exception as e:
            print(f"Error Croma DANE GEIH: {e}")

        # 3. Gaceta del Congreso oficial (Imprenta Nacional)
        try:
            gac_res = _croma_tool(CROMA_MCP_URL, headers, 4, "imprenta_gaceta_documents_search", {
                "query": "Ley de Rescate",
                "published_from": "2026-10-01",
                "per_page": 6,
            })
            docs = gac_res.get("results") or []
            for d in docs[:6]:
                out["gaceta_congreso"].append({
                    "gaceta": str(d.get("gaceta_number") or ""),
                    "camara": str(d.get("chamber") or "").capitalize(),
                    "fecha": str(d.get("published_at") or ""),
                    "tipo": str(d.get("kind") or "documento"),
                    "titulo": str(d.get("title") or "").strip(),
                    "resumen": str(d.get("summary") or "").strip()[:220],
                    "url": str(d.get("official_url") or ""),
                })
        except Exception as e:
            print(f"Error Croma Gaceta: {e}")

        return out, "OK"
    except Exception as e:
        print(f"Error consultando Croma MCP: {e}")
        return None, "Error auth/conexión"


def obtener_banco_mundial():
    resultados = {}
    ok = False
    for key, (code, label, unit) in WORLD_BANK_INDICATORS.items():
        try:
            url = f"https://api.worldbank.org/v2/country/COL/indicator/{code}?format=json&per_page=8"
            data = json.loads(fetch_url(url))
            if isinstance(data, list) and len(data) > 1 and isinstance(data[1], list):
                validos = [x for x in data[1] if x.get("value") is not None]
                if validos:
                    ultimo = validos[0]
                    resultados[key] = {
                        "nombre": label,
                        "valor": round(float(ultimo["value"]), 2),
                        "unidad": unit,
                        "anio": str(ultimo.get("date", "")),
                        "fuente": "Banco Mundial (API oficial)",
                    }
                    ok = True
        except Exception as e:
            print(f"Error consultando Banco Mundial ({code}): {e}")
    return resultados, ok


def clasificar_titular(texto):
    t = texto.lower()
    for categoria, palabras in KEYWORDS_IMPACTO.items():
        if any(p in t for p in palabras):
            impacto = "Alto" if categoria in ("Congreso y Reforma", "Bolsillo y Clase Media") else "Medio"
            return categoria, impacto
    return "Economía General", "Informativo"


def obtener_boletines_oficiales(max_per_source=4):
    boletines = []
    vistos = set()
    estado_fuentes = {}

    for entidad, area, url in OFFICIAL_FEEDS:
        count = 0
        try:
            xml_data = fetch_url(url)
            root = ET.fromstring(xml_data)
            for item in root.findall(".//item"):
                if count >= max_per_source:
                    break
                titulo = (item.findtext("title") or "").strip()
                link = (item.findtext("link") or "").strip()
                pub_date = (item.findtext("pubDate") or "").strip()
                # Limpiar etiquetas HTML si el RSS directo las trae
                titulo = re.sub(r"<[^>]+>", "", titulo).strip()
                if not titulo or titulo.lower() in vistos:
                    continue
                vistos.add(titulo.lower())
                boletines.append({
                    "entidad": entidad,
                    "area": area,
                    "fecha": pub_date[:16] if pub_date else datetime.now(COL_TZ).strftime("%Y-%m-%d"),
                    "titular": titulo,
                    "url": link,
                })
                count += 1
            estado_fuentes[entidad] = "OK" if count > 0 else "Sin novedades"
        except Exception as e:
            print(f"Error leyendo fuente oficial {entidad}: {e}")
            estado_fuentes[entidad] = "Error temporal"

    return boletines, estado_fuentes


def obtener_noticias(max_items=12):
    noticias = []
    vistos = set()
    for medio_default, url in RSS_FEEDS:
        try:
            xml_data = fetch_url(url)
            root = ET.fromstring(xml_data)
            for item in root.findall(".//item")[:8]:
                titulo = (item.findtext("title") or "").strip()
                link = (item.findtext("link") or "").strip()
                pub_date = (item.findtext("pubDate") or "").strip()
                source_el = item.find("source")
                medio = source_el.text.strip() if source_el is not None and source_el.text else medio_default

                if not titulo or titulo.lower() in vistos:
                    continue
                vistos.add(titulo.lower())
                categoria, impacto = clasificar_titular(titulo)
                noticias.append({
                    "fecha": pub_date[:16] if pub_date else datetime.now(COL_TZ).strftime("%Y-%m-%d"),
                    "medio": medio,
                    "titular": titulo,
                    "categoria": categoria,
                    "impacto_bolsillo": impacto,
                    "url": link,
                })
        except Exception as e:
            print(f"Error leyendo RSS {medio_default}: {e}")
    return noticias[:max_items]


def cargar_base():
    if os.path.exists(DATA_PATH):
        with open(DATA_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return {
        "ultima_actualizacion": "",
        "estado_legislativo": {
            "etapa_actual": "APROBADA EN CONGRESO — Conciliación final (21 dic 2026 · Senado 55-36, Cámara 111-42 · Gaceta 2042 · 166 artículos)",
            "proximo_hito": "Sanción presidencial y entrada en vigencia (1 ene 2027; licores 1 may 2027; Airbnb 1 jul 2027)",
            "ultimo_registro_congreso": None,
            "alertas_verificacion": [
                "APROBADA (21 dic 2026): renta personas desde 720 UVT (9%), declarar 1.040 UVT ($54,5M), 25% exenta baja a 630 UVT (tope global 1.180 UVT) y salud 4%–6,5% dep. / 12,5%–15% indep.",
                "SE CAYERON en conciliación: impuesto al patrimonio/riqueza (muere 1 ene 2027), desmonte SOAT motos, remesas (3%) y sobretasas a boletas culturales/deportivas.",
                "Empresas: renta 35% + sobretasa 40% (>=38.000 UVT), Art. 114-1 restringido a <=3 SMLMV y facultades extraordinarias 6 meses al Presidente para recortar gasto estatal."
            ],
        },
        "indicadores_macro": {
            "trm": {"valor": 0, "variacion_dia": "0.00%", "vigencia": "", "fuente": "Datos Abiertos Colombia"},
            "inflacion_anual_ipc": {"valor": 6.24, "periodo": "Último dato DANE", "meta_banrep": 3.0},
            "tasa_banrep": {"valor": 12.25, "proxima_reunion": "Diciembre 2026"},
            "uvt_vigente": 52374,
            "smlmv_vigente": 1750905,
        },
        "indicadores_multilaterales": {},
        "historico_trm_30d": [],
        "boletines_oficiales": [],
        "fuentes_verificadas": {},
        "pulso_prensa": [],
    }


def main():
    os.makedirs("data", exist_ok=True)
    estado = cargar_base()
    ahora = datetime.now(COL_TZ).isoformat(timespec="seconds")
    estado["ultima_actualizacion"] = ahora

    fuentes_status = {}

    # 1. TRM oficial (Superfinanciera / Datos Abiertos Colombia)
    trm_nueva, historico_trm = obtener_trm()
    if trm_nueva:
        estado["indicadores_macro"]["trm"] = trm_nueva
        estado["historico_trm_30d"] = historico_trm
        fuentes_status["Superfinanciera / Datos Abiertos"] = "OK"
    else:
        fuentes_status["Superfinanciera / Datos Abiertos"] = "Fallback"

    # 1B. Indicadores oficiales en vivo del Banco de la República (API SDMX)
    sdmx_data, sdmx_ok = obtener_sdmx_banrep()
    if sdmx_data:
        estado["indicadores_banrep_sdmx"] = sdmx_data
        if "tpm" in sdmx_data:
            estado["indicadores_macro"]["tasa_banrep"] = {
                "valor": sdmx_data["tpm"]["valor"],
                "fecha": sdmx_data["tpm"]["fecha"],
                "proxima_reunion": f"Vigencia {sdmx_data['tpm']['fecha']} · BanRep SDMX",
                "fuente": "Banco de la República (API SDMX)",
            }
        fuentes_status["Banco de la República (SDMX)"] = "OK"
    else:
        fuentes_status["Banco de la República (SDMX)"] = "Fallback"

    # 1C. Croma MCP (IPC oficial DANE/BanRep, Desempleo GEIH y Gaceta del Congreso)
    croma_data, croma_status = obtener_croma_mcp()
    if croma_data:
        estado["datos_croma"] = croma_data
        if croma_data.get("ipc_oficial"):
            estado["indicadores_macro"]["inflacion_anual_ipc"] = croma_data["ipc_oficial"]
        if croma_data.get("mercado_laboral_dane"):
            estado["indicadores_dane_croma"] = croma_data["mercado_laboral_dane"]
        if croma_data.get("gaceta_congreso"):
            estado["gaceta_congreso"] = croma_data["gaceta_congreso"]
    fuentes_status["Croma MCP"] = croma_status

    # 2. Indicadores macro oficiales (Banco Mundial API)
    wb_data, wb_ok = obtener_banco_mundial()
    if wb_data:
        estado["indicadores_multilaterales"] = wb_data
        fuentes_status["Banco Mundial (API)"] = "OK"
    else:
        fuentes_status["Banco Mundial (API)"] = "Fallback"

    # 3. Boletines y seguimiento directo de fuentes oficiales
    boletines, estado_of = obtener_boletines_oficiales(max_per_source=4)
    if boletines:
        estado["boletines_oficiales"] = boletines
        # Actualizar automáticamente el último registro oficial del Congreso si existe
        congreso_items = [b for b in boletines if b.get("entidad") == "Congreso de la República"]
        if congreso_items:
            estado.setdefault("estado_legislativo", {})["ultimo_registro_congreso"] = {
                "titular": congreso_items[0]["titular"],
                "fecha": congreso_items[0]["fecha"],
                "url": congreso_items[0]["url"],
                "fuente": "Congreso de la República (senado.gov.co / camara.gov.co)",
            }
    fuentes_status.update(estado_of)
    estado["fuentes_verificadas"] = fuentes_status

    # 4. Prensa económica complementaria
    noticias = obtener_noticias()
    if noticias:
        estado["pulso_prensa"] = noticias

    with open(DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(estado, f, ensure_ascii=False, indent=2)
    print(f"Radar oficial actualizado correctamente: {ahora} | Boletines oficiales: {len(boletines)} | Fuentes: {len(fuentes_status)}")


if __name__ == "__main__":
    main()
