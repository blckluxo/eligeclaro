"""Transformador del catálogo de informes PDF, bases de datos y tableros Power BI."""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

from pipeline.config import RAW_DIR
from pipeline.parsers import slugify

DATA_EXTS = {".pdf", ".xlsx", ".xls", ".csv", ".zip", ".rar", ".7z"}

POWER_BI_EMBEDS = [
    {
        "id": "powerbi-matricula",
        "titulo": "Visualización en línea Power BI - Matrícula",
        "pagina_origen": "https://www.mifuturo.cl/power-bi-matricula/",
        "embed_url": "https://app.powerbi.com/view?r=eyJrIjoiYWEyMGZiYmItMGU1Yy00ZjcxLTgwOGEtOTcxYzllM2Q3Mjk0IiwidCI6IjJlNGNmZTUwLTA1ODAtNDE0MC05Mzg3LTRlY2RlMzlkZWY2MCIsImMiOjR9",
    },
    {
        "id": "powerbi-titulados",
        "titulo": "Visualización en línea Power BI - Titulados",
        "pagina_origen": "https://www.mifuturo.cl/power-bi-titulados/",
        "embed_url": "https://app.powerbi.com/view?r=eyJrIjoiNjMzYTEwZDItNzk0OC00YmExLWEzMGYtNGIyZWQ4YmUzNjZiIiwidCI6IjJlNGNmZTUwLTA1ODAtNDE0MC05Mzg3LTRlY2RlMzlkZWY2MCIsImMiOjR9",
    },
    {
        "id": "powerbi-fichas-regionales-2025",
        "titulo": "Fichas Regionales de Educación Superior 2025 (Power BI)",
        "pagina_origen": "https://www.mifuturo.cl/fichas-regionales-de-educacion-superior-2025x/",
        "embed_url": "https://app.powerbi.com/view?r=eyJrIjoiNWYyNzFiMTItY2ZkOC00MTI2LTlmYjgtZWJmYzZhY2Q3Y2MwIiwidCI6IjJlNGNmZTUwLTA1ODAtNDE0MC05Mzg3LTRlY2RlMzlkZWY2MCIsImMiOjR9",
    },
]


def _detect_year(filename: str) -> int | None:
    years = [int(y) for y in re.findall(r"(20(?:0[7-9]|1\d|2[0-7]))", filename)]
    return max(years) if years else None


def _humanize_title(stem: str) -> str:
    title = re.sub(r"[_-]+", " ", stem)
    title = re.sub(r"\s+", " ", title).strip()
    return title


def transform_informes() -> tuple[dict[str, Any], dict[str, Any]]:
    """Indexa recursivamente los archivos en data/raw/ e incluye enlaces Power BI."""
    items: list[dict[str, Any]] = []

    if RAW_DIR.exists():
        for file_path in sorted(RAW_DIR.rglob("*")):
            if not file_path.is_file():
                continue
            ext = file_path.suffix.lower()
            if ext not in DATA_EXTS:
                continue

            rel = file_path.relative_to(RAW_DIR).as_posix()
            parts = rel.split("/")
            categoria = parts[0] if len(parts) > 1 else "raiz"
            subcategoria = parts[1] if len(parts) > 2 else None

            items.append(
                {
                    "id": slugify(rel),
                    "categoria": categoria,
                    "subcategoria": subcategoria,
                    "titulo_archivo": _humanize_title(file_path.stem),
                    "nombre_archivo": file_path.name,
                    "extension": ext.lstrip("."),
                    "ano_detectado": _detect_year(file_path.name),
                    "tamano_bytes": file_path.stat().st_size,
                    "ruta_relativa": rel,
                }
            )

    catalog = {
        "total_archivos": len(items),
        "power_bi": POWER_BI_EMBEDS,
        "archivos": items,
    }
    stats = {
        "records": len(items),
        "power_bi": len(POWER_BI_EMBEDS),
    }
    return catalog, stats
