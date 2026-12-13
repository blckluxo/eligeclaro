"""Transformador del Buscador de Instituciones (IES) SIES."""

from __future__ import annotations

from typing import Any
import openpyxl

from pipeline.config import get_source_spec
from pipeline.parsers import (
    build_header_map,
    clean_str,
    get_cell,
    normalize_ies_type,
    parse_accreditation_years,
    parse_float,
    parse_int,
    slugify,
)


def transform_instituciones(
    ies_beneficios: dict[int, dict[str, Any]] | None = None,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Lee Buscador_Instituciones y retorna registros limpios + métricas de extracción."""
    ies_beneficios = ies_beneficios or {}
    path, header_row_idx = get_source_spec("instituciones")
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb[wb.sheetnames[0]]

    rows_iter = ws.iter_rows(values_only=True)
    header_row = None
    for idx, row in enumerate(rows_iter):
        if idx == header_row_idx:
            header_row = row
            break

    if header_row is None:
        wb.close()
        raise ValueError(f"No se encontró fila de encabezados {header_row_idx} en {path}")

    hmap = build_header_map(header_row)
    records: list[dict[str, Any]] = []
    skipped_rows = 0

    for row in rows_iter:
        cod = parse_int(get_cell(row, hmap, "Código institución", "Codigo institucion"))
        tipo_ies = normalize_ies_type(get_cell(row, hmap, "Tipo de institución"))
        nombre = clean_str(get_cell(row, hmap, "Nombre institución"))

        if cod is None or cod <= 0 or tipo_ies is None or nombre is None:
            skipped_rows += 1
            continue

        estado_acred = clean_str(
            get_cell(row, hmap, "Acreditación (31 de octubre de 2026)", "Acreditación")
        )
        anos_acred = parse_accreditation_years(
            get_cell(row, hmap, "Años acreditación (31 de octubre de 2026)", "Años acreditación")
        )
        is_acred = bool(
            (estado_acred and "no acreditada" not in estado_acred.lower())
            or (anos_acred is not None and anos_acred > 0)
        )

        ben_info = ies_beneficios.get(cod, {})
        record = {
            "cod_institucion": cod,
            "slug": f"{cod}-{slugify(nombre)}",
            "nombre": nombre,
            "tipo_ies": tipo_ies,
            "autonomia": clean_str(get_cell(row, hmap, "Autonomía")),
            "direccion": clean_str(get_cell(row, hmap, "Dirección Sede Central")),
            "web": clean_str(get_cell(row, hmap, "Página web")),
            "rut": clean_str(get_cell(row, hmap, "RUT")),
            "tipo_sociedad": clean_str(get_cell(row, hmap, "Tipo de sociedad")),
            "beneficios_estatales": ben_info.get("beneficios_estatales"),
            "adscrita_gratuidad": ben_info.get("adscrita_gratuidad"),
            "acreditacion": {
                "estado": estado_acred,
                "acreditada": is_acred,
                "anos": anos_acred if is_acred else 0,
                "vigencia": clean_str(
                    get_cell(row, hmap, "Vigencia acreditación (31 de octubre de 2026)")
                ),
                "areas": clean_str(
                    get_cell(row, hmap, "Áreas acreditadas (31 de octubre de 2026)")
                ),
            },
            "finanzas": {
                "estado_financiero": clean_str(get_cell(row, hmap, "Estado Financiero")),
                "principio_contable": clean_str(get_cell(row, hmap, "Principio contable")),
                "activos_corrientes": parse_int(get_cell(row, hmap, "Activos corrientes")),
                "activos_no_corrientes": parse_int(get_cell(row, hmap, "Activos no corrientes")),
                "total_activos": parse_int(get_cell(row, hmap, "Total Activos")),
                "pasivos_corrientes": parse_int(get_cell(row, hmap, "Pasivos corrientes")),
                "pasivos_no_corrientes": parse_int(get_cell(row, hmap, "Pasivos no corrientes")),
                "total_pasivos": parse_int(get_cell(row, hmap, "Total Pasivos")),
                "patrimonio": parse_int(get_cell(row, hmap, "Patrimonio")),
                "ingresos_ordinarios": parse_int(
                    get_cell(row, hmap, "Ingresos de actividades ordinarias")
                ),
                "otros_ingresos": parse_int(get_cell(row, hmap, "Otros ingresos (1)")),
                "ingresos_totales": parse_int(get_cell(row, hmap, "Ingresos")),
                "costos_gastos": parse_int(get_cell(row, hmap, "Costos y gastos")),
                "resultado_operacion": parse_int(get_cell(row, hmap, "Resultado de la operación")),
                "otras_ganancias_perdidas": parse_int(
                    get_cell(row, hmap, "Otras ganancias o pérdidas (2)")
                ),
                "resultado_financiero": parse_int(get_cell(row, hmap, "Resultado Financiero")),
                "ganancia_perdida": parse_int(get_cell(row, hmap, "Ganancia (pérdida)")),
            },
            "matricula_pregrado": {
                str(y): parse_int(get_cell(row, hmap, f"Matrícula Pregrado {y}"))
                for y in range(2021, 2027)
            },
            "matricula_posgrado": {
                str(y): parse_int(get_cell(row, hmap, f"Matrícula Posgrado {y}"))
                for y in range(2021, 2027)
            },
            "titulados_pregrado": {
                str(y): parse_int(get_cell(row, hmap, f"Titulados Pregrado {y}"))
                for y in range(2021, 2026)
            },
            "titulados_posgrado": {
                str(y): parse_int(get_cell(row, hmap, f"Titulados Posgrado {y}"))
                for y in range(2021, 2026)
            },
            "areas_conocimiento": {
                "administracion_comercio": parse_float(
                    get_cell(row, hmap, "Administración y Comercio")
                ),
                "agropecuaria": parse_float(get_cell(row, hmap, "Agropecuaria")),
                "arte_arquitectura": parse_float(get_cell(row, hmap, "Arte y Arquitectura")),
                "ciencias_basicas": parse_float(get_cell(row, hmap, "Ciencias Básicas")),
                "ciencias_sociales": parse_float(get_cell(row, hmap, "Ciencias Sociales")),
                "derecho": parse_float(get_cell(row, hmap, "Derecho")),
                "educacion": parse_float(get_cell(row, hmap, "Educación")),
                "humanidades": parse_float(get_cell(row, hmap, "Humanidades")),
                "salud": parse_float(get_cell(row, hmap, "Salud")),
                "tecnologia": parse_float(get_cell(row, hmap, "Tecnología")),
            },
            "origen_escolar": {
                "municipal": parse_float(
                    get_cell(row, hmap, "Municipal y Servicios locales")
                ),
                "subvencionado": parse_float(
                    get_cell(row, hmap, "Particular Subvencionado")
                ),
                "pagado": parse_float(get_cell(row, hmap, "Particular Pagado")),
                "admin_delegada": parse_float(
                    get_cell(row, hmap, "Administración Delegada")
                ),
            },
            "indicadores": {
                "retencion_1er_ano": parse_float(
                    get_cell(
                        row,
                        hmap,
                        "Retención 1er año (acorde a metodología histórica del buscador)",
                    )
                ),
                "retencion_2do_ano": parse_float(get_cell(row, hmap, "Retención 2° año")),
                "retencion_1er_ano_cohorte_2025": parse_float(
                    get_cell(
                        row,
                        hmap,
                        "Retención 1er año (carreras profesionales y técnicas) Cohorte 2025 (no está en el buscador)",
                    )
                ),
                "nem_promedio": parse_float(
                    get_cell(row, hmap, "Promedio NEM matriculados 1er año 2026"), 2
                ),
                "rango_nem": clean_str(get_cell(row, hmap, "Rango estudiantes con NEM")),
                "paes_promedio": parse_float(
                    get_cell(row, hmap, "Promedio PAES matriculados 1er año 2026"), 2
                ),
                "rango_paes": clean_str(get_cell(row, hmap, "Rango estudiantes con PAES")),
                "duracion_formal": parse_float(get_cell(row, hmap, "Duración Formal"), 2),
                "duracion_real": parse_float(get_cell(row, hmap, "Duración Real"), 2),
            },
            "docentes": {
                "jce_doctorado": parse_float(get_cell(row, hmap, "N° JCE Doctorado"), 2),
                "jce_magister": parse_float(get_cell(row, hmap, "N° JCE Magíster"), 2),
                "jce_especialidad": parse_float(
                    get_cell(row, hmap, "N° JCE Especialidad médica y odontológica"), 2
                ),
                "jce_profesional": parse_float(
                    get_cell(row, hmap, "N° JCE Profesionales y Licenciados"), 2
                ),
                "jce_tecnico": parse_float(get_cell(row, hmap, "N° JCE Técnicos"), 2),
                "jce_sin_grado": parse_float(
                    get_cell(row, hmap, "N° JCE Sin grado o título o s/i"), 2
                ),
                "total_jce": parse_float(get_cell(row, hmap, "Total JCE"), 2),
                "estudiantes_por_jce": parse_float(
                    get_cell(row, hmap, "Estudiantes (Pre y Posgrado)/JCE"), 2
                ),
                "pct_doctorado": parse_float(get_cell(row, hmap, "% JCE con Doctorado")),
                "pct_magister": parse_float(get_cell(row, hmap, "% JCE con Magíster")),
            },
            "infraestructura": {
                "m2_construidos": parse_float(get_cell(row, hmap, "m² construidos"), 2),
                "m2_ponderados": parse_float(
                    get_cell(row, hmap, "m² construidos ponderados"), 2
                ),
                "volumenes_biblioteca": parse_int(
                    get_cell(row, hmap, "N° de volúmenes de biblioteca")
                ),
                "laboratorios_talleres": parse_int(
                    get_cell(row, hmap, "N° de laboratorios y talleres")
                ),
                "m2_laboratorios": parse_float(
                    get_cell(row, hmap, "m² construidos laboratorios y talleres"), 2
                ),
                "computadores": parse_int(get_cell(row, hmap, "N° de computadores")),
                "m2_por_estudiante": parse_float(
                    get_cell(row, hmap, "m² construidos por estudiante (jornada principal)"), 2
                ),
                "volumenes_por_estudiante": parse_float(
                    get_cell(row, hmap, "Volúmenes por estudiante (Pregrado y Posgrado)"), 2
                ),
                "computadores_por_estudiante": parse_float(
                    get_cell(row, hmap, "Computadores por estudiante (Pregrado y Posgrado)"), 4
                ),
                "m2_biblioteca": parse_float(
                    get_cell(row, hmap, "m² construidos biblioteca"), 2
                ),
                "m2_areas_verdes": parse_float(
                    get_cell(row, hmap, "m² áreas verdes y esparcimiento"), 2
                ),
            },
        }
        records.append(record)

    wb.close()
    records.sort(key=lambda r: r["cod_institucion"])
    stats = {
        "source_file": path.name,
        "records": len(records),
        "skipped_rows": skipped_rows,
    }
    return records, stats
