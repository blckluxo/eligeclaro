# Changelog

Todos los cambios relevantes de **EligeClaro** se documentan en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

## [0.1.0] - 2026-12-22

### Añadido
- **Lanzamiento público Open Source** de **EligeClaro** bajo licencia MIT.
- **Pipeline ETL reproducible en Python (`pipeline/`)**: ingesta y limpieza de planillas oficiales SIES 2025–2026 / 2026–2027 (`instituciones`, `carreras_genericas`, `empleabilidad`, `programas`, `informes` y `search_index`), enriquecimiento DEMRE/acceso, validador de enlaces de mallas y reporte automático `data_quality_report.json`.
- **Tests automatizados**: suite Python (`pipeline/tests/`) verificando parsers, clasificación de mallas e integridad de `data/gold/`, y tests unitarios en `web/`.
- **Aplicación web Next.js 15 + TypeScript + Tailwind CSS (`web/`)**: búsqueda rápida `Ctrl+K`, explorador con filtros, fichas de institución/carrera genérica/programa, Comparador 2.0 lado a lado con estado en URL y biblioteca de informes SIES.
- **Fundamentos Open Source**: CI en GitHub Actions (`.github/workflows/ci.yml`), Dependabot (`.github/dependabot.yml`), formularios YAML de Issues (bugs, mejoras y reporte de datos SIES), plantilla de Pull Request, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md` y enlaces discretos a GitHub y reporte de errores en el footer web.
- **Presentación del repositorio**: badges, roadmap, Imagen Social Preview (`docs/assets/social-preview.png`), 4 capturas 2x Retina y GIF interactivo (`docs/assets/demo.gif`) integrados en `README.md`.
- **Documentación**: `docs/architecture.md` y `docs/data-dictionary.md`.

[Unreleased]: https://github.com/blckluxo/eligeclaro/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/blckluxo/eligeclaro/releases/tag/v0.1.0
