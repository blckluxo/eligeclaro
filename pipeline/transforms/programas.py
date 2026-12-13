"""Transformador del Buscador de Carreras (Oferta Académica por Sede/Jornada)."""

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
    parse_clp,
    parse_float,
    parse_int,
)


def transform_programas(
    acceso_detalles: dict[str, dict[str, Any]] | None = None,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Lee Buscador_de_Carreras y retorna oferta de programas normalizada."""
    acceso_detalles = acceso_detalles or {}
    path, header_row_idx = get_source_spec("carreras")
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
    seen_codes: set[str] = set()
    duplicate_codes: list[str] = []
    skipped_rows = 0

    for row in rows_iter:
        codigo_unico = clean_str(get_cell(row, hmap, "Código único de carrera"))
        cod_ies = parse_int(get_cell(row, hmap, "Código institución"))
        tipo_ies = normalize_ies_type(get_cell(row, hmap, "Tipo de institución"))
        nombre_carrera = clean_str(get_cell(row, hmap, "Nombre carrera"))

        if codigo_unico is None or cod_ies is None or tipo_ies is None or nombre_carrera is None:
            skipped_rows += 1
            continue

        if codigo_unico in seen_codes:
            duplicate_codes.append(codigo_unico)
            continue
        seen_codes.add(codigo_unico)

        carrera_gen = clean_str(get_cell(row, hmap, "Área Carrera Genérica"))
        carrera_gen_id = (
            make_generic_career_id(tipo_ies, carrera_gen) if carrera_gen else None
        )

        arancel = parse_clp(get_cell(row, hmap, "Arancel Anual 2026", "Arancel Anual"))
        costo_tit = parse_clp(get_cell(row, hmap, "Costo de titulación"))
        duracion_formal = parse_float(
            get_cell(row, hmap, "Duración Formal (semestres)"), 2
        )

        costo_total_formal = None
        if arancel is not None and duracion_formal is not None:
            costo_total_formal = int(round(arancel * (duracion_formal / 2.0))) + (
                costo_tit or 0
            )

        acc = acceso_detalles.get(codigo_unico) or {}
        ponderaciones_sies = {
            "nem": parse_float(get_cell(row, hmap, "NEM"), 4),
            "ranking": parse_float(get_cell(row, hmap, "Ranking"), 4),
            "lenguaje": parse_float(get_cell(row, hmap, "PAES Lenguaje"), 4),
            "matematicas_1": parse_float(get_cell(row, hmap, "PAES Matemáticas"), 4),
            "matematicas_2": parse_float(get_cell(row, hmap, "PAES Matemáticas 2"), 4),
            "historia": parse_float(get_cell(row, hmap, "PAES Historia"), 4),
            "ciencias": parse_float(get_cell(row, hmap, "PAES Ciencias"), 4),
            "otros": parse_float(get_cell(row, hmap, "Otros"), 4),
        }
        sies_w_sum = sum((v or 0.0) for v in ponderaciones_sies.values())
        acc_pond = acc.get("ponderacion") or {}
        acc_w_sum = sum((v or 0.0) for v in acc_pond.values())
        ponderaciones = (
            acc_pond if sies_w_sum <= 0 and acc_w_sum > 0 else ponderaciones_sies
        )

        record = {
            "codigo_unico": codigo_unico,
            "cod_institucion": cod_ies,
            "tipo_ies": tipo_ies,
            "nombre_institucion": clean_str(get_cell(row, hmap, "Nombre institución")),
            "area": clean_str(get_cell(row, hmap, "Área del conocimiento")),
            "nombre_carrera": nombre_carrera,
            "carrera_generica": carrera_gen,
            "carrera_generica_id": carrera_gen_id,
            "region": clean_str(get_cell(row, hmap, "Región")),
            "sede": clean_str(get_cell(row, hmap, "Sede")),
            "jornada": clean_str(get_cell(row, hmap, "Jornada")),
            "nivel": clean_str(get_cell(row, hmap, "Nivel carrera")),
            "arancel_anual_clp": arancel,
            "costo_titulacion_clp": costo_tit,
            "costo_matricula_anual_clp": acc.get("costo_matricula_anual_clp"),
            "duracion_formal_sem": duracion_formal,
            "costo_total_formal_clp": costo_total_formal,
            "codigo_demre": acc.get("codigo_demre"),
            "url_malla": acc.get("url_malla"),
            "url_malla_status": acc.get("url_malla_status") or "missing",
            "url_malla_pdf": acc.get("url_malla_pdf"),
            "titulo_oficial": acc.get("titulo_oficial"),
            "grado_academico": acc.get("grado_academico"),
            "matricula_total": {
                "fem": parse_int(get_cell(row, hmap, "Matrícula Total Femenina 2025")),
                "masc": parse_int(get_cell(row, hmap, "Matrícula Total Masculina 2025")),
                "total": parse_int(get_cell(row, hmap, "Matrícula Total 2025")),
            },
            "matricula_1er_ano": {
                "fem": parse_int(get_cell(row, hmap, "Matrícula 1er año Femenina 2025")),
                "masc": parse_int(get_cell(row, hmap, "Matrícula 1er año Masculina 2025")),
                "total": parse_int(get_cell(row, hmap, "Matrícula 1er año Total 2025")),
            },
            "titulacion_2024": {
                "fem": parse_int(get_cell(row, hmap, "Titulación Femenina 2024")),
                "masc": parse_int(
                    get_cell(
                        row,
                        hmap,
                        "Titulación Masculina 2024",
                        "Titlación Masculina 2024",  # Typo real en Excel SIES
                    )
                ),
                "total": parse_int(get_cell(row, hmap, "Titulación Total 2024")),
            },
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
            "admision": {
                "vacantes_1er_sem": parse_int(get_cell(row, hmap, "Vacantes 1er semestre")),
                "vacantes_bea": acc.get("vacantes_bea"),
                "vacantes_pace": acc.get("vacantes_pace"),
                "vacantes_mujeres": acc.get("vacantes_mujeres"),
                "rango_paes": clean_str(
                    get_cell(row, hmap, "Rango ingreso a 1er año con PAES 2025")
                ),
                "promedio_paes": parse_float(
                    get_cell(row, hmap, "Promedio PAES 2025 de Matrícula 1er año 2025"),
                    2,
                ),
                "promedio_nem": parse_float(
                    get_cell(row, hmap, "Promedio NEM 2025 de Matrícula 2025"), 2
                ),
                "corte_2026": acc.get("corte_2026"),
                "corte_2025": acc.get("corte_2025"),
                "corte_2024": acc.get("corte_2024"),
                "situacion_m2": acc.get("situacion_m2"),
                "minimo_postulacion": acc.get("minimo_postulacion"),
                "ponderaciones": ponderaciones,
            },
        }
        records.append(record)

    wb.close()
    stats = {
        "source_file": path.name,
        "records": len(records),
        "skipped_rows": skipped_rows,
        "duplicate_codes": duplicate_codes,
    }
    return records, stats
