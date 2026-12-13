"""Validaciones de calidad e integridad referencial para la capa Gold."""

from __future__ import annotations

from collections import Counter
from typing import Any


def _check_ratio(val: float | None) -> bool:
    if val is None:
        return True
    return -0.0001 <= val <= 1.0001


def run_quality_checks(
    instituciones: list[dict[str, Any]],
    carreras_genericas: list[dict[str, Any]],
    empleabilidad: list[dict[str, Any]],
    programas: list[dict[str, Any]],
    programas_stats: dict[str, Any],
) -> dict[str, Any]:
    """Ejecuta contratos de datos y retorna un reporte estructurado."""
    ies_ids = [r["cod_institucion"] for r in instituciones]
    ies_set = set(ies_ids)

    cg_ids = [r["id"] for r in carreras_genericas]
    cg_set = set(cg_ids)

    prog_ids = [r["codigo_unico"] for r in programas]

    dup_ies = [k for k, v in Counter(ies_ids).items() if v > 1]
    dup_cg = [k for k, v in Counter(cg_ids).items() if v > 1]
    dup_prog = [k for k, v in Counter(prog_ids).items() if v > 1]

    # Validación de rangos
    range_errors: list[str] = []
    for r in empleabilidad:
        for field in ("retencion_1er_ano", "empleabilidad_1er_ano", "empleabilidad_2do_ano"):
            if not _check_ratio(r.get(field)):
                range_errors.append(f"empleabilidad[{r['id']}].{field}={r.get(field)}")

    for r in carreras_genericas:
        if not _check_ratio(r.get("retencion_1er_ano")):
            range_errors.append(f"carreras_genericas[{r['id']}].retencion_1er_ano={r.get('retencion_1er_ano')}")
        if not _check_ratio(r["empleabilidad"].get("ano_1")):
            range_errors.append(f"carreras_genericas[{r['id']}].emp_1={r['empleabilidad'].get('ano_1')}")
        if not _check_ratio(r["empleabilidad"].get("ano_2")):
            range_errors.append(f"carreras_genericas[{r['id']}].emp_2={r['empleabilidad'].get('ano_2')}")

    for r in programas:
        arancel = r.get("arancel_anual_clp")
        if arancel is not None and arancel < 0:
            range_errors.append(f"programas[{r['codigo_unico']}].arancel={arancel}")
        adm = r.get("admision") or {}
        for cfield in ("corte_2026", "corte_2025", "corte_2024"):
            cval = adm.get(cfield)
            if cval is not None and (cval < 100.0 or cval > 1000.0):
                range_errors.append(f"programas[{r['codigo_unico']}].{cfield}={cval}")

    programas_con_corte_demre = sum(
        1
        for r in programas
        if any(
            (r.get("admision") or {}).get(f) is not None
            for f in ("corte_2026", "corte_2025", "corte_2024")
        )
    )
    programas_con_url_malla = sum(1 for r in programas if r.get("url_malla"))
    malla_counts = Counter(r.get("url_malla_status") or "missing" for r in programas)
    malla_pdfs_descubiertos = sum(
        1
        for r in programas
        if r.get("url_malla_status") == "verified_page" and r.get("url_malla_pdf")
    )
    ies_con_beneficios = sum(1 for r in instituciones if r.get("beneficios_estatales") is not None)
    ies_con_gratuidad = sum(1 for r in instituciones if r.get("adscrita_gratuidad") is True)

    # Cobertura de llaves foráneas
    prog_ies_matched = sum(1 for r in programas if r["cod_institucion"] in ies_set)
    emp_ies_matched = sum(1 for r in empleabilidad if r["cod_institucion"] in ies_set)

    prog_with_cg = [r for r in programas if r["carrera_generica_id"] is not None]
    prog_cg_matched = sum(1 for r in prog_with_cg if r["carrera_generica_id"] in cg_set)
    emp_cg_matched = sum(1 for r in empleabilidad if r["carrera_generica_id"] in cg_set)

    unmatched_emp_cg = sorted(
        {
            f"{r['tipo_ies']}: {r['carrera_generica']}"
            for r in empleabilidad
            if r["carrera_generica_id"] not in cg_set
        }
    )
    unmatched_prog_cg = sorted(
        {
            f"{r['tipo_ies']}: {r['carrera_generica']}"
            for r in prog_with_cg
            if r["carrera_generica_id"] not in cg_set
        }
    )

    unparsed_brackets = [
        r["ingreso_4to_ano"]["label"]
        for r in empleabilidad
        if isinstance(r.get("ingreso_4to_ano"), dict) and r["ingreso_4to_ano"].get("unparsed")
    ]

    prog_ies_cov = round(prog_ies_matched / len(programas), 4) if programas else 0.0
    emp_ies_cov = round(emp_ies_matched / len(empleabilidad), 4) if empleabilidad else 0.0
    prog_cg_cov = round(prog_cg_matched / len(prog_with_cg), 4) if prog_with_cg else 0.0
    emp_cg_cov = round(emp_cg_matched / len(empleabilidad), 4) if empleabilidad else 0.0

    passed = (
        len(dup_ies) == 0
        and len(dup_cg) == 0
        and len(dup_prog) == 0
        and len(range_errors) == 0
        and len(unparsed_brackets) == 0
        and prog_ies_cov >= 0.95
        and emp_ies_cov >= 0.95
        and emp_cg_cov >= 0.85
    )

    return {
        "passed": passed,
        "counts": {
            "instituciones": len(instituciones),
            "carreras_genericas": len(carreras_genericas),
            "empleabilidad": len(empleabilidad),
            "programas": len(programas),
        },
        "primary_keys": {
            "duplicate_instituciones": dup_ies,
            "duplicate_carreras_genericas": dup_cg,
            "duplicate_programas": dup_prog,
            "raw_duplicate_programas_skipped": programas_stats.get("duplicate_codes", []),
        },
        "foreign_key_coverage": {
            "programas_to_instituciones": prog_ies_cov,
            "empleabilidad_to_instituciones": emp_ies_cov,
            "programas_to_carreras_genericas": prog_cg_cov,
            "empleabilidad_to_carreras_genericas": emp_cg_cov,
            "unmatched_empleabilidad_carreras_genericas": unmatched_emp_cg[:30],
            "unmatched_programas_carreras_genericas": unmatched_prog_cg[:30],
        },
        "range_errors_count": len(range_errors),
        "range_errors_sample": range_errors[:20],
        "unparsed_income_brackets_count": len(unparsed_brackets),
        "unparsed_income_brackets_sample": unparsed_brackets[:20],
        "acceso_enrichment": {
            "programas_con_corte_demre": programas_con_corte_demre,
            "programas_con_url_malla": programas_con_url_malla,
            "instituciones_con_beneficios": ies_con_beneficios,
            "instituciones_con_gratuidad": ies_con_gratuidad,
        },
        "mallas_validation": {
            "verified_pdf": malla_counts.get("verified_pdf", 0),
            "verified_page": malla_counts.get("verified_page", 0),
            "discovered_pdf": malla_pdfs_descubiertos,
            "rejected_news_redirect": malla_counts.get("news_redirect", 0),
            "rejected_broken": malla_counts.get("broken", 0),
            "rejected_soft_404": malla_counts.get("soft_404", 0),
            "rejected_generic_landing": malla_counts.get("generic_landing", 0),
            "rejected_low_confidence": malla_counts.get("low_confidence", 0),
            "missing": malla_counts.get("missing", 0),
        },
    }
