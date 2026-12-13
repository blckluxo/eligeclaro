"""Funciones puras de limpieza, normalización y parseo de datos SIES."""

from __future__ import annotations

import re
import unicodedata
from typing import Any

MISSING_SENTINELS = {
    "",
    "s/i",
    "n/a",
    "na",
    "-",
    "--",
    "sin informacion",
    "sin información",
    "no aplica",
}


def strip_accents(text: str) -> str:
    """Elimina tildes y diacríticos usando normalización NFKD."""
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch))


def clean_str(val: Any) -> str | None:
    """Limpia espacios/NBSP y convierte sentinels SIES ('s/i', 'n/a', '-') en None."""
    if val is None:
        return None
    s = str(val).replace("\xa0", " ").replace("\n", " ").strip()
    s = re.sub(r"\s+", " ", s)
    if not s:
        return None
    if s.lower() in MISSING_SENTINELS:
        return None
    return s


def normalize_key(text: str) -> str:
    """Normaliza texto para comparaciones y llaves (sin tildes, minúsculas, sin símbolos)."""
    s = strip_accents(str(text).replace("\xa0", " ").replace("\n", " ")).lower()
    s = re.sub(r"[^a-z0-9\s]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def normalize_header(text: Any) -> str:
    """Normaliza un encabezado de Excel preservando símbolos clave (%, m², °)."""
    if text is None:
        return ""
    s = strip_accents(str(text).replace("\xa0", " ").replace("\n", " ")).lower()
    s = re.sub(r"\s+", " ", s).strip()
    return s


def slugify(text: str) -> str:
    """Genera un slug kebab-case ASCII limpio."""
    s = strip_accents(str(text).replace("\xa0", " ")).lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def normalize_ies_type(val: Any) -> str | None:
    """Normaliza singular/plural del tipo de institución a 'U', 'IP' o 'CFT'."""
    s = clean_str(val)
    if s is None:
        return None
    norm = normalize_key(s)
    if norm in ("universidad", "universidades"):
        return "U"
    if norm in ("instituto profesional", "institutos profesionales"):
        return "IP"
    if norm in ("centro de formacion tecnica", "centros de formacion tecnica"):
        return "CFT"
    return None


def make_generic_career_id(tipo_ies: str, carrera_generica: str) -> str:
    """Genera llave determinística para carrera genérica: '{u|ip|cft}-{slug}'."""
    return f"{tipo_ies.lower()}-{slugify(carrera_generica)}"


def parse_int(val: Any) -> int | None:
    """Convierte valores numéricos o texto entero a int, devolviendo None si es sentinel."""
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, int):
        return val
    if isinstance(val, float):
        return int(round(val))
    s = clean_str(val)
    if s is None:
        return None
    s_clean = s.replace("$", "").replace(" ", "").replace(".", "").replace(",", ".")
    try:
        return int(round(float(s_clean)))
    except ValueError:
        return None


def parse_float(val: Any, ndigits: int = 4) -> float | None:
    """Convierte valores numéricos o texto decimal a float redondeado."""
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        return round(float(val), ndigits)
    s = clean_str(val)
    if s is None:
        return None
    s_clean = s.replace("%", "").replace(" ", "")
    if "," in s_clean and "." in s_clean:
        s_clean = s_clean.replace(".", "").replace(",", ".")
    elif "," in s_clean:
        s_clean = s_clean.replace(",", ".")
    try:
        return round(float(s_clean), ndigits)
    except ValueError:
        return None


UF_TO_CLP_REF = 39_000


def parse_clp(val: Any) -> int | None:
    """Convierte montos CLP ('$ 3.407.000') o UF ('UF 313') a entero en pesos."""
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, int):
        return val
    if isinstance(val, float):
        return int(round(val))
    s = clean_str(val)
    if s is None:
        return None
    if "uf" in s.lower():
        m = re.search(r"(\d+(?:[.,]\d+)?)", s)
        if m:
            uf_num = float(m.group(1).replace(",", "."))
            return int(round(uf_num * UF_TO_CLP_REF))
        return None
    digits = re.sub(r"[^\d\-]", "", s)
    if not digits or digits == "-":
        return None
    try:
        return int(digits)
    except ValueError:
        return None


def parse_accreditation_years(val: Any) -> int | None:
    """Extrae años de acreditación desde int, '7 años', 'No', 'No Acreditada', etc."""
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        return int(round(val))
    s = clean_str(val)
    if s is None:
        return None
    low = normalize_key(s)
    if low in ("no", "no acreditada", "no acreditado"):
        return 0
    m = re.search(r"(\d+)", s)
    if m:
        return int(m.group(1))
    return None


def _parse_spanish_clp_phrase(phrase: str) -> int | None:
    """Convierte frases como '$1 millón 100 mil' o '$600 mil' en pesos chilenos."""
    norm = normalize_key(phrase)
    if not norm:
        return None

    total = 0
    matched = False

    m_millon = re.search(r"(\d+)\s+millon(?:es)?", norm)
    if m_millon:
        total += int(m_millon.group(1)) * 1_000_000
        matched = True

    m_mil = re.search(r"(\d+)\s+mil\b", norm)
    if m_mil:
        total += int(m_mil.group(1)) * 1_000
        matched = True

    if matched:
        return total
    return None


def parse_income_bracket(val: Any) -> dict[str, Any] | None:
    """Parsea los tramos de ingreso en español del Buscador de Empleabilidad SIES."""
    s = clean_str(val)
    if s is None:
        return None

    low = s.lower().strip()
    if low.startswith("sobre "):
        min_clp = _parse_spanish_clp_phrase(s[6:])
        if min_clp is None:
            return {"label": s, "min_clp": None, "max_clp": None, "midpoint_clp": None, "unparsed": True}
        return {
            "label": s,
            "min_clp": min_clp,
            "max_clp": None,
            "midpoint_clp": min_clp + 250_000,
        }

    if " a " in low:
        parts = re.split(r"\s+a\s+", s, maxsplit=1, flags=re.IGNORECASE)
        if len(parts) == 2:
            left = re.sub(r"^(?:desde|de)\s+", "", parts[0].strip(), flags=re.IGNORECASE)
            right = parts[1].strip()
            min_clp = _parse_spanish_clp_phrase(left)
            max_clp = _parse_spanish_clp_phrase(right)
            if min_clp is not None and max_clp is not None:
                return {
                    "label": s,
                    "min_clp": min_clp,
                    "max_clp": max_clp,
                    "midpoint_clp": (min_clp + max_clp) // 2,
                }

    return {"label": s, "min_clp": None, "max_clp": None, "midpoint_clp": None, "unparsed": True}


def build_header_map(header_row: tuple[Any, ...]) -> dict[str, int]:
    """Mapea encabezados normalizados a índices de columna (conservando la primera aparición)."""
    mapping: dict[str, int] = {}
    for idx, cell in enumerate(header_row):
        key = normalize_header(cell)
        if key and key not in mapping:
            mapping[key] = idx
    return mapping


def get_cell(row: tuple[Any, ...], header_map: dict[str, int], *aliases: str) -> Any:
    """Obtiene el valor de una celda probando múltiples alias de encabezado normalizados."""
    for alias in aliases:
        norm = normalize_header(alias)
        idx = header_map.get(norm)
        if idx is not None and idx < len(row):
            return row[idx]
    return None
