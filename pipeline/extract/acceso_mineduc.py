"""Extractor oficial de puntajes de corte DEMRE, mallas y adscripción a Gratuidad desde Acceso Mineduc."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed
import json
from pathlib import Path
import time
from typing import Any
import urllib.error
import urllib.request

from pipeline.config import RAW_DIR

OUT_DIR = RAW_DIR / "acceso_mineduc"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

UNI_LIST_URL = "https://apiacc.mineduc.cl/acceso-api-universidades/v1/instituciones/carreras"
UNI_DETAIL_URL = "https://apiacc.mineduc.cl/acceso-api-universidades/v1/instituciones/{cod_ies}/carreras/{codigo}"
TP_LIST_URL = "https://apiacc.mineduc.cl/acceso-api-tecnico-profesional/v1/instituciones/carreras"
TP_DETAIL_URL = "https://apiacc.mineduc.cl/acceso-api-tecnico-profesional/v1/instituciones/{cod_ies}/carreras/{codigo}"


def _fetch_json(url: str, retries: int = 3, timeout: int = 15) -> Any:
    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8", "ignore"))
        except Exception as err:
            last_err = err
            if attempt < retries - 1:
                time.sleep(0.5 * (attempt + 1))
    raise RuntimeError(f"Error consultando {url}: {last_err}")


def _save_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    tmp.replace(path)


def _extract_detail_fields(detail: dict[str, Any], cod_ies: int, codigo: str) -> dict[str, Any] | None:
    sedes = detail.get("sedes") or []
    carrera = None
    for sede in sedes:
        for c in sede.get("carreras") or []:
            if c.get("codigo") == codigo:
                carrera = c
                break
        if carrera:
            break
    if not carrera and sedes and (sedes[0].get("carreras") or []):
        carrera = sedes[0]["carreras"][0]
    if not carrera:
        return None

    pond = carrera.get("ponderacion") or {}
    req = carrera.get("requisitosIngreso") or {}

    return {
        "codigo": codigo,
        "cod_institucion": cod_ies,
        "beneficios_estatales": detail.get("beneficiosEstatales"),
        "codigo_demre": carrera.get("codigoDEMRE"),
        "corte_2026": pond.get("ultimoSeleccionadoA1"),
        "corte_2025": pond.get("ultimoSeleccionadoA2"),
        "corte_2024": pond.get("ultimoSeleccionadoA3"),
        "situacion_m2": pond.get("situacionM2"),
        "ponderacion": {
            "nem": pond.get("nem"),
            "ranking": pond.get("ranking"),
            "lenguaje": pond.get("lenguaje"),
            "matematicas_1": pond.get("matematicas1"),
            "matematicas_2": pond.get("matematicas2"),
            "historia": pond.get("historia"),
            "ciencias": pond.get("ciencias"),
        },
        "minimo_postulacion": req.get("minimoPuntajePostulacion"),
        "minimo_ponderado": req.get("minimoPuntajePonderado"),
        "exclusion_10": req.get("exclusion10"),
        "costo_matricula_anual_clp": carrera.get("costoMatriculaAnual"),
        "vacantes_regulares": carrera.get("vacantesRegulares"),
        "vacantes_bea": carrera.get("vacantesBEA"),
        "vacantes_pace": carrera.get("vacantesPACE"),
        "vacantes_mujeres": carrera.get("vacantesMujeres"),
        "url_malla": carrera.get("urlMallaCurricular"),
        "url_perfil_egreso": carrera.get("perfilEgreso"),
        "titulo_oficial": carrera.get("titulo"),
        "grado_academico": carrera.get("gradoAcademico"),
        "fecha_actualizacion": detail.get("fechaActualizacion"),
    }


def run_extraction() -> dict[str, int]:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    uni_list_path = OUT_DIR / "universidades_list.json"
    uni_details_path = OUT_DIR / "universidades_detalles.json"
    ies_ben_path = OUT_DIR / "instituciones_beneficios.json"

    print("1/3 Descargando listado de carreras universitarias desde apiacc.mineduc.cl...")
    uni_list = _fetch_json(UNI_LIST_URL, timeout=25)
    _save_json(uni_list_path, uni_list)

    tasks: list[tuple[int, str]] = []
    for ies in uni_list:
        cod_ies = ies.get("codigo")
        if cod_ies is None:
            continue
        for sede in ies.get("sedes") or []:
            for c in sede.get("carreras") or []:
                codigo = c.get("codigo")
                if codigo:
                    tasks.append((int(cod_ies), str(codigo)))

    detalles: dict[str, dict[str, Any]] = {}
    if uni_details_path.exists():
        with open(uni_details_path, "r", encoding="utf-8") as f:
            detalles = json.load(f)

    pending = [(ies_c, prog_c) for ies_c, prog_c in tasks if prog_c not in detalles]
    print(f"2/3 Programas universitarios totales: {len(tasks)} | ya guardados: {len(detalles)} | pendientes: {len(pending)}")

    failures = 0
    if pending:
        def fetch_one(pair: tuple[int, str]) -> tuple[str, dict[str, Any] | None]:
            ies_c, prog_c = pair
            url = UNI_DETAIL_URL.format(cod_ies=ies_c, codigo=prog_c)
            d = _fetch_json(url)
            return prog_c, _extract_detail_fields(d, ies_c, prog_c)

        with ThreadPoolExecutor(max_workers=12) as ex:
            futures = [ex.submit(fetch_one, pair) for pair in pending]
            for idx, fut in enumerate(as_completed(futures), 1):
                try:
                    code, parsed = fut.result()
                    if parsed:
                        detalles[code] = parsed
                except Exception as err:
                    failures += 1
                    if failures <= 5:
                        print(f"  WARN: {err}")
                if idx % 500 == 0 or idx == len(pending):
                    _save_json(uni_details_path, detalles)
                    print(f"  Progreso detalles U: {idx}/{len(pending)} (guardados={len(detalles)}, fallidos={failures})")

    ies_beneficios: dict[str, dict[str, Any]] = {}
    for rec in detalles.values():
        cod_str = str(rec["cod_institucion"])
        ben = rec.get("beneficios_estatales")
        if cod_str not in ies_beneficios and ben is not None:
            ies_beneficios[cod_str] = {
                "cod_institucion": rec["cod_institucion"],
                "beneficios_estatales": ben,
                "adscrita_gratuidad": "gratuidad" in str(ben).lower(),
                "fuente": "universidades",
            }

    print("3/3 Descargando beneficios estatales de instituciones técnico-profesionales (IP/CFT)...")
    tp_list = _fetch_json(TP_LIST_URL, timeout=25)
    tp_pairs: list[tuple[int, str]] = []
    for ies in tp_list:
        cod_ies = ies.get("codigo")
        if cod_ies is None or str(cod_ies) in ies_beneficios:
            continue
        first_code = None
        for sede in ies.get("sedes") or []:
            carreras = sede.get("carreras") or []
            if carreras:
                first_code = carreras[0].get("codigo")
                if first_code:
                    break
        if first_code:
            tp_pairs.append((int(cod_ies), str(first_code)))

    def fetch_tp_one(pair: tuple[int, str]) -> tuple[int, str | None]:
        ies_c, prog_c = pair
        url = TP_DETAIL_URL.format(cod_ies=ies_c, codigo=prog_c)
        d = _fetch_json(url)
        return ies_c, d.get("beneficiosEstatales")

    with ThreadPoolExecutor(max_workers=10) as ex:
        futures = [ex.submit(fetch_tp_one, pair) for pair in tp_pairs]
        for fut in as_completed(futures):
            try:
                ies_c, ben = fut.result()
                if ben is not None:
                    ies_beneficios[str(ies_c)] = {
                        "cod_institucion": ies_c,
                        "beneficios_estatales": ben,
                        "adscrita_gratuidad": "gratuidad" in str(ben).lower(),
                        "fuente": "tecnico_profesional",
                    }
            except Exception as err:
                failures += 1
                print(f"  WARN TP: {err}")

    _save_json(ies_ben_path, ies_beneficios)
    print(f"EXTRACCION LISTA: detalles_u={len(detalles)}, ies_beneficios={len(ies_beneficios)}, failures={failures}")
    return {
        "detalles_u": len(detalles),
        "ies_beneficios": len(ies_beneficios),
        "failures": failures,
    }


if __name__ == "__main__":
    run_extraction()
