"""Critérios financeiros e contratos do piloto com PostgreSQL descartável."""
import os
import unittest
from datetime import date
from decimal import Decimal
from unittest.mock import patch

from fastapi.testclient import TestClient

from epct.import_pnp import Enrollment
from epct.seed import ACTIONS, GLOBAL, IFPB, budget_rows
from integra.api import app
from integra.db import connect


class Governance(unittest.TestCase):
    def test_health_sem_banco_configurado(self):
        with patch.dict(os.environ, {"INTEGRA_DATABASE_URL": ""}):
            self.assertEqual(TestClient(app).get("/api/v1/health").status_code, 503)

    def test_conciliacao_global(self):
        proposal, adjustment, amendments, cancellation, sector = GLOBAL[IFPB]
        self.assertEqual(proposal + adjustment + amendments + cancellation, sector)
        self.assertEqual(sector, 957430524)

    def test_subtotal_5112(self):
        self.assertEqual(sum(value for _, _, value in ACTIONS[IFPB]), 77508768)

    def test_prudencia_e_ausencia(self):
        rows = list(budget_rows())
        prelim = [row for row in rows if row[2] == 2026 or row[4] == "acao-21B3-gnd4"]
        self.assertEqual(len(prelim), 4)
        self.assertTrue(all(row[14] == "preliminar" for row in prelim))
        pnp = Enrollment(uo_codigo=IFPB, exercicio=2025, nivel_modalidade="total", matriculas_totais="")
        self.assertIsNone(pnp.matriculas_totais)
        self.assertIsNone(pnp.matriculas_equivalentes)


@unittest.skipUnless(os.getenv("EPCT_TEST_DATABASE"), "Banco PostgreSQL descartável não configurado")
class EducationAPI(unittest.TestCase):
    def setUp(self):
        self.settings = self.enterContext(patch.dict(os.environ, {"INTEGRA_API_TOKEN": "test-epct"}))
        self.client = TestClient(app, headers={"Authorization": "Bearer test-epct"})

    def get(self, route, **params):
        response = self.client.get("/api/v1/educacao/" + route, params=params)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()["dados"]

    def test_health_com_postgres_real(self):
        response = TestClient(app).get("/api/v1/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok", "postgresql": "disponivel"})

    def test_antidupla_contagem_e_proveniencia(self):
        item, = self.get("epct/indicadores", uo=IFPB)
        self.assertEqual(Decimal(item["dotacao_propria"]), 949282146)
        self.assertEqual(Decimal(item["recursos_descentralizados_ted"]), 4950000)
        self.assertIsNone(item["ted_valor_executado"])
        self.assertIsNone(item["matriculas_totais"])
        self.assertIsNone(item["orcamento_por_estudante"])
        ted, = self.get("epct/ted", uo=IFPB, exercicio=2026)
        self.assertEqual(ted["numero_ted"], "238/2026")
        self.assertTrue(ted["url_origem"].startswith("https://www.gov.br/"))

    def test_separacao_ranking_e_preliminares(self):
        rows = self.get("epct/ranking", limite=100, metrica="orcamento_por_estudante")
        self.assertGreaterEqual(len(rows), 41)
        self.assertNotIn("26240", [r["uo_codigo"] for r in rows])
        self.assertTrue(all(r["estado_metrica"] == "indisponivel" for r in rows))
        ufpb, = self.get("universidades", uo="26240")
        self.assertEqual({r["acao"] for r in ufpb["acoes"]}, {"20RK", "4002", "20GK", "21D7"})
        self.assertEqual(ufpb["emendas"][0]["numero_emenda"], "71160010")
        rows = self.get("epct/orcamento", uo=IFPB, exercicio=2026)
        self.assertEqual(len(rows), 3)
        self.assertTrue(all(r["estado_validacao"] == "preliminar" for r in rows))
        rows = self.get("epct/orcamento", uo=IFPB, acao="21B3")
        self.assertEqual({r["gnd"]: r["estado_validacao"] for r in rows}, {None: "validado", 4: "preliminar"})
        self.assertEqual(self.client.get("/api/v1/educacao/epct/comparativos?comparar_com=26240").status_code, 422)

    def test_denominador_zero_nao_gera_indicador(self):
        with connect() as db:
            db.execute("""INSERT INTO epct_matriculas_pnp
                (uo_codigo,exercicio,nivel_modalidade,matriculas_totais,fonte_primaria,url_origem,data_referencia,estado_validacao)
                VALUES (%s,2099,'total',0,'Teste','https://www.gov.br/',%s,'validado')""", (IFPB, date(2099,1,1)))
        try:
            row, = self.get("epct/ranking", uo=IFPB, exercicio_pnp=2099)
            self.assertEqual(row["matriculas_totais"], 0)
            self.assertIsNone(row["orcamento_por_estudante"])
        finally:
            with connect() as db:
                db.execute("DELETE FROM epct_matriculas_pnp WHERE uo_codigo=%s AND exercicio=2099", (IFPB,))

    def test_docs_e_listagens(self):
        response = self.client.get("/openapi.json").json()
        self.assertTrue(response["openapi"].startswith("3.1."))
        self.assertEqual(sum(key.startswith("/api/v1/educacao/") for key in response["paths"]), 10)
        self.assertEqual(self.client.get("/docs").status_code, 200)
        for route in ("instituicoes", "campi", "matriculas", "orcamento", "emendas", "ted",
                      "indicadores", "ranking", "comparativos"):
            self.assertLessEqual(len(self.get("epct/" + route, limite=1)), 1)
