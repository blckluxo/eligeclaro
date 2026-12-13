"""Carga y normalización de datos de Acceso Mineduc / DEMRE."""

from __future__ import annotations

import json
from typing import Any

from pipeline.config import RAW_DIR
from pipeline.parsers import clean_str, parse_float, parse_int

ACCESO_DIR = RAW_DIR / "acceso_mineduc"


def parse_demre_cutoff(val: Any) -> float | None:
    """Convierte puntajes de corte DEMRE ('956.4', '0', None) a float o None."""
    num = parse_float(val, 2)
    if num is None or num < 100.0 or num > 1000.0:
        return None
    return num


def load_acceso_enrichment() -> tuple[dict[str, dict[str, Any]], dict[int, dict[str, Any]]]:
    """Retorna (detalles_por_codigo_unico, beneficios_por_cod_institucion)."""
    details_path = ACCESO_DIR / "universidades_detalles.json"
    validation_path = ACCESO_DIR / "mallas_validation.json"
    ies_path = ACCESO_DIR / "instituciones_beneficios.json"

    detalles_raw: dict[str, dict[str, Any]] = {}
    if details_path.exists():
        with open(details_path, "r", encoding="utf-8") as f:
            detalles_raw = json.load(f)

    validation_map: dict[str, dict[str, Any]] = {}
    if validation_path.exists():
        with open(validation_path, "r", encoding="utf-8") as f:
            validation_map = json.load(f)

    detalles: dict[str, dict[str, Any]] = {}
    for code, rec in detalles_raw.items():
        pond_raw = rec.get("ponderacion") or {}
        raw_url = clean_str(rec.get("url_malla"))

        if not raw_url:
            url_malla = None
            url_malla_status = "missing"
            url_malla_pdf = None
        elif validation_map:
            v = validation_map.get(raw_url)
            if v is None:
                url_malla = raw_url
                url_malla_status = "verified_page"
                url_malla_pdf = None
            else:
                st = v.get("status", "low_confidence")
                if st == "verified_pdf":
                    url_malla = v.get("final_url") or raw_url
                    url_malla_status = "verified_pdf"
                    url_malla_pdf = url_malla
                elif st == "verified_page":
                    url_malla = v.get("final_url") or raw_url
                    url_malla_status = "verified_page"
                    url_malla_pdf = clean_str(v.get("discovered_pdf_url"))
                else:
                    url_malla = None
                    url_malla_status = st
                    url_malla_pdf = None
        else:
            url_malla = raw_url
            url_malla_status = "verified_page"
            url_malla_pdf = None

        detalles[code] = {
            "codigo_demre": parse_int(rec.get("codigo_demre")),
            "corte_2026": parse_demre_cutoff(rec.get("corte_2026")),
            "corte_2025": parse_demre_cutoff(rec.get("corte_2025")),
            "corte_2024": parse_demre_cutoff(rec.get("corte_2024")),
            "situacion_m2": clean_str(rec.get("situacion_m2")),
            "minimo_postulacion": parse_float(rec.get("minimo_postulacion"), 1),
            "costo_matricula_anual_clp": parse_int(rec.get("costo_matricula_anual_clp")),
            "vacantes_bea": parse_int(rec.get("vacantes_bea")),
            "vacantes_pace": parse_int(rec.get("vacantes_pace")),
            "vacantes_mujeres": parse_int(rec.get("vacantes_mujeres")),
            "url_malla": url_malla,
            "url_malla_status": url_malla_status,
            "url_malla_pdf": url_malla_pdf,
            "titulo_oficial": clean_str(rec.get("titulo_oficial")),
            "grado_academico": clean_str(rec.get("grado_academico")),
            "ponderacion": {
                "nem": parse_float(pond_raw.get("nem"), 4),
                "ranking": parse_float(pond_raw.get("ranking"), 4),
                "lenguaje": parse_float(pond_raw.get("lenguaje"), 4),
                "matematicas_1": parse_float(pond_raw.get("matematicas_1"), 4),
                "matematicas_2": parse_float(pond_raw.get("matematicas_2"), 4),
                "historia": parse_float(pond_raw.get("historia"), 4),
                "ciencias": parse_float(pond_raw.get("ciencias"), 4),
                "otros": 0.0,
            },
        }

    ies_raw: dict[str, dict[str, Any]] = {}
    if ies_path.exists():
        with open(ies_path, "r", encoding="utf-8") as f:
            ies_raw = json.load(f)

    ies_beneficios: dict[int, dict[str, Any]] = {}
    for cod_str, rec in ies_raw.items():
        cod = parse_int(cod_str)
        if cod is None:
            continue
        ben = clean_str(rec.get("beneficios_estatales"))
        ies_beneficios[cod] = {
            "beneficios_estatales": ben,
            "adscrita_gratuidad": bool(ben and "gratuidad" in ben.lower())
            if ben is not None
            else None,
        }

    return detalles, ies_beneficios
