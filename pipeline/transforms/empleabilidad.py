"""Transformador del Buscador de Empleabilidad e Ingresos por Institución y Carrera."""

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
    parse_accreditation_years,
    parse_float,
    parse_income_bracket,
    parse_int,
    slugify,
)


def transform_empleabilidad() -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Lee Buscador_Empleabilidad_Ingresos y retorna registros normalizados."""
    path, header_row_idx = get_source_spec("empleabilidad")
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
    seen_ids: dict[str, int] = {}
    skipped_rows = 0

    for row in rows_iter:
        cod = parse_int(get_cell(row, hmap, "Código Institucional", "Código institución"))
        tipo_ies = normalize_ies_type(get_cell(row, hmap, "Tipo de institución"))
        nombre_ies = clean_str(get_cell(row, hmap, "Nombre de institución"))
        carrera_gen = clean_str(get_cell(row, hmap, "Nombre carrera genérica"))
        nombre_titulo = clean_str(get_cell(row, hmap, "Nombre carrera (del título)"))

        if cod is None or cod <= 0 or tipo_ies is None or carrera_gen is None:
            skipped_rows += 1
            continue

        base_id = f"{cod}-{slugify(carrera_gen)}-{slugify(nombre_titulo or carrera_gen)}"
        if base_id in seen_ids:
            seen_ids[base_id] += 1
            rec_id = f"{base_id}-{seen_ids[base_id]}"
        else:
            seen_ids[base_id] = 1
            rec_id = base_id

        record = {
            "id": rec_id,
            "cod_institucion": cod,
            "tipo_ies": tipo_ies,
            "nombre_institucion": nombre_ies,
            "acreditacion_anos": parse_accreditation_years(
                get_cell(row, hmap, "Acreditación institución (al 31 de octubre 2026)")
            ),
            "area": clean_str(get_cell(row, hmap, "Área")),
            "carrera_generica": carrera_gen,
            "carrera_generica_id": make_generic_career_id(tipo_ies, carrera_gen),
            "nombre_titulo": nombre_titulo,
            "continuidad_estudios": parse_float(
                get_cell(row, hmap, "% titulados con continuidad de estudios")
            ),
            "retencion_1er_ano": parse_float(get_cell(row, hmap, "Retención 1er año")),
            "duracion_real": parse_float(
                get_cell(row, hmap, "Duración Real (semestres)"), 2
            ),
            "empleabilidad_1er_ano": parse_float(
                get_cell(row, hmap, "Empleabilidad 1er año")
            ),
            "empleabilidad_2do_ano": parse_float(
                get_cell(row, hmap, "Empleabilidad 2° año")
            ),
            "ingreso_4to_ano": parse_income_bracket(
                get_cell(row, hmap, "Ingreso Promedio al 4° año")
            ),
        }
        records.append(record)

    wb.close()
    stats = {
        "source_file": path.name,
        "records": len(records),
        "skipped_rows": skipped_rows,
    }
    return records, stats
