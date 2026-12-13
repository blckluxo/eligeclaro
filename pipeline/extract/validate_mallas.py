"""Validador de enlaces url_malla desde Acceso Mineduc y descubridor de PDFs de mallas."""

from __future__ import annotations

from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
from pathlib import Path
import re
import subprocess
import threading
from typing import Any
from urllib.parse import urljoin, urlparse

from pipeline.config import RAW_DIR
from pipeline.parsers import strip_accents

ACCESO_DIR = RAW_DIR / "acceso_mineduc"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

GENERIC_PATHS = {
    "",
    "admision",
    "pregrado",
    "carreras",
    "inicio",
    "home",
    "index.html",
    "index.php",
    "oferta-academica",
}

NEWS_PATH_TOKENS = (
    "/noticias/",
    "/noticia/",
    "/news/",
    "/blog/",
    "/prensa/",
    "/actualidad/",
    "/eventos/",
    "/comunicados/",
)

CURRICULUM_KEYWORDS = (
    "malla",
    "plan de estudio",
    "plan de estudios",
    "semestre",
    "perfil de egreso",
    "campo ocupacional",
    "arancel",
    "duracion",
    "titulo profesional",
    "grado academico",
    "admision",
    "postula",
    "ponderacion",
    "vacantes",
    "asignatura",
    "creditos",
    "licenciatura",
)


def _decode_html(body_bytes: bytes) -> str:
    chunk = body_bytes[:81920]
    try:
        return chunk.decode("utf-8")
    except UnicodeDecodeError:
        return chunk.decode("latin-1", errors="ignore")


def _extract_discovered_pdf(html: str, base_url: str) -> str | None:
    anchor_re = re.compile(
        r'<a\b[^>]*href=["\']([^"\']+)["\'][^>]*>(.*?)</a>',
        re.IGNORECASE | re.DOTALL,
    )
    for href, inner in anchor_re.findall(html):
        href_clean = href.strip()
        if not href_clean or href_clean.startswith(("#", "javascript:", "mailto:", "tel:")):
            continue
        resolved = urljoin(base_url, href_clean)
        parsed = urlparse(resolved)
        if not parsed.path.lower().endswith(".pdf"):
            continue
        inner_text = strip_accents(re.sub(r"<[^>]+>", " ", inner)).lower()
        href_norm = strip_accents(resolved).lower()
        if any(tok in href_norm or tok in inner_text for tok in ("malla", "plan", "curricul")):
            return resolved
    return None


def classify_malla_response(
    orig_url: str,
    status_code: int,
    final_url: str,
    content_type: str,
    body_bytes: bytes,
) -> tuple[str, str | None]:
    """Clasifica una respuesta HTTP de url_malla y descubre PDFs embebidos si existen."""
    if status_code == 0 or status_code >= 400:
        return "broken", None

    ct_low = (content_type or "").lower()
    if "pdf" in ct_low or body_bytes.lstrip().startswith(b"%PDF"):
        return "verified_pdf", None

    eff_url = final_url or orig_url
    eff_low = eff_url.lower()
    if re.search(r"/20(?:0\d|1\d|2\d)/(?:0[1-9]|1[0-2])/", eff_low) or any(
        tok in eff_low for tok in NEWS_PATH_TOKENS
    ):
        return "news_redirect", None

    html = _decode_html(body_bytes)

    # Soft-404 check en <title> o <h1>
    title_m = re.search(r"<title[^>]*>(.*?)</title>", html, re.IGNORECASE | re.DOTALL)
    h1_m = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.IGNORECASE | re.DOTALL)
    heading_text = strip_accents(
        re.sub(
            r"<[^>]+>",
            " ",
            f"{title_m.group(1) if title_m else ''} {h1_m.group(1) if h1_m else ''}",
        )
    ).lower()
    if any(
        tok in heading_text
        for tok in ("404", "pagina no encontrada", "page not found", "no encontrado", "error 404")
    ):
        return "soft_404", None

    parsed = urlparse(eff_url)
    clean_path = parsed.path.strip("/").lower()
    if clean_path in GENERIC_PATHS and not parsed.query:
        return "generic_landing", None

    is_article = bool(
        re.search(
            r'property=["\']og:type["\'][^>]*content=["\']article["\']|article:published_time',
            html,
            re.IGNORECASE,
        )
    )

    body_clean = strip_accents(re.sub(r"<script\b[^>]*>.*?</script>|<style\b[^>]*>.*?</style>|<[^>]+>", " ", html, flags=re.IGNORECASE | re.DOTALL)).lower()
    kw_hits = sum(1 for kw in CURRICULUM_KEYWORDS if kw in body_clean)

    if is_article and kw_hits < 2:
        return "news_redirect", None

    path_has_career = any(
        tok in clean_path for tok in ("carrera", "malla", "programa", "pregrado", "advance")
    )
    if kw_hits >= 2 or (kw_hits >= 1 and path_has_career):
        discovered_pdf = _extract_discovered_pdf(html, eff_url)
        return "verified_page", discovered_pdf

    return "low_confidence", None


def _probe_url(url: str) -> dict[str, Any]:
    norm_url = url.strip()
    if not norm_url.startswith(("http://", "https://")):
        norm_url = f"https://{norm_url}"

    is_pdf_hint = urlparse(norm_url).path.lower().endswith(".pdf")
    if is_pdf_hint:
        head_res = subprocess.run(
            [
                "curl.exe",
                "-A",
                UA,
                "-sI",
                "-L",
                "--max-redirs",
                "5",
                "--max-time",
                "12",
                "-w",
                "__META__:%{http_code}|%{url_effective}|%{content_type}",
                norm_url,
            ],
            capture_output=True,
        )
        head_txt = head_res.stdout.decode("utf-8", "ignore")
        if "__META__:" in head_txt:
            meta = head_txt.split("__META__:")[-1].strip()
            parts = meta.split("|", 2)
            code = int(parts[0]) if parts[0].isdigit() else 0
            eff = parts[1].strip() if len(parts) > 1 else norm_url
            ct = parts[2].strip() if len(parts) > 2 else ""
            if code == 200 and "pdf" in ct.lower():
                return {
                    "orig_url": url,
                    "http_status": code,
                    "final_url": eff,
                    "content_type": ct,
                    "status": "verified_pdf",
                    "discovered_pdf_url": None,
                }

    res = subprocess.run(
        [
            "curl.exe",
            "-A",
            UA,
            "-sL",
            "--max-redirs",
            "5",
            "--max-time",
            "12",
            "-w",
            "\n__META__:%{http_code}|%{url_effective}|%{content_type}",
            norm_url,
        ],
        capture_output=True,
    )
    raw = res.stdout
    marker = b"\n__META__:"
    idx = raw.rfind(marker)
    if idx != -1:
        body_bytes = raw[:idx]
        meta_str = raw[idx + len(marker) :].decode("utf-8", "ignore").strip()
    else:
        body_bytes = raw
        meta_str = "0||"

    parts = meta_str.split("|", 2)
    code = int(parts[0]) if parts[0].isdigit() else 0
    eff = parts[1].strip() if len(parts) > 1 and parts[1].strip() else norm_url
    ct = parts[2].strip() if len(parts) > 2 else ""

    status, discovered_pdf = classify_malla_response(norm_url, code, eff, ct, body_bytes)
    return {
        "orig_url": url,
        "http_status": code,
        "final_url": eff,
        "content_type": ct,
        "status": status,
        "discovered_pdf_url": discovered_pdf,
    }


def _save_json(path: Path, data: Any) -> None:
    tmp = path.with_suffix(".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    tmp.replace(path)


def run_validation() -> dict[str, int]:
    details_path = ACCESO_DIR / "universidades_detalles.json"
    out_path = ACCESO_DIR / "mallas_validation.json"

    with open(details_path, "r", encoding="utf-8") as f:
        detalles = json.load(f)

    unique_urls = sorted(
        {
            str(r["url_malla"]).strip()
            for r in detalles.values()
            if r.get("url_malla") and str(r["url_malla"]).strip()
        }
    )

    validated: dict[str, dict[str, Any]] = {}
    if out_path.exists():
        with open(out_path, "r", encoding="utf-8") as f:
            validated = json.load(f)

    pending = [u for u in unique_urls if u not in validated]
    print(f"URLs únicas url_malla: {len(unique_urls)} | ya validadas: {len(validated)} | pendientes: {len(pending)}")

    domain_sems: dict[str, threading.Semaphore] = defaultdict(lambda: threading.Semaphore(2))
    lock = threading.Lock()

    def check_one(u: str) -> tuple[str, dict[str, Any]]:
        host = urlparse(u if "://" in u else f"https://{u}").netloc.lower()
        with domain_sems[host]:
            return u, _probe_url(u)

    if pending:
        with ThreadPoolExecutor(max_workers=20) as ex:
            futures = [ex.submit(check_one, u) for u in pending]
            for idx, fut in enumerate(as_completed(futures), 1):
                u, result = fut.result()
                with lock:
                    validated[u] = result
                if idx % 250 == 0 or idx == len(pending):
                    with lock:
                        _save_json(out_path, validated)
                    print(f"  Progreso validación: {idx}/{len(pending)}")

    _save_json(out_path, validated)

    counts = Counter(v["status"] for v in validated.values())
    discovered_pdfs = sum(1 for v in validated.values() if v.get("discovered_pdf_url"))
    print("\n=== RESUMEN VALIDACION MALLAS ===")
    for k, v in counts.most_common():
        print(f"  {k:18s} {v:4d}")
    print(f"  discovered_pdf     {discovered_pdfs:4d}")

    ucsc_url = "https://ingenieria.ucsc.cl/carreras/ingenieria-civil-informatica/"
    if ucsc_url in validated:
        print("\nVerificación UCSC Informática:", validated[ucsc_url])

    return dict(counts)


if __name__ == "__main__":
    run_validation()
