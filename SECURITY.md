# Política de Seguridad

La seguridad y la integridad de **EligeClaro** son importantes para nosotros. Agradecemos a quienes reportan vulnerabilidades de manera responsable.

## Versiones soportadas

Actualmente reciben correcciones de seguridad las siguientes versiones:

| Versión | Soportada |
| --- | --- |
| `main` | Sí |
| `0.1.x` | Sí |

## Cómo reportar una vulnerabilidad

**Por favor, no abras un Issue público** para reportar vulnerabilidades de seguridad.

Envía tu reporte de forma privada a través de **GitHub Security Advisories**:

- [Reportar una vulnerabilidad en EligeClaro](https://github.com/blckluxo/eligeclaro/security/advisories/new)

En tu reporte incluye, si es posible:

- Descripción clara de la vulnerabilidad y su impacto potencial.
- Pasos para reproducir el problema o una prueba de concepto (PoC).
- Archivo(s), ruta(s) o dependencias involucradas.
- Cualquier sugerencia de mitigación si la tienes.

## Qué esperar

- Confirmaremos la recepción del reporte tan pronto como sea posible (idealmente dentro de 72 horas).
- Evaluaremos el impacto y coordinaremos una corrección en la rama `main` antes de hacerlo público.
- Si lo deseas, te daremos crédito en el aviso de seguridad una vez resuelto.

## Alcance

Esta política aplica al código fuente de la aplicación web (`web/`), al pipeline ETL (`pipeline/`), a los flujos de CI/CD (`.github/`) y a sus dependencias directas.

> **Nota sobre datos públicos:** Si encontraste una cifra incorrecta, desactualizada o un enlace de malla roto en los datasets del SIES, eso **no** es una vulnerabilidad de seguridad. Repórtalo mediante el formulario público [Reporte de dato SIES](https://github.com/blckluxo/eligeclaro/issues/new/choose).
