import json
import unittest

from pipeline.config import GOLD_DIR


class TestGoldIntegrity(unittest.TestCase):
    def _load(self, name: str):
        path = GOLD_DIR / name
        self.assertTrue(path.exists(), f"Missing Gold file: {path}")
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)

    def test_gold_files_and_minimum_counts(self) -> None:
        instituciones = self._load("instituciones.json")
        carreras = self._load("carreras_genericas.json")
        empleabilidad = self._load("empleabilidad.json")
        programas = self._load("programas.json")
        informes = self._load("informes.json")
        search_index = self._load("search_index.json")

        self.assertGreaterEqual(len(instituciones), 100)
        self.assertGreaterEqual(len(carreras), 200)
        self.assertGreaterEqual(len(empleabilidad), 1500)
        self.assertGreaterEqual(len(programas), 9000)
        self.assertGreaterEqual(informes["total_archivos"], 350)
        self.assertEqual(len(informes["power_bi"]), 3)
        self.assertEqual(
            len(search_index),
            len(instituciones) + len(carreras) + len(programas),
        )

    def test_quality_report_passed(self) -> None:
        report = self._load("data_quality_report.json")
        self.assertTrue(report["passed"], f"Quality checks failed: {report}")
        self.assertEqual(report["unparsed_income_brackets_count"], 0)
        self.assertEqual(report["range_errors_count"], 0)
        self.assertEqual(len(report["primary_keys"]["duplicate_instituciones"]), 0)
        self.assertEqual(len(report["primary_keys"]["duplicate_carreras_genericas"]), 0)
        self.assertEqual(len(report["primary_keys"]["duplicate_programas"]), 0)
        acc = report.get("acceso_enrichment", {})
        self.assertGreaterEqual(acc.get("programas_con_corte_demre", 0), 1200)
        self.assertGreaterEqual(acc.get("programas_con_url_malla", 0), 1000)

    def test_rejected_mallas_never_expose_broken_links(self) -> None:
        programas = self._load("programas.json")
        rejected_statuses = {
            "news_redirect",
            "broken",
            "soft_404",
            "generic_landing",
            "low_confidence",
            "missing",
        }
        ucsc_inf = None
        for p in programas:
            st = p.get("url_malla_status")
            self.assertIsNotNone(st)
            if st in rejected_statuses:
                self.assertIsNone(
                    p.get("url_malla"),
                    f"{p['codigo_unico']} ({st}) must not keep url_malla",
                )
            if p["codigo_unico"] == "I93S1C8J1V2":
                ucsc_inf = p

        self.assertIsNotNone(ucsc_inf)
        self.assertIsNone(ucsc_inf["url_malla"])
        self.assertEqual(ucsc_inf["url_malla_status"], "news_redirect")


if __name__ == "__main__":
    unittest.main()
