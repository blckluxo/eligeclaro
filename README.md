# EligeClaro (SIES Chile)

Plataforma open source moderna, rápida y sin fricción para explorar, comparar y analizar los datos oficiales de educación superior en Chile del **SIES (Servicio de Información de Educación Superior)** del Ministerio de Educación.

## Arquitectura (Opción A — Zero-Backend)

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
# Construir los datasets Gold desde data/raw/
python -m pipeline.build_gold

# Ejecutar suite de tests (unitarios + integridad Gold)
python -m unittest discover -s pipeline/tests -v
```

## Cómo ejecutar la aplicación web

Requisitos: Node.js 22+ y npm.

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

## Despliegue (Vercel / Producción)

- **Root Directory:** `web` (el archivo `web/next.config.ts` ya define `outputFileTracingRoot` hacia la raíz del monorepo e incluye `../data/gold/*.json`).
- **Variables de entorno:** opcionalmente define `NEXT_PUBLIC_SITE_URL` (ver [`web/.env.example`](web/.env.example)) para que `metadataBase`, `robots.txt` y `sitemap.xml` apunten a tu dominio final. En Vercel, si se omite, se usa `VERCEL_URL` automáticamente; en local cae en `http://localhost:3000`.

## Licencia

El código de este proyecto se distribuye bajo la licencia [MIT](LICENSE). Los datos oficiales de educación superior pertenecen al Ministerio de Educación de Chile (SIES) y se redistribuyen únicamente con fines informativos y de acceso ciudadano.

## Atribución y Fuente Oficial

Todos los datos provienen del portal oficial [Mi Futuro — SIES](https://www.mifuturo.cl/sies/), División de Información y Acceso de la Subsecretaría de Educación Superior, Ministerio de Educación de Chile. Este proyecto no está afiliado oficialmente al MINEDUC; busca facilitar el acceso ciudadano y open source a la información pública.
