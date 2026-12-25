# Arquitectura de Software — EligeClaro

## 1. Visión General

El sistema sigue una arquitectura **Medallion ETL desacoplada + Frontend Zero-Backend**:

1. **Bronze (`data/raw/`)**: Archivos originales descargados de `mifuturo.cl/sies/` (Excel `.xlsx`/`.xls`, `.zip`, `.csv`, `.pdf`). Inmutables y excluidos de Git.
2. **Silver (`data/silver/`)**: Reservado para series históricas masivas normalizadas (2007–2026) en Fase 2.
3. **Gold (`data/gold/`)**: Datasets JSON limpios, tipados y pre-enlazados, junto con un índice de búsqueda ligero (`search_index.json`), catálogo documental (`informes.json`), metadatos de compilación (`metadata.json`) y reporte automático de calidad (`data_quality_report.json`).
4. **Capa de Presentación (`web/`)**: Next.js (App Router) + TypeScript + Tailwind CSS. En Fase 1 consume los archivos Gold estáticos/cliente; en Fase 2 integrará **DuckDB-WASM** para consultar series históricas de 20 años en Parquet directamente en el navegador.

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. CAPA DE INGESTA & ETL (Python · Offline · Reproducible)              │
│                                                                         │
│  data/raw/ (370 archivos SIES)                                          │
│     ├── Buscador_Instituciones_2026_2027_SIES.xlsx                      │
│     ├── Buscador_Estadísticas_Carreras_2026_2027_SIES.xlsx              │
│     ├── Buscador_Empleabilidad_Ingresos_2026_2027_SIES.xlsx             │
│     ├── Buscador_de_Carreras_2025_2026_SIES.xlsx                        │
│     └── Informes PDF / Series históricas / Tableros Power BI            │
│           │                                                             │
│           ▼  pipeline/transforms/* + pipeline/parsers.py                │
│  Validación y Contratos (pipeline/quality.py)                           │
│           │                                                             │
│           ▼  pipeline/build_gold.py                                     │
│  data/gold/*.json                                                       │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 2. CAPA WEB (Next.js App Router + TypeScript · Zero-Backend)            │
│                                                                         │
│  • Búsqueda global instantánea (search_index.json)                      │
│  • Ficha de Institución (acreditación, finanzas IFRS, infraestructura)  │
│  • Ficha de Carrera Genérica (percentiles P10-P90, sobreduración)       │
│  • Ficha de Programa / Sede / Jornada (arancel, vacantes, PAES/NEM)     │
│  • Comparador lado a lado con estado en URL                             │
│  • Biblioteca SIES (catálogo unificado de 201+ PDFs y datasets)         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2. Modelo de Datos Canónico (4 Niveles de Granularidad)

Para evitar mezclar filas de distinto nivel, el modelo Gold separa 4 entidades relacionadas por llaves determinísticas:

```text
[instituciones] (PK: cod_institucion: number)
   │  Acreditación, autonomía, finanzas IFRS, docentes JCE, infraestructura,
   │  matrícula y titulación agregada 2021–2026.
   │
   ├──< [empleabilidad] (PK: id | FK: cod_institucion, carrera_generica_id)
   │      Por institución + título específico: retención 1er año,
   │      duración real, empleabilidad 1er/2° año, tramo ingreso 4° año.
   │
   └──< [programas] (PK: codigo_unico | FK: cod_institucion, carrera_generica_id)
          Oferta específica por sede, región y jornada: arancel anual,
          costo titulación, duración formal, vacantes, ponderaciones PAES/NEM.

[carreras_genericas] (PK: id = "{tipo_ies_lower}-{slug(nombre)}")
      Estadísticas nacionales por tipo de institución (U / IP / CFT) y
      carrera genérica: ingresos años 1–5, percentiles P10..P90,
      empleabilidad histórica 2021–2025, duración formal vs real.
```

## 3. Decisiones de Arquitectura (ADRs)

- **ADR-01 — Opción A (Zero-Backend)**: Se priorizan artefactos Gold estáticos (`JSON` en Fase 1, `Parquet + DuckDB-WASM` en Fase 2) para garantizar costo \$0 de hosting, latencia sub-50ms en búsquedas y cero mantenimiento de bases de datos.
- **ADR-02 — Datos crudos fuera de Git**: `data/raw/` (407 MB) y `data/silver/` permanecen en `.gitignore`. El repositorio versiona el código ETL, esquemas, tests y documentación.
- **ADR-03 — Contratos de datos y tipado estricto**: Toda la limpieza (sentinels `'s/i'`, `'n/a'`, `'-'`, montos CLP, tramos de ingreso en texto español y normalización de `tipo_ies`) ocurre en Python con pruebas automatizadas, reflejándose en interfaces TypeScript exactas (`web/src/types/sies.ts`).
- **ADR-04 — Estado en URL (Shareable State)**: Los filtros y comparaciones de carreras/instituciones vivirán en query params para permitir compartir enlaces directos sin necesidad de cuentas de usuario.
- **ADR-05 — Almacenamiento de `data/gold/` (Git en Fase 1 → GitHub Releases en Fase 2)**: Los artefactos Gold (`17,77 MB` en 8 JSON; `1,19 MB` comprimidos) se mantienen versionados en Git durante Fase 1 para ofrecer clonado y despliegue en Vercel con fricción cero. Se evita Git LFS por cuotas de ancho de banda y se migrará a **GitHub Releases + descarga en build** (con manifiesto SHA-256) al superar 3–4 cohortes o al incorporar series históricas Parquet 2007–2026 en Fase 2. Ver análisis completo y runbook anual en [docs/data-sources.md](data-sources.md).
