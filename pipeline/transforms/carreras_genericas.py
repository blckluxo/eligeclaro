"""Transformador de Estadísticas por Carrera Genérica SIES."""

from __future__ import annotations

from typing import Any
import openpyxl

from pipeline.config import get_source_spec
from pipeline.parsers import (
    build_header_map,
    clean_str,
    get_cell,
    make_generic_career_id,
    normalize_ies_type,
    parse_float,
    parse_int,
)


def transform_carreras_genericas() -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Lee Buscador_Estadísticas_Carreras y retorna estadísticas por carrera genérica."""
    path, header_row_idx = get_source_spec("estadisticas")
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
        sies_id = parse_int(get_cell(row, hmap, "ID"))
        tipo_ies = normalize_ies_type(get_cell(row, hmap, "Tipo de institución"))
        nombre = clean_str(get_cell(row, hmap, "Carrera genérica"))
        area = clean_str(get_cell(row, hmap, "Área"))

        if sies_id is None or tipo_ies is None or nombre is None:
            skipped_rows += 1
            continue

        dur_formal = parse_float(get_cell(row, hmap, "Duración Formal"), 2)
        dur_real = parse_float(get_cell(row, hmap, "Duración Real"), 2)
        sobreduracion = (
            round(dur_real - dur_formal, 2)
            if dur_real is not None and dur_formal is not None
            else None
        )

        record = {
            "id": make_generic_career_id(tipo_ies, nombre),
            "sies_id": sies_id,
            "area": area,
            "tipo_ies": tipo_ies,
            "nombre": nombre,
            "ingresos_promedio": {
                "ano_1": parse_int(get_cell(row, hmap, "1er año")),
                "ano_2": parse_int(get_cell(row, hmap, "2° año")),
                "ano_3": parse_int(get_cell(row, hmap, "3er año")),
                "ano_4": parse_int(get_cell(row, hmap, "4° año")),
                "ano_5": parse_int(get_cell(row, hmap, "5° año")),
            },
            "percentiles_ano_1": {
                "p10": parse_int(get_cell(row, hmap, "10% inferior 1er año")),
                "p25": parse_int(get_cell(row, hmap, "25% inferior 1er año")),
                "p50": parse_int(get_cell(row, hmap, "Percentil 50 1er año")),
                "p75": parse_int(get_cell(row, hmap, "25% superior 1er año")),
                "p90": parse_int(get_cell(row, hmap, "10% superior 1er año")),
            },
            "percentiles_ano_5": {
                "p10": parse_int(get_cell(row, hmap, "10% inferior 5° año")),
                "p25": parse_int(get_cell(row, hmap, "25% inferior 5° año")),
                "p50": parse_int(get_cell(row, hmap, "Percentil 50 5° año")),
                "p75": parse_int(get_cell(row, hmap, "25% superior 5° año")),
                "p90": parse_int(get_cell(row, hmap, "10% superior 5° año")),
            },
            "ingresos_ano_4_historico": {
                str(y): parse_int(get_cell(row, hmap, f"Ingresos al 4° año {y}"))
                for y in range(2021, 2026)
            },
            "empleabilidad": {
                "ano_1": parse_float(get_cell(row, hmap, "Empleabilidad 1er año")),
                "ano_2": parse_float(get_cell(row, hmap, "Empleabilidad 2° año")),
                "hist_ano_1": {
                    str(y): parse_float(
                        get_cell(row, hmap, f"Empleabilidad 1er año - {y}")
                    )
                    for y in range(2021, 2026)
                },
                "hist_ano_2": {
                    str(y): parse_float(
                        get_cell(row, hmap, f"Empleabilidad 2° año - {y}")
                    )
                    for y in range(2021, 2026)
                },
            },
            "titulados": {
                "mujeres": parse_int(get_cell(row, hmap, "Titulados Mujeres")),
                "hombres": parse_int(get_cell(row, hmap, "Titulados Hombres")),
                "total": parse_int(get_cell(row, hmap, "Titulados Total")),
            },
            "matricula_1er_ano": {
                "mujeres": parse_int(get_cell(row, hmap, "Matrícula 1er año Mujeres")),
                "hombres": parse_int(get_cell(row, hmap, "Matrícula 1er año Hombres")),
                "total": parse_int(get_cell(row, hmap, "Total Matrícula 1er año")),
            },
            "matricula_total": {
                "mujeres": parse_int(get_cell(row, hmap, "Matrícula Total Mujeres")),
                "hombres": parse_int(get_cell(row, hmap, "Matrícula Total Hombres")),
                "total": parse_int(get_cell(row, hmap, "Matrícula Total")),
            },
            "duracion_formal": dur_formal,
            "duracion_real": dur_real,
            "sobreduracion_sem": sobreduracion,
            "retencion_1er_ano": parse_float(get_cell(row, hmap, "Retención 1er año")),
            "retencion_2do_ano": parse_float(get_cell(row, hmap, "Retención 2° año")),
            "origen_escolar": {
                "municipal": parse_float(
                    get_cell(row, hmap, "Municipal y Servicios Locales")
                ),
                "subvencionado": parse_float(
                    get_cell(row, hmap, "Particular Subvencionado")
                ),
                "pagado": parse_float(get_cell(row, hmap, "Particular Pagado")),
                "admin_delegada": parse_float(
                    get_cell(row, hmap, "Administración Delegada")
                ),
            },
        }
        records.append(record)

    wb.close()
    records.sort(key=lambda r: r["sies_id"])
    stats = {
        "source_file": path.name,
        "records": len(records),
        "skipped_rows": skipped_rows,
    }
    return records, stats
