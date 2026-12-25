# EligeClaro (SIES Chile)

[![CI](https://github.com/blckluxo/eligeclaro/actions/workflows/ci.yml/badge.svg)](https://github.com/blckluxo/eligeclaro/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/Licencia-MIT-green.svg)](LICENSE)
[![Datos SIES](https://img.shields.io/badge/Datos-SIES%202026--2027-blue.svg)](https://www.mifuturo.cl/sies/)
[![Stack](https://img.shields.io/badge/Stack-Next.js%2015%20%7C%20Python%203.11%2B-black.svg)](#arquitectura)

Plataforma open source moderna, rápida y sin fricción para explorar, comparar y analizar los datos oficiales de educación superior en Chile del **SIES (Servicio de Información de Educación Superior)** del Ministerio de Educación.

- **Demo (placeholder, actualizable):** [eligeclaro.vercel.app](https://eligeclaro.vercel.app)
- **Repositorio:** [github.com/blckluxo/eligeclaro](https://github.com/blckluxo/eligeclaro)
- **¿Encontraste un bug o un dato SIES inconsistente?** [Abre un Issue](https://github.com/blckluxo/eligeclaro/issues/new/choose)

## Vista previa

![Demo de EligeClaro: búsqueda rápida Ctrl+K, ficha de carrera y comparador](docs/assets/demo.gif)

| Portada y búsqueda rápida | Explorador de carreras y filtros |
| :---: | :---: |
| ![Portada de EligeClaro](docs/assets/home.png) | ![Explorador de carreras 2026](docs/assets/carreras.png) |

| Ficha de carrera (ingresos P10–P90 y retención) | Comparador 2.0 lado a lado |
| :---: | :---: |
| ![Ficha de Ingeniería Civil en Computación e Informática](docs/assets/carrera-detalle.png) | ![Comparador 2.0 de programas](docs/assets/comparar.png) |

## Arquitectura

El proyecto separa completamente el **pipeline ETL reproducible en Python** de la **aplicación web estática/cliente en Next.js**:

```text
data/raw/ (Excel, ZIP, CSV, PDF SIES — fuera de Git)
   │
   ▼  [pipeline Python: limpieza, tipado, contratos de calidad]
data/gold/ (JSON optimizados + índice de búsqueda + metadata)
   │
   ▼  [Next.js App Router + TypeScript + Tailwind]
web/ (Búsqueda instantánea, fichas unificadas, comparador y analítica)
```

- **Costo \$0 de infraestructura**: sin servidor de base de datos ni mantenimiento.
- **Datos validados**: cada corrida del pipeline genera `data/gold/data_quality_report.json` verificando llaves primarias, cobertura de llaves foráneas, rangos y parseo de tramos de ingreso.
- **Documentación detallada**:
  - [Arquitectura de Software y ADRs](docs/architecture.md)
  - [Diccionario de Datos Gold](docs/data-dictionary.md)
  - [Manifiesto de Fuentes SIES y Runbook Anual](docs/data-sources.md)

## Estructura del Repositorio

```text
.
├── data/
│   ├── raw/                  # (.gitignore) Archivos oficiales descargados de mifuturo.cl/sies/
│   ├── silver/               # (.gitignore) Capa intermedia normalizada (Fase 2)
│   └── gold/                 # Datasets finales listos para consumir en web
├── docs/
│   ├── architecture.md       # Diagramas, modelo canónico y decisiones técnicas
│   └── data-dictionary.md    # Esquemas, tipos, unidades y reglas de limpieza
├── pipeline/                 # ETL Python + tests automatizados
│   ├── transforms/           # Transformadores por dominio
│   ├── tests/                # Tests unitarios y de integridad Gold
│   └── build_gold.py         # Orquestador principal
└── web/                      # Frontend Next.js App Router + TypeScript + Tailwind
    └── src/types/sies.ts     # Contratos TypeScript generados desde el esquema Gold
```

## Cómo ejecutar el Pipeline ETL y Tests

Requisitos: Python 3.11+ y `openpyxl`.

```bash
# Verificar que las fuentes crudas estén presentes en data/raw/
python -m pipeline.check_sources

# Construir los datasets Gold desde data/raw/
python -m pipeline.build_gold

# Ejecutar suite de tests (unitarios + integridad Gold)
python -m unittest discover -s pipeline/tests -v
```

## Cómo ejecutar la aplicación web

Requisitos: Node.js 22+ y npm.

> **Nota para colaboradores:** Para desarrollar o probar la interfaz web **no necesitas descargar `data/raw/`**. El repositorio ya incluye los datasets procesados en `data/gold/`.

```bash
cd web
npm install

# Desarrollo local (http://localhost:3000)
npm run dev

# Validación de tipos, lint, tests y build de producción
npm run typecheck
npm run lint
npm run test
npm run build
```

## Roadmap

- **Fase 1 — MVP público (completada)**
  - Pipeline ETL reproducible en Python con validación de calidad (`data_quality_report.json`) y verificación de enlaces de mallas.
  - Búsqueda global instantánea, explorador con filtros, fichas de institución/carrera genérica/programa, comparador lado a lado con estado en URL y biblioteca de informes SIES.
  - Fundamentos open source: CI en GitHub Actions, Dependabot, formularios de Issues/PR y guías comunitarias.
- **Fase 2 — Próximos hitos**
  - Simulador de postulación con puntajes PAES + NEM/Ranking usando las ponderaciones oficiales.
  - Indicador de retorno estimado en el comparador (arancel total considerando duración real vs. ingreso al 4° año).
  - Series históricas 2007–2026 en formato Parquet consultadas en el navegador con **DuckDB-WASM**.
  - Tests E2E y auditorías de accesibilidad en CI.

## Contribuir y Comunidad

Las contribuciones de código, pruebas, documentación y reportes de calidad de datos son bienvenidas:

- [Guía de contribución (`CONTRIBUTING.md`)](CONTRIBUTING.md)
- [Código de conducta (`CODE_OF_CONDUCT.md`)](CODE_OF_CONDUCT.md)
- [Política de seguridad (`SECURITY.md`)](SECURITY.md)
- [Historial de cambios (`CHANGELOG.md`)](CHANGELOG.md)
- [Issues y reportes de datos SIES](https://github.com/blckluxo/eligeclaro/issues/new/choose)

## Despliegue (Vercel / Producción)

- **Root Directory:** `web` (el archivo `web/next.config.ts` ya define `outputFileTracingRoot` hacia la raíz del monorepo e incluye `../data/gold/*.json`).
- **Variables de entorno:** opcionalmente define `NEXT_PUBLIC_SITE_URL` (ver [`web/.env.example`](web/.env.example)) para que `metadataBase`, `robots.txt` y `sitemap.xml` apunten a tu dominio final. En Vercel, si se omite, se usa `VERCEL_URL` automáticamente; en local cae en `http://localhost:3000`.

## Licencia

El código de este proyecto se distribuye bajo la licencia [MIT](LICENSE). Los datos oficiales de educación superior pertenecen al Ministerio de Educación de Chile (SIES) y se redistribuyen únicamente con fines informativos y de acceso ciudadano.

## Atribución y Fuente Oficial

Todos los datos provienen del portal oficial [Mi Futuro — SIES](https://www.mifuturo.cl/sies/), División de Información y Acceso de la Subsecretaría de Educación Superior, Ministerio de Educación de Chile. Este proyecto no está afiliado oficialmente al MINEDUC; busca facilitar el acceso ciudadano y open source a la información pública.
