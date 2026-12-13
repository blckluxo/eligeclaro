# Diccionario de Datos Gold — MiFuturo Open

## 1. Reglas Globales de Limpieza SIES

| Regla | Valor Crudo SIES | Valor Normalizado Gold |
| :--- | :--- | :--- |
| **Valores faltantes** | `""`, `"s/i"`, `"n/a"`, `"-"`, `"sin información"` | `null` |
| **Tipo de institución** | `"Universidad"` / `"Universidades"` | `"U"` |
| | `"Instituto Profesional"` / `"Institutos Profesionales"` | `"IP"` |
| | `"Centro de Formación Técnica"` / `"Centros de Formación Técnica"` | `"CFT"` |
| **Montos monetarios** | `"$ 3.407.000"` | `3407000` (entero en CLP) |
| **Porcentajes / Ratios** | Decimales `0.0` a `1.0` | Número flotante `0.0..1.0` (4 decimales) |
| **Duraciones** | Semestres en float (`7.000000000000001`) | Redondeado a 2 decimales (`7.0`) |
| **Filas pie de página** | `"FUENTE: Portal mifuturo.cl..."` | Filtradas y descartadas |
| **Typo SIES conocido** | `"Titlación Masculina 2024"` en Buscador de Carreras | Mapeado a `titulacion_2024.masc` |
| **Tramos de ingreso** | `"De $1 millón a $1 millón 100 mil"`, `"Sobre $3 millones 500 mil"`, etc. | Objeto `{ label, min_clp, max_clp, midpoint_clp }` |

---

## 2. Archivos generados en `data/gold/`

### `instituciones.json`
Fuente: `Buscador_Instituciones_2026_2027_SIES.xlsx` (encabezado fila índice 1).
- **PK**: `cod_institucion` (`number`)
- **Campos principales**: `cod_institucion`, `slug`, `nombre`, `tipo_ies` (`"U" | "IP" | "CFT"`), `autonomia`, `direccion`, `web`, `rut`, `tipo_sociedad`.
- **Subobjetos**:
  - `acreditacion`: `estado`, `acreditada` (`boolean`), `anos`, `vigencia`, `areas`.
  - `finanzas`: cifras IFRS en miles/pesos según reporte SIES (`estado_financiero`, `principio_contable`, `activos_corrientes`, `total_activos`, `total_pasivos`, `patrimonio`, `ingresos_totales`, `costos_gastos`, `resultado_operacion`, `ganancia_perdida`, etc.).
  - `matricula_pregrado`, `matricula_posgrado` (`2021`..`2026`), `titulados_pregrado`, `titulados_posgrado` (`2021`..`2025`).
  - `areas_conocimiento`: proporción o conteo por las 10 áreas del conocimiento.
  - `origen_escolar`: `municipal`, `subvencionado`, `pagado`, `admin_delegada` (`0..1`).
  - `indicadores`: `retencion_1er_ano`, `retencion_2do_ano`, `retencion_1er_ano_cohorte_2025`, `nem_promedio`, `rango_nem`, `paes_promedio`, `rango_paes`, `duracion_formal`, `duracion_real`.
  - `docentes`: jornadas completas equivalentes (JCE) por grado académico y ratio `estudiantes_por_jce`.
  - `infraestructura`: m² construidos, biblioteca, laboratorios, computadores y áreas verdes.

### `carreras_genericas.json`
Fuente: `Buscador_Estadísticas_Carreras_2026_2027_SIES.xlsx` (encabezado fila índice 1).
- **PK**: `id` (`"{tipo_ies_lower}-{slug(nombre)}"`, ej. `"u-medicina"`, `"cft-secretariado-bilingue"`).
- **Campos principales**: `id`, `sies_id`, `area`, `tipo_ies`, `nombre`.
- **Métricas**:
  - `ingresos_promedio`: `ano_1`..`ano_5` (CLP bruto mensual).
  - `percentiles_ano_1` y `percentiles_ano_5`: `p10`, `p25`, `p50`, `p75`, `p90`.
  - `ingresos_ano_4_historico`: serie `2021`..`2025`.
  - `empleabilidad`: `ano_1`, `ano_2`, `hist_ano_1` (`2021`..`2025`), `hist_ano_2` (`2021`..`2025`).
  - `titulados`, `matricula_1er_ano`, `matricula_total`: `{ mujeres, hombres, total }`.
  - `duracion_formal`, `duracion_real`, `sobreduracion_sem` (calculado `duracion_real - duracion_formal`).
  - `retencion_1er_ano`, `retencion_2do_ano`, `origen_escolar`.

### `empleabilidad.json`
Fuente: `Buscador_Empleabilidad_Ingresos_2026_2027_SIES.xlsx` (encabezado fila índice 0).
- **PK**: `id` (slug determinístico por institución + carrera genérica + título).
- **FKs**: `cod_institucion`, `carrera_generica_id`.
- **Campos**: `nombre_institucion`, `tipo_ies`, `acreditacion_anos`, `area`, `carrera_generica`, `nombre_titulo`, `continuidad_estudios`, `retencion_1er_ano`, `duracion_real`, `empleabilidad_1er_ano`, `empleabilidad_2do_ano`, `ingreso_4to_ano`.

### `programas.json`
Fuente: `Buscador_de_Carreras_2025_2026_SIES.xlsx` (encabezado fila índice 1).
- **PK**: `codigo_unico` (ej. `"I1S1C10J4V1"`).
- **FKs**: `cod_institucion`, `carrera_generica_id`.
- **Campos**: `tipo_ies`, `nombre_institucion`, `area`, `nombre_carrera`, `carrera_generica`, `region`, `sede`, `jornada`, `nivel`.
- **Costos y duración**: `arancel_anual_clp`, `costo_titulacion_clp`, `duracion_formal_sem`, `costo_total_formal_clp` (calculado: `round(arancel_anual_clp * (duracion_formal_sem / 2)) + (costo_titulacion_clp ?? 0)`).
- **Población y admisión**: `matricula_total`, `matricula_1er_ano`, `titulacion_2024`, `origen_escolar`, `admision` (`vacantes_1er_sem`, `rango_paes`, `promedio_paes`, `promedio_nem`, `ponderaciones`).

### `search_index.json`
Índice compacto unificado para búsqueda instantánea en cliente (`id`, `kind`: `"institucion" | "carrera_generica" | "programa"`, `title`, `subtitle`, `search_text`, `tipo_ies`, `area`, `region`).

### `informes.json`
Catálogo completo de los archivos descargados en `data/raw/` (`id`, `categoria`, `subcategoria`, `titulo_archivo`, `extension`, `ano_detectado`, `tamano_bytes`, `ruta_relativa`) más los 3 tableros embebidos de Power BI (`power_bi`).

### `metadata.json` y `data_quality_report.json`
Resumen de versión, fecha de generación, conteos por archivo, cobertura de llaves foráneas, validación de rangos y estado global `passed`.
