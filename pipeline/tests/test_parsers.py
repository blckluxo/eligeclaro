import unittest

from pipeline.parsers import (
    clean_str,
    normalize_ies_type,
    parse_accreditation_years,
    parse_clp,
    parse_income_bracket,
)


class TestParsers(unittest.TestCase):
    def test_clean_str_sentinels(self) -> None:
        for val in (None, "", "   ", "s/i", "S/I", "n/a", "N/A", "-", "sin información"):
            self.assertIsNone(clean_str(val), f"Expected None for {val!r}")
        self.assertEqual(clean_str("Retención 1er\xa0año "), "Retención 1er año")

    def test_normalize_ies_type(self) -> None:
        self.assertEqual(normalize_ies_type("Universidad"), "U")
        self.assertEqual(normalize_ies_type("Universidades"), "U")
        self.assertEqual(normalize_ies_type("Instituto Profesional"), "IP")
        self.assertEqual(normalize_ies_type("Institutos Profesionales"), "IP")
        self.assertEqual(normalize_ies_type("Centro de Formación Técnica"), "CFT")
        self.assertEqual(normalize_ies_type("Centros de Formación Técnica"), "CFT")
        self.assertIsNone(normalize_ies_type("FUENTE: Portal mifuturo.cl"))

    def test_parse_clp(self) -> None:
        self.assertEqual(parse_clp("$ 3.407.000"), 3407000)
        self.assertEqual(parse_clp("$ 321.000"), 321000)
        self.assertEqual(parse_clp("UF 313"), 313 * 39000)
        self.assertEqual(parse_clp("UF 1,5"), 58500)
        self.assertEqual(parse_clp(1500000), 1500000)
        self.assertIsNone(parse_clp("s/i"))
        self.assertIsNone(parse_clp("-"))

    def test_parse_accreditation_years(self) -> None:
        self.assertEqual(parse_accreditation_years("7 años"), 7)
        self.assertEqual(parse_accreditation_years(5), 5)
        self.assertEqual(parse_accreditation_years("No"), 0)
        self.assertEqual(parse_accreditation_years("No Acreditada"), 0)
        self.assertIsNone(parse_accreditation_years(None))

    def test_parse_all_22_sies_income_brackets(self) -> None:
        brackets = [
            ("De $600 mil a $700 mil", 600_000, 700_000, 650_000),
            ("De $700 mil a $800 mil", 700_000, 800_000, 750_000),
            ("De $800 mil a $900 mil", 800_000, 900_000, 850_000),
            ("De $900 mil a $1 millón", 900_000, 1_000_000, 950_000),
            ("De $1 millón a $1 millón 100 mil", 1_000_000, 1_100_000, 1_050_000),
            ("De $1 millón 100 mil a $1 millón 200 mil", 1_100_000, 1_200_000, 1_150_000),
            ("De $1 millón 200 mil a $1 millón 300 mil", 1_200_000, 1_300_000, 1_250_000),
            ("De $1 millón 300 mil a $1 millón 400 mil", 1_300_000, 1_400_000, 1_350_000),
            ("De $1 millón 400 mil a $1 millón 500 mil", 1_400_000, 1_500_000, 1_450_000),
            ("De $1 millón 500 mil a $1 millón 600 mil", 1_500_000, 1_600_000, 1_550_000),
            ("De $1 millón 600 mil a $1 millón 700 mil", 1_600_000, 1_700_000, 1_650_000),
            ("De $1 millón 700 mil a $1 millón 800 mil", 1_700_000, 1_800_000, 1_750_000),
            ("De $1 millón 800 mil a $1 millón 900 mil", 1_800_000, 1_900_000, 1_850_000),
            ("De $1 millón 900 mil a $2 millones", 1_900_000, 2_000_000, 1_950_000),
            ("De $2 millones a $2 millones 100 mil", 2_000_000, 2_100_000, 2_050_000),
            ("De $2 millones 100 mil a $2 millones 200 mil", 2_100_000, 2_200_000, 2_150_000),
            ("De $2 millones 200 mil a $2 millones 300 mil", 2_200_000, 2_300_000, 2_250_000),
            ("De $2 millones 300 mil a $2 millones 400 mil", 2_300_000, 2_400_000, 2_350_000),
            ("De $2 millones 400 mil a $2 millones 500 mil", 2_400_000, 2_500_000, 2_450_000),
            ("Desde $2 millones 500 mil a $3 millones", 2_500_000, 3_000_000, 2_750_000),
            ("Desde $3 millones a $3 millones 500 mil", 3_000_000, 3_500_000, 3_250_000),
            ("Sobre $3 millones 500 mil", 3_500_000, None, 3_750_000),
        ]
        for label, exp_min, exp_max, exp_mid in brackets:
            parsed = parse_income_bracket(label)
            self.assertIsNotNone(parsed)
            self.assertFalse(parsed.get("unparsed", False), f"Failed on {label}")
            self.assertEqual(parsed["min_clp"], exp_min, label)
            self.assertEqual(parsed["max_clp"], exp_max, label)
            self.assertEqual(parsed["midpoint_clp"], exp_mid, label)

        self.assertIsNone(parse_income_bracket("s/i"))
        self.assertIsNone(parse_income_bracket(None))


if __name__ == "__main__":
    unittest.main()
