"""Verificador previo de fuentes crudas SIES y Acceso MINEDUC en data/raw/."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from pipeline.config import CORE_SOURCES, RAW_DIR
from pipeline.parsers import normalize_key
from pipeline.transforms.informes import DATA_EXTS

OPTIONAL_ACCESO_FILES = (
    "universidades_detalles.json",
    "mallas_validation.json",
    "instituciones_beneficios.json",
)


def _match_file(subdir: Path, pattern_substring: str) -> Path | None:
    """Busca un archivo en subdir ignorando tildes y mayúsculas."""
    if not subdir.exists():
        return None
    needle = normalize_key(pattern_substring)
    matches = [
        p
        for p in sorted(subdir.iterdir())
        if p.is_file() and needle in normalize_key(p.name)
    ]
    return matches[0] if matches else None


def inspect_sources(raw_dir: Path | None = None) -> dict[str, Any]:
    """Inspecciona las 4 fuentes core SIES, los JSON opcionales Acceso y los informes."""
    base_dir = Path(raw_dir) if raw_dir is not None else RAW_DIR
    buscadores_dir = base_dir / "04_bases_de_datos" / "mi-futuro-buscadores"
    acceso_dir = base_dir / "acceso_mineduc"

    core_report: dict[str, dict[str, Any]] = {}
    core_found = 0
    for key, spec in CORE_SOURCES.items():
        match = _match_file(buscadores_dir, spec["pattern"])
        if match is not None:
            core_found += 1
            core_report[key] = {
                "found": True,
                "filename": match.name,
                "bytes": match.stat().st_size,
                "expected_pattern": spec["pattern"],
                "header_row": spec["header_row"],
            }
        else:
            core_report[key] = {
                "found": False,
                "filename": None,
                "bytes": 0,
                "expected_pattern": spec["pattern"],
                "header_row": spec["header_row"],
            }

    acceso_report: dict[str, dict[str, Any]] = {}
    for fname in OPTIONAL_ACCESO_FILES:
        fpath = acceso_dir / fname
        if fpath.is_file():
            acceso_report[fname] = {
                "found": True,
                "bytes": fpath.stat().st_size,
            }
        else:
            acceso_report[fname] = {
                "found": False,
                "bytes": 0,
            }

    informes_count = 0
    if base_dir.exists():
        for file_path in base_dir.rglob("*"):
            if file_path.is_file() and file_path.suffix.lower() in DATA_EXTS:
                informes_count += 1

    core_total = len(CORE_SOURCES)
    return {
        "raw_dir": str(base_dir),
        "raw_dir_exists": base_dir.exists(),
        "core_ok": core_found == core_total,
        "core_found": core_found,
        "core_total": core_total,
        "core": core_report,
        "acceso_enrichment": acceso_report,
        "informes_files_count": informes_count,
    }


def _print_report(report: dict[str, Any]) -> None:
    print(f"Directorio evaluado: {report['raw_dir']}")
    if not report["raw_dir_exists"]:
        print("  [AVISO] El directorio no existe localmente.")

    print(f"\nFuentes core SIES ({report['core_found']}/{report['core_total']}):")
    for key, info in report["core"].items():
        if info["found"]:
            kb = info["bytes"] / 1024
            print(f"  [OK]    {key:20s} -> {info['filename']} ({kb:,.1f} KB, header_row={info['header_row']})")
        else:
            print(f"  [FALTA] {key:20s} -> esperado: {info['expected_pattern']} (header_row={info['header_row']})")

    print("\nEnriquecimiento opcional Acceso MINEDUC / DEMRE:")
    for fname, info in report["acceso_enrichment"].items():
        if info["found"]:
            kb = info["bytes"] / 1024
            print(f"  [OK]    {fname:32s} ({kb:,.1f} KB)")
        else:
            print(f"  [OPC.]  {fname:32s} (no presente)")

    print(f"\nArchivos indexables para informes.json: {report['informes_files_count']}")

    if report["core_ok"]:
        print("\nRESULTADO: LISTO para ejecutar `python -m pipeline.build_gold`.")
    else:
        print("\nRESULTADO: Faltan planillas core SIES.")
        print("  Descárgalas desde https://www.mifuturo.cl/sies/ y colócalas en:")
        print("  data/raw/04_bases_de_datos/mi-futuro-buscadores/")
        print("  Revisa la guía completa en docs/data-sources.md")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Verifica la presencia de fuentes oficiales SIES en data/raw/."
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Imprime el resultado en formato JSON.",
    )
    parser.add_argument(
        "--raw-dir",
        type=Path,
        default=None,
        help="Ruta alternativa al directorio data/raw/.",
    )
    args = parser.parse_args(argv)

    report = inspect_sources(args.raw_dir)
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        _print_report(report)

    return 0 if report["core_ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
