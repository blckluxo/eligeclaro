# Guía de Contribución — EligeClaro

¡Gracias por tu interés en contribuir a **EligeClaro**! Este proyecto es open source y busca facilitar el acceso ciudadano a los datos oficiales de educación superior en Chile (SIES / MINEDUC).

Antes de participar, por favor revisa nuestro [Código de Conducta](CODE_OF_CONDUCT.md). Para vulnerabilidades de seguridad, revisa [SECURITY.md](SECURITY.md) en lugar de abrir un issue público.

## Formas de contribuir

- **Aplicación web (`web/`)**: mejoras de UX, accesibilidad, nuevas visualizaciones, comparador, SEO o rendimiento.
- **Pipeline ETL (`pipeline/`)**: parsers más robustos, validaciones de calidad, cobertura de tests y nuevos datasets oficiales del SIES.
- **Calidad de datos**: reportar cifras inconsistentes, errores de parseo o enlaces de mallas caídos usando el template **[Reporte de dato SIES](https://github.com/blckluxo/eligeclaro/issues/new/choose)**.
- **Documentación (`docs/`, `README.md`)**: claridad, ejemplos y actualización del diccionario de datos.

> **Importante:** Para contribuir al frontend (`web/`) o a la documentación **NO necesitas descargar `data/raw/`**. El repositorio ya incluye los archivos procesados en `data/gold/` listos para usar.

## Configuración local

### 1. Aplicación web (`web/`)

Requisitos: **Node.js 22+** y `npm`.

```bash
cd web
npm install
npm run dev
```

La app quedará disponible en `http://localhost:3000`.

### 2. Pipeline ETL (`pipeline/`)

Requisitos: **Python 3.11+** y `openpyxl`.

```bash
pip install "openpyxl>=3.1.0"

# Ejecutar suite de tests (unitarios + integridad Gold)
python -m unittest discover -s pipeline/tests -v
```

Si necesitas regenerar `data/gold/` desde cero con `python -m pipeline.build_gold`, debes colocar los 4 archivos oficiales core descargados desde [Mi Futuro — SIES](https://www.mifuturo.cl/sies/) dentro de `data/raw/04_bases_de_datos/mi-futuro-buscadores/`:

- `Buscador_Instituciones_2026_2027_SIES.xlsx`
- `Buscador_Empleabilidad_Ingresos_2026_2027_SIES.xlsx`
- `Buscador_Estadisticas_Carreras_2026_2027_SIES.xlsx`
- `Buscador_de_Carreras_2025_2026_SIES.xlsx`

(La búsqueda en `pipeline/config.py` ignora tildes y mayúsculas en el nombre del archivo. Puedes verificarlas antes de correr el ETL con `python -m pipeline.check_sources` y revisar el runbook anual completo en [`docs/data-sources.md`](docs/data-sources.md).)

## Política de datos y Pull Requests

Para mantener el historial limpio y revisiones ágiles:

1. **Separa PRs de código/UI de PRs de datos**: no mezcles cambios de componentes React con regeneraciones de `data/gold/*.json`.
2. **Nunca commitees `data/raw/` ni `data/silver/`**: ambos directorios están en `.gitignore`.
3. **No modifiques `data/gold/*.json`** en PRs de UI, estilos o documentación.
4. En PRs que actualicen el pipeline ETL o los artefactos Gold:
   - Ejecuta `python -m pipeline.build_gold` y luego `python -m unittest discover -s pipeline/tests -v`.
   - Verifica que `data/gold/data_quality_report.json` termine con `"passed": true`.
   - Si cambia el esquema de salida, actualiza también `web/src/types/sies.ts` y `docs/data-dictionary.md`.

## Flujo de trabajo y Conventional Commits

1. Haz **fork** del repositorio y crea una rama desde `main` (ej. `feat/filtro-region` o `fix/parseo-arancel`).
2. Realiza cambios pequeños y enfocados.
3. Escribe mensajes de commit siguiendo [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/):
   - `feat:` nueva funcionalidad
   - `fix:` corrección de error
   - `docs:` documentación
   - `refactor:` cambio interno sin alterar comportamiento
   - `test:` añadir o ajustar tests
   - `chore:` mantenimiento, dependencias o CI
4. Ejecuta las verificaciones locales antes de abrir el Pull Request.
5. Abre tu PR completando la plantilla proporcionada (incluye capturas si cambiaste la interfaz).

## Checklist previo a abrir un PR

Si tocaste `web/`:

```bash
cd web
npm run typecheck
npm run lint
npm run test
npm run build
```

Si tocaste `pipeline/` o `data/gold/`:

```bash
python -m unittest discover -s pipeline/tests -v
```

Nuestro workflow de CI en GitHub Actions ejecutará exactamente estas mismas comprobaciones en cada Pull Request.
