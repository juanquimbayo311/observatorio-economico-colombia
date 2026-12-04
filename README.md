# Observatorio Económico Colombia — Ley de Rescate Económico y Radar Macro-Fiscal Diario

Aplicación web interactiva y pedagógica para analizar el impacto fiscal, tributario y macroeconómico del proyecto de **Ley de Rescate Económico (PL 477/2026C · 328/2026S)** en Colombia, integrada con un **Radar Macro-Fiscal Diario** automatizado.

- **Sitio en vivo (GitHub Pages):** https://juanquimbayo311.github.io/observatorio-economico-colombia/
- **Repositorio:** https://github.com/juanquimbayo311/observatorio-economico-colombia

---

## Qué incluye el Observatorio

### Motor comparativo de 4 versiones legislativas
Permite contrastar en tiempo real los efectos entre:
1. **Norma Vigente** (Ley 2277 de 2022)
2. **Radicado Gobierno** (29 de octubre de 2026)
3. **Ponencia Positiva** (2 de diciembre de 2026)
4. **Aprobado en 1er Debate** (4 de diciembre de 2026)

### 9 módulos interactivos
1. **Simulador Personas (Hoy):** cálculo de impuesto de renta en pesos (COP) con equivalencias en UVT y SMLMV, conversor en vivo, deducciones, dependientes, CDT y remesas.
2. **Mi Vida Fiscal 2027–2030:** proyección multianual por perfiles ciudadanos.
3. **Mis Facturas y Compras:** estimación del componente tributario en compras cotidianas con exportación a CSV.
4. **Déficit Fiscal y Macro 2024–2037:** visualización interactiva de balance primario, trayectoria de deuda y regla fiscal.
5. **Simulador Empresas (SMLMV):** tarifa de renta corporativa, descuentos ICA/GMF y sub-simulador de nómina patronal (Art. 114-1 ET).
6. **Comparador Legislativo:** tabla buscable y filtrable por categorías entre las cuatro versiones de la norma.
7. **Laboratorio Sociopolítico:** análisis temático y contextual de la reforma.
8. **Glosario Ciudadano:** diccionario buscable de términos fiscales y económicos (UVT, IBC, Regla Fiscal, entre otros).
9. **Radar Diario (En vivo):** panel conectado a `data/radar_diario.json` con la TRM oficial del día, indicadores macro, estado legislativo, alertas de verificación y pulso de prensa económica filtrable.

---

## Estructura del proyecto

```text
.
├── index.html                           # Estructura HTML de los 10 módulos y navegación móvil
├── css/
│   └── styles.css                       # Estilos, variables institucionales y diseño responsive
├── js/
│   ├── motor_fiscal.js                  # Constantes UVT/SMLMV y motor tributario exacto
│   ├── radar.js                         # Radar Diario, BanRep SDMX, Banco Mundial y gráfica TRM 30d
│   └── app.js                           # Mi Presupuesto, simuladores, histórico mensual y eventos UI
├── icons/                               # Iconos PWA (SVG/PNG) y vista previa OpenGraph (1200x630)
├── manifest.json                        # Configuración de App instalable (PWA)
├── sw.js                                # Service Worker (caché Network-First)
├── data/
│   └── radar_diario.json                # Datos diarios generados automáticamente (10 fuentes oficiales)
├── scripts/
│   └── actualizar_radar.py              # Recolector Python (TRM, BanRep SDMX, Banco Mundial y RSS)
├── .github/
│   └── workflows/
│       └── radar_diario.yml             # GitHub Action diaria (7:00 a. m. hora Colombia)
├── .gitignore
└── README.md
```

---

## Automatización diaria (GitHub Actions)

El workflow [`.github/workflows/radar_diario.yml`](.github/workflows/radar_diario.yml) se ejecuta automáticamente todos los días a las **7:00 a. m. hora Colombia (`0 12 * * *` UTC)** y también puede dispararse manualmente desde la pestaña **Actions** (`workflow_dispatch`):

1. Ejecuta `python scripts/actualizar_radar.py`.
2. Consulta la **TRM oficial** desde Datos Abiertos Colombia (Superfinanciera) y los **feeds RSS** de prensa económica.
3. Clasifica los titulares por categoría e impacto al bolsillo y guarda el resultado en `data/radar_diario.json`.
4. Si hubo cambios, realiza commit y push automático a la rama `main`.

---

## Cómo ejecutarlo localmente

### 1. Actualizar los datos del Radar Diario
Requiere Python 3.10+ (usa únicamente la biblioteca estándar, sin dependencias externas):

```bash
python3 scripts/actualizar_radar.py
```

### 2. Abrir el Observatorio en el navegador
Para que el navegador permita cargar `data/radar_diario.json` vía `fetch()`, inicia un servidor HTTP local en la raíz del proyecto:

```bash
python3 -m http.server 8000
```

Luego abre http://localhost:8000 en tu navegador.

### 3. Sincronizar antes de subir cambios
Como GitHub Actions actualiza `data/radar_diario.json` de forma automática en `main`, recuerda sincronizar tu copia local antes de hacer `git push`:

```bash
git pull --rebase origin main
```

---

## Nota metodológica

Esta es una **herramienta pedagógica y de seguimiento ciudadano**. Los cálculos son referenciales con base en los parámetros vigentes (UVT y SMLMV 2026) y los textos legislativos públicos; no sustituyen asesoría contable, jurídica o tributaria profesional.
