"""Orquestador principal del pipeline ETL SIES -> Gold JSON."""

from __future__ import annotations

from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Any

from pipeline.config import GOLD_DIR
from pipeline.parsers import normalize_key
from pipeline.quality import run_quality_checks
from pipeline.transforms.acceso import load_acceso_enrichment
from pipeline.transforms.carreras_genericas import transform_carreras_genericas
from pipeline.transforms.empleabilidad import transform_empleabilidad
from pipeline.transforms.informes import transform_informes
from pipeline.transforms.instituciones import transform_instituciones
from pipeline.transforms.programas import transform_programas


def _write_json(path: Path, payload: Any, pretty: bool = False) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        if pretty:
            json.dump(payload, f, ensure_ascii=False, indent=2)
        else:
            json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
    return path.stat().st_size


def build_search_index(
    instituciones: list[dict[str, Any]],
    carreras_genericas: list[dict[str, Any]],
    programas: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Construye un índice unificado ligero para búsqueda instantánea en cliente."""
    index: list[dict[str, Any]] = []

    for ies in instituciones:
        index.append(
            {
                "id": str(ies["cod_institucion"]),
                "kind": "institucion",
                "title": ies["nombre"],
                "subtitle": f"{ies['tipo_ies']} · {ies['acreditacion']['estado'] or 'Sin info'}",
                "search_text": normalize_key(f"{ies['nombre']} {ies['tipo_ies']} {ies['cod_institucion']}"),
                "tipo_ies": ies["tipo_ies"],
                "area": None,
                "region": None,
            }
        )

    for cg in carreras_genericas:
        index.append(
            {
                "id": cg["id"],
                "kind": "carrera_generica",
                "title": cg["nombre"],
                "subtitle": f"{cg['tipo_ies']} · {cg['area'] or ''}",
                "search_text": normalize_key(f"{cg['nombre']} {cg['area'] or ''} {cg['tipo_ies']}"),
                "tipo_ies": cg["tipo_ies"],
                "area": cg["area"],
                "region": None,
            }
        )

    for prog in programas:
        index.append(
            {
                "id": prog["codigo_unico"],
                "kind": "programa",
                "title": prog["nombre_carrera"],
                "subtitle": f"{prog['nombre_institucion']} · {prog['sede'] or ''} ({prog['jornada'] or ''})",
                "search_text": normalize_key(
                    f"{prog['nombre_carrera']} {prog['nombre_institucion']} {prog['carrera_generica'] or ''} {prog['region'] or ''} {prog['sede'] or ''}"
                ),
                "tipo_ies": prog["tipo_ies"],
                "area": prog["area"],
                "region": prog["region"],
            }
        )

    return index


def main() -> int:
    print("Ejecutando pipeline ETL SIES -> Gold...")

    acceso_detalles, ies_beneficios = load_acceso_enrichment()
    instituciones, ies_stats = transform_instituciones(ies_beneficios)
    carreras_genericas, cg_stats = transform_carreras_genericas()
    empleabilidad, emp_stats = transform_empleabilidad()
    programas, prog_stats = transform_programas(acceso_detalles)
    informes, inf_stats = transform_informes()

    search_index = build_search_index(instituciones, carreras_genericas, programas)
    quality = run_quality_checks(
        instituciones, carreras_genericas, empleabilidad, programas, prog_stats
    )

    outputs: list[tuple[str, Any, bool]] = [
        ("instituciones.json", instituciones, False),
        ("carreras_genericas.json", carreras_genericas, False),
        ("empleabilidad.json", empleabilidad, False),
        ("programas.json", programas, False),
        ("search_index.json", search_index, False),
        ("informes.json", informes, False),
        ("data_quality_report.json", quality, True),
    ]

    file_sizes: dict[str, int] = {}
    total_bytes = 0
    for fname, data, pretty in outputs:
        sz = _write_json(GOLD_DIR / fname, data, pretty=pretty)
        file_sizes[fname] = sz
        total_bytes += sz

    metadata = {
        "schema_version": "1.0.0",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "source": "SIES - Subsecretaría de Educación Superior (mifuturo.cl/sies/)",
        "sources": {
            "instituciones": ies_stats,
            "carreras_genericas": cg_stats,
            "empleabilidad": emp_stats,
            "programas": prog_stats,
            "informes": inf_stats,
        },
        "files": {
            fname: {"bytes": sz, "mb": round(sz / (1024 * 1024), 3)}
            for fname, sz in file_sizes.items()
        },
        "total_gold_mb": round(total_bytes / (1024 * 1024), 3),
    }
    meta_sz = _write_json(GOLD_DIR / "metadata.json", metadata, pretty=True)
    total_bytes += meta_sz

    print("\n=== RESUMEN GOLD ===")
    for fname, sz in [*file_sizes.items(), ("metadata.json", meta_sz)]:
        print(f"  {fname:28s} {sz / 1024:8.1f} KB")
    print(f"  {'TOTAL':28s} {total_bytes / (1024 * 1024):8.2f} MB")

    print("\n=== CONTEOS Y CALIDAD ===")
    print(f"  Instituciones:      {quality['counts']['instituciones']}")
    print(f"  Carreras genéricas: {quality['counts']['carreras_genericas']}")
    print(f"  Empleabilidad:      {quality['counts']['empleabilidad']}")
    print(f"  Programas oferta:   {quality['counts']['programas']}")
    print(f"  Catálogo informes:  {inf_stats['records']} archivos + {inf_stats['power_bi']} Power BI")
    print(f"  FK prog->IES:       {quality['foreign_key_coverage']['programas_to_instituciones']:.2%}")
    print(f"  FK emp->IES:        {quality['foreign_key_coverage']['empleabilidad_to_instituciones']:.2%}")
    print(f"  FK emp->CG:         {quality['foreign_key_coverage']['empleabilidad_to_carreras_genericas']:.2%}")
    print(f"  FK prog->CG:        {quality['foreign_key_coverage']['programas_to_carreras_genericas']:.2%}")
    acc_q = quality["acceso_enrichment"]
    mv_q = quality["mallas_validation"]
    rejected_total = (
        mv_q["rejected_news_redirect"]
        + mv_q["rejected_broken"]
        + mv_q["rejected_soft_404"]
        + mv_q["rejected_generic_landing"]
        + mv_q["rejected_low_confidence"]
    )
    print(f"  Cortes DEMRE:       {acc_q['programas_con_corte_demre']} programas")
    print(f"  Mallas verificadas: {acc_q['programas_con_url_malla']} programas (PDFs: {mv_q['verified_pdf'] + mv_q['discovered_pdf']}, rechazadas: {rejected_total})")
    print(f"  IES c/ Gratuidad:   {acc_q['instituciones_con_gratuidad']} de {acc_q['instituciones_con_beneficios']} con info")
    print(f"  QUALITY CHECK:      {'PASSED' if quality['passed'] else 'FAILED'}")

    return 0 if quality["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
