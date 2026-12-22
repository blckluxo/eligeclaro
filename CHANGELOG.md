# Changelog

Todos los cambios relevantes de **EligeClaro** se documentan en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

### Añadido
- Pipeline de integración continua en GitHub Actions (`.github/workflows/ci.yml`) con jobs paralelos para Python 3.12 (`pipeline`) y Node.js 22 (`web`).
- Configuración de Dependabot (`.github/dependabot.yml`) semanal con actualizaciones `minor`/`patch` agrupadas para `npm`, `pip` y `github-actions`.
- Formularios YAML de Issues (`.github/ISSUE_TEMPLATE/`) para reporte de bugs, propuestas de mejora y reportes de datos SIES inconsistentes o desactualizados, más `config.yml`.
- Plantilla de Pull Request (`.github/PULL_REQUEST_TEMPLATE.md`) con checklist de verificación y política de datos.
- Guías comunitarias: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md` y este `CHANGELOG.md`.
- Enlaces discretos a GitHub y al reporte de errores/datos en el footer de la aplicación web.

### Cambiado
- `README.md` enriquecido con badges, enlace de demo placeholder, nota de contribución sin `data/raw/`, roadmap resumido y sección de comunidad.

## [0.1.0] - 2026-12-20

### Añadido
- MVP público de **EligeClaro** con licencia MIT.
- **Pipeline ETL reproducible en Python (`pipeline/`)**: ingesta y limpieza de planillas oficiales SIES (`instituciones`, `carreras_genericas`, `empleabilidad`, `programas`, `informes` y `search_index`), enriquecimiento DEMRE/acceso, validador de enlaces de mallas y reporte automático `data_quality_report.json`.
- **Tests automatizados**: suite Python (`pipeline/tests/`) verificando parsers, clasificación de mallas e integridad de `data/gold/`, y tests unitarios en `web/`.
- **Aplicación web Next.js 15 + TypeScript + Tailwind CSS (`web/`)**: búsqueda instantánea, explorador con filtros, fichas de institución/carrera genérica/programa, comparador lado a lado con estado en URL y biblioteca de informes SIES.
- **Documentación inicial**: `docs/architecture.md` y `docs/data-dictionary.md`.

[Unreleased]: https://github.com/blckluxo/eligeclaro/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/blckluxo/eligeclaro/releases/tag/v0.1.0
