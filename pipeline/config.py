"""Rutas y configuración de fuentes SIES."""

from pathlib import Path
from pipeline.parsers import normalize_key

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
RAW_DIR = DATA_DIR / "raw"
SILVER_DIR = DATA_DIR / "silver"
GOLD_DIR = DATA_DIR / "gold"

BUSCADORES_DIR = RAW_DIR / "04_bases_de_datos" / "mi-futuro-buscadores"


def find_raw_file(subdir: Path, pattern_substring: str) -> Path:
    """Busca un archivo en `subdir` comparando nombres sin tildes ni mayúsculas."""
    if not subdir.exists():
        raise FileNotFoundError(f"Directorio no encontrado: {subdir}")

    needle = normalize_key(pattern_substring)
    matches = [
        p
        for p in sorted(subdir.iterdir())
        if p.is_file() and needle in normalize_key(p.name)
    ]
    if not matches:
        raise FileNotFoundError(
            f"No se encontró archivo con patrón '{pattern_substring}' en {subdir}"
        )
    return matches[0]


CORE_SOURCES = {
    "instituciones": {
        "subdir": BUSCADORES_DIR,
        "pattern": "Buscador_Instituciones_2026_2027_SIES.xlsx",
        "header_row": 1,
    },
    "empleabilidad": {
        "subdir": BUSCADORES_DIR,
        "pattern": "Buscador_Empleabilidad_Ingresos_2026_2027_SIES.xlsx",
        "header_row": 0,
    },
    "estadisticas": {
        "subdir": BUSCADORES_DIR,
        "pattern": "Buscador_Estadisticas_Carreras_2026_2027_SIES.xlsx",
        "header_row": 1,
    },
    "carreras": {
        "subdir": BUSCADORES_DIR,
        "pattern": "Buscador_de_Carreras_2025_2026_SIES.xlsx",
        "header_row": 1,
    },
}


def get_source_spec(key: str) -> tuple[Path, int]:
    """Retorna (ruta_archivo, indice_fila_encabezado) para una fuente core."""
    spec = CORE_SOURCES[key]
    path = find_raw_file(spec["subdir"], spec["pattern"])
    return path, spec["header_row"]
