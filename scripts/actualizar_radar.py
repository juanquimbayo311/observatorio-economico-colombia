import json
import os
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta

COL_TZ = timezone(timedelta(hours=-5))
DATA_PATH = os.path.join("data", "radar_diario.json")

# API oficial de Datos Abiertos Colombia (TRM Superfinanciera)
TRM_API = "https://www.datos.gov.co/resource/32sa-8pi3.json?$order=vigenciadesde%20DESC&$limit=2"

# Feeds RSS económicos (puedes agregar o quitar medios)
RSS_FEEDS = [
    ("Google News - Ley de Rescate", "https://news.google.com/rss/search?q=%22Ley+de+Rescate%22+OR+%22reforma+tributaria%22+Colombia&hl=es-419&gl=CO&ceid=CO:es-419"),
    ("Google News - Macro Colombia", "https://news.google.com/rss/search?q=(inflaci%C3%B3n+DANE+OR+%22Banco+de+la+Rep%C3%BAblica%22+OR+DIAN)+Colombia&hl=es-419&gl=CO&ceid=CO:es-419"),
    ("Portafolio", "https://www.portafolio.co/rss/economia"),
]

KEYWORDS_IMPACTO = {
    "Congreso y Reforma": ["rescate", "reforma tributaria", "ponencia", "plenaria", "senado", "cámara", "artículo"],
    "Bolsillo y Clase Media": ["renta", "uvt", "salario", "salud", "iva", "remesas", "cdt", "gasolina", "soat", "inflación"],
    "Empresas y Empleo": ["empresas", "sobretasa", "mipymes", "parafiscales", "ruge", "simple", "desempleo", "ica"],
    "Macro y BanRep": ["dólar", "trm", "banco de la república", "tasas de interés", "déficit", "deuda", "regla fiscal", "tes"],
}

def fetch_url(url, timeout=15):
    req = urllib.request.Request(url, headers={"User-Agent": "ObservatorioCiudadanoCO/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")

def obtener_trm():
    try:
        raw = fetch_url(TRM_API)
        datos = json.loads(raw)
        if not datos:
            return None
        actual = float(datos[0]["valor"])
        anterior = float(datos[1]["valor"]) if len(datos) > 1 else actual
        var_pct = ((actual - anterior) / anterior) * 100 if anterior else 0.0
        return {
            "valor": round(actual, 2),
            "variacion_dia": f"{var_pct:+.2f}%",
            "vigencia": datos[0].get("vigenciadesde", "")[:10],
            "fuente": "Superfinanciera / Datos Abiertos Colombia"
        }
    except Exception as e:
        print(f"Error consultando TRM: {e}")
        return None

def clasificar_titular(texto):
    t = texto.lower()
    for categoria, palabras in KEYWORDS_IMPACTO.items():
        if any(p in t for p in palabras):
            impacto = "Alto" if categoria in ("Congreso y Reforma", "Bolsillo y Clase Media") else "Medio"
            return categoria, impacto
    return "Economía General", "Informativo"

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
                    "url": link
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
            "etapa_actual": "Aprobado en 1er Debate (Comisiones Conjuntas - 4 dic 2026)",
            "proximo_hito": "Plenarias de Senado y Cámara (antes del 22 dic 2026)",
            "alertas_verificacion": [
                "Confirmar texto definitivo sobre remesas (3%) en plenarias",
                "Verificar votación final de sobretasa empresarial del 40% (>= 38.000 UVT)"
            ]
        },
        "indicadores_macro": {
            "trm": {"valor": 0, "variacion_dia": "0.00%", "vigencia": "", "fuente": "Datos Abiertos Colombia"},
            "inflacion_anual_ipc": {"valor": 6.24, "periodo": "Último dato DANE", "meta_banrep": 3.0},
            "tasa_banrep": {"valor": 12.25, "proxima_reunion": "Diciembre 2026"},
            "uvt_vigente": 52374,
            "smlmv_vigente": 1750905
        },
        "pulso_prensa": []
    }

def main():
    os.makedirs("data", exist_ok=True)
    estado = cargar_base()
    ahora = datetime.now(COL_TZ).isoformat(timespec="seconds")
    estado["ultima_actualizacion"] = ahora

    trm_nueva = obtener_trm()
    if trm_nueva:
        estado["indicadores_macro"]["trm"] = trm_nueva

    noticias = obtener_noticias()
    if noticias:
        estado["pulso_prensa"] = noticias

    with open(DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(estado, f, ensure_ascii=False, indent=2)
    print(f"Radar actualizado correctamente: {ahora}")

if __name__ == "__main__":
    main()
