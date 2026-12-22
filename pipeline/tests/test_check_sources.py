import tempfile
import unittest
from pathlib import Path

from pipeline.check_sources import OPTIONAL_ACCESO_FILES, inspect_sources


class TestCheckSources(unittest.TestCase):
    def test_empty_raw_dir_reports_missing_core(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            raw_dir = Path(tmp) / "raw"
            raw_dir.mkdir()

            report = inspect_sources(raw_dir)

            self.assertTrue(report["raw_dir_exists"])
            self.assertFalse(report["core_ok"])
            self.assertEqual(report["core_found"], 0)
            self.assertEqual(report["core_total"], 4)
            self.assertEqual(report["informes_files_count"], 0)
            for info in report["core"].values():
                self.assertFalse(info["found"])
                self.assertIsNone(info["filename"])

    def test_all_core_sources_accent_insensitive_and_optional_acceso(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            raw_dir = Path(tmp) / "raw"
            buscadores = raw_dir / "04_bases_de_datos" / "mi-futuro-buscadores"
            acceso = raw_dir / "acceso_mineduc"
            buscadores.mkdir(parents=True)
            acceso.mkdir(parents=True)

            sample_files = [
                "Buscador_Instituciones_2026_2027_SIES.xlsx",
                "Buscador_Empleabilidad_Ingresos_2026_2027_SIES.xlsx",
                "Buscador_Estadísticas_Carreras_2026_2027_SIES.xlsx",
                "Buscador_de_Carreras_2025_2026_SIES.xlsx",
            ]
            for name in sample_files:
                (buscadores / name).write_bytes(b"fake-xlsx")

            for fname in OPTIONAL_ACCESO_FILES:
                (acceso / fname).write_text("{}", encoding="utf-8")

            report = inspect_sources(raw_dir)

            self.assertTrue(report["core_ok"])
            self.assertEqual(report["core_found"], 4)
            self.assertEqual(report["core_total"], 4)
            self.assertTrue(report["core"]["estadisticas"]["found"])
            self.assertEqual(
                report["core"]["estadisticas"]["filename"],
                "Buscador_Estadísticas_Carreras_2026_2027_SIES.xlsx",
            )
            self.assertEqual(report["informes_files_count"], 4)
            for fname in OPTIONAL_ACCESO_FILES:
                self.assertTrue(report["acceso_enrichment"][fname]["found"])
                self.assertEqual(report["acceso_enrichment"][fname]["bytes"], 2)


if __name__ == "__main__":
    unittest.main()
