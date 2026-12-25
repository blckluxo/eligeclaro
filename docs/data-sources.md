# Manifiesto de Fuentes SIES y Runbook Anual

Como `data/raw/` está excluido de Git (`.gitignore`), este documento detalla los archivos oficiales exactos que consume `pipeline/build_gold.py`, cómo verificarlos antes de correr el ETL, el procedimiento anual para nuevas cohortes del MINEDUC y la estrategia de almacenamiento de `data/gold/`.

> **¿Solo quieres trabajar en la web (`web/`)?** No necesitas descargar ninguna de estas planillas: `data/gold/` ya viene versionado en el repositorio.

---

## 1. Fuentes core obligatorias (`data/raw/04_bases_de_datos/mi-futuro-buscadores/`)

Descarga las planillas oficiales desde [Mi Futuro — SIES](https://www.mifuturo.cl/sies/) y colócalas en `data/raw/04_bases_de_datos/mi-futuro-buscadores/`. La búsqueda en `pipeline/config.py` ignora tildes y mayúsculas en los nombres de archivo.

| Clave en `config.py` | Nombre esperado (patrón) | `header_row` | Dataset Gold destino |
| :--- | :--- | :---: | :--- |
| `instituciones` | `Buscador_Instituciones_2026_2027_SIES.xlsx` | `1` | `instituciones.json` |
| `empleabilidad` | `Buscador_Empleabilidad_Ingresos_2026_2027_SIES.xlsx` | `0` | `empleabilidad.json` |
| `estadisticas` | `Buscador_Estadisticas_Carreras_2026_2027_SIES.xlsx` *(acepta `Estadísticas`)* | `1` | `carreras_genericas.json` |
| `carreras` | `Buscador_de_Carreras_2025_2026_SIES.xlsx` | `1` | `programas.json` |

Además, `pipeline/transforms/informes.py` recorre recursivamente `data/raw/` indexando archivos `.pdf`, `.xlsx`, `.xls`, `.csv`, `.zip`, `.rar` y `.7z` para generar `informes.json` (junto con los 3 tableros embebidos Power BI).

---

## 2. Enriquecimiento opcional Acceso MINEDUC / DEMRE (`data/raw/acceso_mineduc/`)

Si estos archivos JSON están presentes, `pipeline/transforms/acceso.py` enriquece `programas.json` e `instituciones.json` con cortes DEMRE, ponderaciones, vacantes especiales, beneficios estatales/Gratuidad y validación de enlaces de mallas.

| Archivo | Propósito | Generado por |
| :--- | :--- | :--- |
| `universidades_detalles.json` | Cortes DEMRE, ponderaciones PAES/NEM, vacantes BEA/PACE/Mujeres y URLs de mallas | `python -m pipeline.extract.acceso_mineduc` |
| `mallas_validation.json` | Estado HTTP/clasificación de cada URL de malla (`verified_pdf`, `verified_page`, `news_redirect`, `broken`, etc.) | `python -m pipeline.extract.validate_mallas` |
| `instituciones_beneficios.json` | Beneficios estatales y adscripción a Gratuidad por `cod_institucion` | `python -m pipeline.extract.acceso_mineduc` |

*(Si estos archivos no existen, `build_gold.py` sigue funcionando, aunque `test_gold_integrity.py` exige los umbrales mínimos de enriquecimiento cuando se valida el artefacto Gold publicado.)*

---

## 3. Verificación previa rápida

Antes de ejecutar el pipeline ETL, verifica que las fuentes requeridas estén en su sitio:

```bash
# Salida legible en consola (retorna código 0 si están las 4 core, 1 si falta alguna)
python -m pipeline.check_sources

# Salida estructurada JSON (útil para scripts o CI)
python -m pipeline.check_sources --json

# Evaluar una ruta alternativa
python -m pipeline.check_sources --raw-dir /ruta/a/raw
```

---

## 4. Runbook anual — Actualizar cohorte SIES (ej. 2027–2028)

Sigue estos pasos cada vez que el MINEDUC publique una nueva edición de los buscadores SIES:

1. **Descargar las nuevas planillas oficiales** desde [mifuturo.cl/sies/](https://www.mifuturo.cl/sies/) y guardarlas en `data/raw/04_bases_de_datos/mi-futuro-buscadores/`.
2. **Actualizar `CORE_SOURCES`** en [`pipeline/config.py`](../pipeline/config.py) con los nuevos nombres de archivo (y revisar si cambió el índice `header_row` de alguna hoja).
3. **Verificar presencia de archivos:**
   ```bash
   python -m pipeline.check_sources
   ```
4. **Refrescar enriquecimiento Acceso MINEDUC / DEMRE y mallas** *(opcional pero recomendado)*:
   ```bash
   python -m pipeline.extract.acceso_mineduc
   python -m pipeline.extract.validate_mallas
   ```
5. **Ejecutar el pipeline ETL:**
   ```bash
   python -m pipeline.build_gold
   ```
6. **Auditar `data/gold/data_quality_report.json`:**
   - Confirmar `"passed": true`.
   - Confirmar `0` duplicados en llaves primarias, `0` errores de rango y `0` tramos de ingreso sin parsear.
   - Revisar si aparecieron nuevos tramos de ingreso textuales en `unparsed_income_brackets_sample` y agregarlos a `pipeline/parsers.py`.
   - Revisar cobertura de llaves foráneas y enlaces de mallas rechazados.
7. **Ejecutar tests y validaciones web:**
   ```bash
   python -m unittest discover -s pipeline/tests -v
   cd web && npm run typecheck && npm run lint && npm run test && npm run build
   ```
   *(En Windows PowerShell 5.1, encadena con `;` en lugar de `&&`.)*
8. **Actualizar documentación y metadatos si cambió el esquema o la cohorte:**
   - `web/src/types/sies.ts`, `docs/data-dictionary.md`, badges de `README.md` y `CHANGELOG.md`.
   - Si el nombre del `.zip` anual cambia, actualizar también `RELEASE_ZIP_URL` en `web/src/app/datos/page.tsx`.
9. **Abrir PR separado de datos** (sin mezclar cambios de UI) y, al mergear, **publicar un nuevo GitHub Release** adjuntando el `.zip` de `data/gold/*.json`.

---

## 5. Evaluación de almacenamiento para `data/gold/` (Git vs. Git LFS vs. GitHub Releases)

Actualmente los 8 archivos Gold suman **17,77 MB sin comprimir** (`programas.json` concentra **12,83 MB** y `search_index.json` **3,26 MB**). Comprimidos en el Release `v0.1.0` pesan solo **1,19 MB**.

| Enfoque | Ventajas | Riesgos / Costos | Recomendación |
| :--- | :--- | :--- | :--- |
| **Versionado en Git** *(actual)* | Fricción cero al clonar, contribuir al frontend y desplegar en Vercel. | Cada actualización anual suma un diff grande al historial `.git` (~10–18 MB por cohorte). | **Mantener en Fase 1** (cohorte única / 1–2 actualizaciones). |
| **Git LFS** | Mantiene el repo liviano en clones rápidos. | Cuotas estrictas de ancho de banda/almacenamiento en planes gratuitos y fricción extra en CI/Vercel. | **Evitar** para este proyecto. |
| **GitHub Releases + descarga en build** | Historial Git mínimo, descargas CDN gratuitas y checksums SHA-256 reproducibles. | Requiere un script `prebuild` y mantener manifiesto de versión/URL. | **Criterio de migración (Fase 2):** activar al superar 3–4 cohortes (~50–60 MB acumulados en `.git`) o al sumar series históricas Parquet 2007–2026 con DuckDB-WASM. |
