## Resumen

Describe brevemente qué cambia este Pull Request y por qué.

## Issue relacionado

<!-- Ej. Closes #123 -->
Closes #

## Tipo de cambio

- [ ] `feat`: nueva funcionalidad
- [ ] `fix`: corrección de bug
- [ ] `docs`: cambios solo en documentación
- [ ] `refactor`: mejora interna sin cambiar comportamiento
- [ ] `test`: añadir o corregir pruebas
- [ ] `chore`: mantenimiento, CI o dependencias
- [ ] Actualización de datos SIES / pipeline ETL (`data/gold/`)

## Verificación local

### Frontend (`web/`)
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run test`
- [ ] `npm run build`
- [ ] No aplica (sin cambios en `web/`)

### Pipeline ETL (`pipeline/`)
- [ ] `python -m unittest discover -s pipeline/tests -v`
- [ ] No aplica (sin cambios en `pipeline/` ni `data/gold/`)

## Política de datos

- [ ] Confirmo que **no** incluí archivos de `data/raw/` ni `data/silver/`.
- [ ] Confirmo que **no** modifiqué `data/gold/*.json` (o bien este PR es exclusivamente de ETL/datos y `data_quality_report.json` tiene `"passed": true`).

## Capturas de pantalla (si hubo cambios de UI)

<!-- Adjunta capturas o GIF del antes/después en escritorio o móvil -->
