import unittest

from pipeline.extract.validate_mallas import classify_malla_response


class TestMallaValidator(unittest.TestCase):
    def test_ucsc_news_redirect_detected(self) -> None:
        status, pdf = classify_malla_response(
            orig_url="https://ingenieria.ucsc.cl/carreras/ingenieria-civil-informatica/",
            status_code=200,
            final_url="https://ingenieria.ucsc.cl/2017/10/13/ingenieria-civil-informatica-posiciono-a-escolares/",
            content_type="text/html; charset=UTF-8",
            body_bytes=b"<html><title>Noticia Olimpiadas</title></html>",
        )
        self.assertEqual(status, "news_redirect")
        self.assertIsNone(pdf)

    def test_direct_pdf_verified(self) -> None:
        status, pdf = classify_malla_response(
            orig_url="https://example.cl/mallas/medicina.pdf",
            status_code=200,
            final_url="https://example.cl/mallas/medicina.pdf",
            content_type="application/pdf",
            body_bytes=b"%PDF-1.7 ...",
        )
        self.assertEqual(status, "verified_pdf")
        self.assertIsNone(pdf)

    def test_http_404_broken(self) -> None:
        status, _ = classify_malla_response(
            orig_url="https://example.cl/carreras/x",
            status_code=404,
            final_url="https://example.cl/carreras/x",
            content_type="text/html",
            body_bytes=b"Not Found",
        )
        self.assertEqual(status, "broken")

    def test_soft_404_detected(self) -> None:
        status, _ = classify_malla_response(
            orig_url="https://example.cl/carreras/x",
            status_code=200,
            final_url="https://example.cl/carreras/x",
            content_type="text/html",
            body_bytes="<html><head><title>404 - Página no encontrada</title></head><body></body></html>".encode("utf-8"),
        )
        self.assertEqual(status, "soft_404")

    def test_generic_landing_detected(self) -> None:
        status, _ = classify_malla_response(
            orig_url="https://admision.uautonoma.cl/carreras/derecho",
            status_code=200,
            final_url="https://admision.uautonoma.cl/",
            content_type="text/html",
            body_bytes=b"<html><body><h1>Admision 2026</h1><p>Postula aqui</p></body></html>",
        )
        self.assertEqual(status, "generic_landing")

    def test_verified_page_and_pdf_discovery(self) -> None:
        html = (
            "<html><head><title>Ingeniería Informática</title></head><body>"
            "<h1>Ingeniería Civil en Informática</h1>"
            "<p>Duración: 10 semestres. Perfil de egreso y arancel anual.</p>"
            '<a href="/docs/Malla-Informatica-2026.pdf">Descargar Malla Curricular</a>'
            "</body></html>"
        ).encode("utf-8")
        status, pdf = classify_malla_response(
            orig_url="https://admision.miuniv.cl/carreras/informatica",
            status_code=200,
            final_url="https://admision.miuniv.cl/carreras/informatica",
            content_type="text/html; charset=utf-8",
            body_bytes=html,
        )
        self.assertEqual(status, "verified_page")
        self.assertEqual(pdf, "https://admision.miuniv.cl/docs/Malla-Informatica-2026.pdf")


if __name__ == "__main__":
    unittest.main()
