"""Testes do Worker compilado e das telas com Chromium e SQLite descartável."""
import os
import re
import shutil
import subprocess
import unittest
from datetime import datetime, timezone

from playwright.sync_api import expect, sync_playwright


ROUTES = (
    ("", "Visão geral", "Atlas de Oportunidades Orçamentárias"),
    ("pldo-ploa", "PLDO e PLOA 2027", "PLDO e PLOA 2027"),
    ("acoes-orcamentarias", "Ações Orçamentárias", "Ações Orçamentárias"),
    ("comparar", "Comparar exercícios", "Comparar exercícios"),
    ("oportunidades", "Oportunidades", "Oportunidades"),
    ("financiamento", "Fontes de financiamento", "Fontes de financiamento"),
    ("conect", "Conect", "Conect"),
    ("oficina", "Oficina de Projetos", "Oficina de Projetos"),
    ("incidencia", "Incidência", "Incidência"),
    ("referencias", "Fontes e referências", "Fontes e referências"),
    ("revisao", "Revisão humana", "Revisão humana"),
)


class Regressao(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        server = subprocess.Popen(
            ["node", "tests/server.mjs"], stdout=subprocess.PIPE, text=True
        )
        cls.addClassCleanup(server.stdout.close)
        cls.addClassCleanup(server.wait, 5)
        cls.addClassCleanup(server.terminate)
        cls.url = server.stdout.readline().strip()
        if not cls.url.startswith("http://127.0.0.1:"):
            raise RuntimeError("O servidor de teste não iniciou.")
        playwright = cls.enterClassContext(sync_playwright())
        chromium = os.getenv("CHROMIUM_PATH") or shutil.which("chromium")
        cls.browser = playwright.chromium.launch(executable_path=chromium)
        cls.addClassCleanup(cls.browser.close)

    def setUp(self):
        self.page = self.browser.new_page()
        self.page.set_default_timeout(5000)
        self.addCleanup(self.page.close)
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.on("response", lambda response:
                     self.errors.append(f"{response.status} {response.url}")
                     if response.status >= 400 else None)

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def open(self, route=""):
        self.page.goto(self.url + "/" + ("#" + route if route else ""))
        expect(self.page.locator("main h1")).to_be_visible()

    def search(self, form_id, query):
        form = self.page.locator("#" + form_id)
        form.locator('[name="q"]').fill(query)
        form.locator('button:not([type])').click()

    def test_01_rotas_e_menu(self):
        for route, label, title in ROUTES:
            with self.subTest(route=route):
                self.open(route)
                expect(self.page.locator("main h1")).to_have_text(title)
                expect(self.page.locator("#crumb")).to_have_text(label)
                expect(self.page.locator('#nav a[aria-current="page"]')).to_have_text(
                    re.compile(re.escape(label) + "$")
                )
                expect(self.page.locator("#nav a")).to_have_count(12)

    def test_02_ploa(self):
        self.open("pldo-ploa")
        expect(self.page.locator('main details tbody tr')).to_have_count(29)
        expect(self.page.locator('#official-action-list tbody tr')).to_have_count(22)
        self.search("official-filters", "20RL")
        rows = self.page.locator('#official-action-list tbody tr')
        self.assertGreater(rows.count(), 0)
        self.assertLess(rows.count(), 22)
        for row in rows.all():
            expect(row).to_contain_text("20RL")
        self.page.locator('[data-act="official-clear"]').click()
        expect(rows).to_have_count(22)

    def test_03_catalogo_e_comparador(self):
        self.open("acoes-orcamentarias")
        expect(self.page.locator(".action-metrics strong")).to_have_text(["1", "1", "1"])
        self.search("action-filters", "sem resultado")
        expect(self.page.locator(".action-row")).to_have_count(0)
        self.page.locator('[data-act="clear-actions"]').click()
        expect(self.page.locator(".action-detail")).to_contain_text("Ação de teste")
        self.page.locator('[data-act="compare-action"]').click()
        form = self.page.locator("#comparison")
        form.locator('[name="from"]').select_option("2026")
        form.locator('[name="to"]').select_option("2027")
        form.get_by_role("button", name="Comparar").click()
        expect(self.page.locator("main tbody tr")).to_have_count(1)
        expect(self.page.locator("main tbody")).to_contain_text("25%")

    def test_04_oportunidades(self):
        self.page.clock.set_fixed_time(datetime(2026, 12, 7, 15, tzinfo=timezone.utc))
        self.open("oportunidades")
        expect(self.page.get_by_role("button", name=re.compile("^Vencendo em 15 dias"))).to_be_visible()
        expect(self.page.locator(".radar-strip")).to_have_count(0)
        expect(self.page.locator(".radar-quick button span")).to_have_text(["11", "4", "4", "3"])
        expect(self.page.locator(".radar .funding-card")).to_have_count(11)
        self.page.get_by_role("button", name=re.compile("^Abertos")).click()
        expect(self.page.locator(".filter-chips")).to_contain_text("Abertos")
        expect(self.page.get_by_role("heading", name=re.compile("^TED [0-9]"))).to_have_count(0)
        expect(self.page.locator(".radar .funding-card")).to_have_count(7)
        self.page.locator('.filter-chips [data-id="radar-filters:prazo"]').click()
        expect(self.page.locator(".radar .funding-card")).to_have_count(11)
        self.page.get_by_role("button", name=re.compile("^Vencendo em 15 dias")).click()
        expect(self.page.locator(".radar .funding-card")).to_have_count(1)
        expect(self.page.locator(".radar .funding-card")).to_contain_text("MAI/DAI")
        self.page.get_by_role("button", name=re.compile("^Encerrados")).click()
        expect(self.page.locator(".radar .funding-card")).to_have_count(1)
        expect(self.page.locator(".radar .funding-card")).to_contain_text("Prazo encerrado")
        self.page.locator('[data-id="radar-filters:prazo"]').click()
        self.page.locator('[data-act="radar-group"][data-id="ted"]').click()
        expect(self.page.locator(".radar .funding-card")).to_have_count(3)
        ted = self.page.locator(".radar .funding-card").filter(has_text="TED 238/2026")
        expect(ted).to_contain_text("4.950.000,00")
        self.search("filters", "oportunidade de teste")
        expect(self.page.locator("main tbody tr")).to_have_count(1)
        self.search("filters", "sem resultado")
        expect(self.page.locator("main tbody tr")).to_have_count(0)

    def test_05_financiamento(self):
        self.open("financiamento")
        expect(self.page.locator(".funding-card")).to_have_count(25)
        self.search("funding-filters", "BNDES")
        expect(self.page.locator(".funding-card").first).to_contain_text("BNDES")
        self.page.locator('[data-act="funding-clear"]').click()
        expect(self.page.locator(".funding-card")).to_have_count(25)

    def test_06_conect_oficina_e_governanca(self):
        self.open("conect")
        expect(self.page.locator(".action-metrics strong")).to_have_text(["1", "0", "0"])
        self.search("conect-filters", "sem resultado")
        expect(self.page.locator("main")).to_contain_text("Nenhum projeto encontrado")
        self.open("oficina")
        expect(self.page.locator(".workshop-routes article")).to_have_count(4)
        self.page.locator(".workshop-routes [data-act=regional-new]").first.click()
        expect(self.page.locator("#dialog")).to_be_visible()
        self.page.press("#dialog", "Escape")
        expect(self.page.locator("#dialog")).to_be_hidden()
        self.open("incidencia")
        expect(self.page.locator("main")).to_contain_text("Incidência de teste")
        self.open("referencias")
        expect(self.page.locator("main")).to_contain_text("Fonte de teste")
        self.open("revisao")
        expect(self.page.locator("main .item")).to_have_count(3)
        self.page.locator('[data-act="review-a"]').click()
        review = self.page.get_by_role("dialog", name="Registrar revisão humana")
        expect(review).to_be_visible()
        review.get_by_label("Nome do revisor").fill("Revisor de teste")
        review.get_by_label("Resultado").select_option("Aprovado")
        review.get_by_label("Justificativa e condições do encaminhamento").fill(
            "Evidência conferida no ambiente de teste."
        )
        review.get_by_role("button", name="Salvar").click()
        expect(review).to_be_hidden()
        self.page.reload()
        expect(self.page.locator("main")).to_contain_text("Revisor de teste")

    def test_07_mobile(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.open()
        menu = self.page.get_by_role("button", name="Menu")
        expect(menu).to_have_attribute("aria-expanded", "false")
        menu.click()
        self.page.locator('#nav a[href="#oficina"]').click()
        expect(self.page.locator("main h1")).to_have_text("Oficina de Projetos")
        expect(menu).to_have_attribute("aria-expanded", "false")

    def test_08_persistencia_e_concorrencia(self):
        endpoint = self.url + "/api/atlas"
        api = self.page.request
        before = api.get(endpoint).json()
        headers = {"Origin": self.url}
        payload = {"revision": before["revision"], "data": {
            key: before["data"][key] for key in ("o", "f", "i")
        }}
        updated = api.put(endpoint, headers=headers, data=payload)
        self.assertEqual(updated.status, 200)
        self.assertEqual(updated.json(), {"revision": before["revision"] + 1})
        self.assertEqual(api.put(endpoint, headers=headers, data=payload).status, 409)
        self.assertEqual(api.put(endpoint, data=payload).status, 403)
        self.assertEqual(api.get(endpoint).json()["data"], before["data"])

    @unittest.skipUnless(os.getenv("INTEGRA_TEST_ORIGIN"), "API Integra real não configurada")
    def test_09_conect_integra_e_oficina(self):
        self.open("conect")
        self.page.get_by_role("button", name="Consultar ativos e fontes").click()
        dialog = self.page.get_by_role("dialog", name="Portal Integra")
        dialog.get_by_label("Tipo de ativo").select_option("laboratorio")
        dialog.get_by_role("button", name="Buscar ativos", exact=True).click()
        dialog.get_by_role("button", name="Comparar fontes").first.click()
        expect(dialog.get_by_text("Estimativa", exact=True).first).to_be_visible()
        dialog.get_by_role("button", name="Preparar rascunho").first.click()
        draft = self.page.get_by_role("dialog", name="Rascunho de financiamento")
        expect(draft).to_be_visible()
        title = draft.get_by_label("Título").input_value()
        draft.get_by_role("button", name="Salvar").click()
        expect(self.page.locator("main h1")).to_have_text("Oficina de Projetos")
        expect(self.page.get_by_role("heading", name=title)).to_be_visible()
        self.open("revisao")
        expect(self.page.get_by_role("heading", name=title)).to_be_visible()
        expect(self.page.locator("main .item").filter(has_text=title)).to_contain_text("Estimativa")


    @unittest.skipUnless(os.getenv("INTEGRA_TEST_ORIGIN"), "API EPCT real não configurada")
    def test_10_epct_waterfall_proveniencia_exportacao_e_ranking(self):
        self.open("ifpb")
        expect(self.page.get_by_role("img", name=re.compile("Gráfico em cascata"))).to_be_visible()
        self.page.get_by_role("tab", name="Tabela", exact=True).click()
        group = self.page.get_by_role("tabpanel", name="Tabela")
        expect(group).to_contain_text("957.430.524")
        group.get_by_role("button", name="Proveniência").first.click()
        drawer = self.page.get_by_role("dialog", name="Proveniência")
        expect(drawer.get_by_role("link", name=re.compile("documento oficial"))).to_be_visible()
        drawer.get_by_role("button", name="Fechar").click()
        self.page.get_by_role("tab", name="Fontes e Metodologia").click()
        expect(self.page.get_by_role("tabpanel", name="Fontes e Metodologia")).to_contain_text("Relatório-Geral")
        self.page.get_by_role("tab", name="Exportar CSV/JSON").click()
        for format in ("csv", "json"):
            with self.page.expect_download() as event:
                self.page.get_by_role("link", name="Baixar " + format.upper()).click()
            download = event.value
            self.assertEqual(download.suggested_filename, "ifpb-conciliacao-2027." + format)
            self.assertIn("957430524", download.path().read_text())
        self.page.get_by_role("link", name="Consultar LOA 2026").click()
        row = self.page.get_by_role("row").filter(has_text="20RL · RP 2")
        expect(row).to_contain_text("Preliminar")
        row.get_by_role("button", name="Proveniência").click()
        self.page.get_by_role("button", name="Enviar para Revisão Humana").click()
        expect(self.page.get_by_role("heading", name="Revisão humana")).to_be_visible()
        expect(self.page.get_by_text("Conferir · 20RL · RP 2")).to_be_visible()

        self.open("rede-epct")
        expect(self.page.locator("meter").first).to_be_visible()
        self.page.get_by_label("Região").select_option("Nordeste")
        self.page.locator("select[name=metrica]").select_option("orcamento_por_estudante")
        self.page.get_by_role("button", name="Aplicar filtros").click()
        expect(self.page.get_by_text("Indisponível (aguardando PNP)", exact=False).first).to_be_visible()
        self.page.get_by_role("tab", name="Tabela", exact=True).click()
        table = self.page.get_by_role("tabpanel", name="Tabela")
        expect(table).to_contain_text("IFPB")
        expect(table).not_to_contain_text("UFPB")
        expect(table).not_to_contain_text("IFRS")
        self.page.get_by_role("link", name="UFPB · UO 26240").click()
        expect(self.page.get_by_role("heading", name="Programa 5113 · Ensino Superior")).to_be_visible()
        expect(self.page.get_by_role("main")).to_contain_text("71160010")


    def test_11_busca_global_foco_e_rodape(self):
        self.open()
        self.page.keyboard.press("Control+k")
        dialog = self.page.get_by_role("dialog", name="Busca global")
        query = dialog.get_by_role("searchbox")
        expect(query).to_be_focused()
        query.fill("20RL")
        dialog.get_by_role("button", name=re.compile("20RL.*26417")).first.click()
        expect(self.page.locator("#official-action-list tbody tr")).to_have_count(1)
        expect(self.page.locator("#official-filters .filter-chips")).to_contain_text("26417")
        self.page.locator('[data-id="official-filters:uo"]').click()
        expect(self.page.locator('[data-id="official-filters:uo"]')).to_have_count(0)
        expect(self.page.get_by_role("contentinfo")).to_contain_text("© 2026 Instituto Horizonte Público")
        if os.getenv("INTEGRA_TEST_ORIGIN"):
            self.page.locator("#institution-focus").select_option("universidades")
            expect(self.page.get_by_role("heading", name="Programa 5113 · Ensino Superior")).to_be_visible()
            self.page.keyboard.press("Control+k")
            query.fill("71160007")
            dialog.get_by_role("button", name=re.compile("71160007")).click()
            expect(self.page.locator("#emenda-71160007")).to_be_focused()
            expect(self.page.locator("#institution-focus")).to_have_value("ifpb")
            asset = self.page.request.get(self.url + "/api/v1/integra/ativos?sigla=IFPB&tipo=laboratorio&limite=1").json()[0]
            self.page.keyboard.press("Control+k")
            query.fill(asset["titulo"][:120])
            dialog.get_by_role("button", name=re.compile("Portal Integra")).first.click()
            expect(self.page.get_by_role("dialog", name="Portal Integra")).to_contain_text(asset["titulo"])

    def test_12_seguranca_e_cors(self):
        api = self.page.request
        headers = api.get(self.url).headers
        self.assertEqual(headers["x-frame-options"], "DENY")
        self.assertEqual(headers["x-content-type-options"], "nosniff")
        self.assertEqual(headers["referrer-policy"], "strict-origin-when-cross-origin")
        endpoint = self.url + "/api/atlas"
        origin = "https://atlas.horizontepublico.org"
        ok = api.fetch(endpoint, method="OPTIONS", headers={
            "Origin": origin, "Access-Control-Request-Method": "GET",
        })
        self.assertEqual(ok.status, 204)
        self.assertEqual(ok.headers["access-control-allow-origin"], origin)
        for untrusted in ("https://example.org", "https://atlas.horizontepublico.org.example.org", "null"):
            denied = api.get(endpoint, headers={"Origin": untrusted})
            self.assertEqual(denied.status, 403)
            self.assertNotIn("access-control-allow-origin", denied.headers)
        writing = api.fetch(endpoint, method="OPTIONS", headers={
            "Origin": origin, "Access-Control-Request-Method": "PUT",
        })
        self.assertEqual(writing.status, 403)
        client = api.get(self.url + "/atlas.js").text()
        self.assertNotIn("SERVICE_TOKEN", client)
        if os.getenv("INTEGRA_API_TOKEN"):
            self.assertNotIn(os.environ["INTEGRA_API_TOKEN"], client)


class DocumentaryFallback(unittest.TestCase):
    setUp = Regressao.setUp
    tearDown = Regressao.tearDown
    open = Regressao.open
    @classmethod
    def setUpClass(cls):
        from unittest.mock import patch

        with patch.dict(os.environ, {"INTEGRA_TEST_ORIGIN": "", "INTEGRA_API_TOKEN": ""}):
            Regressao.setUpClass.__func__(cls)

    def test_documentary_fallback(self):
        response = self.page.request.get(self.url + "/api/v1/educacao/epct/ranking?uo=26417")
        self.assertEqual(response.status, 200)
        self.assertEqual(response.headers["x-atlas-data-mode"], "referencia-documental")
        row, = response.json()["dados"]
        self.assertEqual(row["dotacao_propria"], 949282146)
        self.assertIsNone(row["matriculas_totais"])
        self.assertEqual(self.page.request.get(self.url + "/api/v1/health").status, 503)
        self.open("ifpb")
        expect(self.page.get_by_role("img", name=re.compile("Gráfico em cascata"))).to_be_visible()
        self.open("universidades-federais")
        expect(self.page.get_by_role("main")).to_contain_text("71160010")
        self.open("financiamento")
        expect(self.page.locator(".funding-card")).to_have_count(25)
        self.open("oficina")
        expect(self.page.get_by_role("heading", name="Oficina de Projetos")).to_be_visible()
        self.page.keyboard.press("Control+k")
        expect(self.page.get_by_role("dialog", name="Busca global")).to_be_visible()


if __name__ == "__main__":
    unittest.main(verbosity=2)
