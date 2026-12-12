"""Testes do normalizador e do motor, sem conexão externa."""
from datetime import date
import unittest

from integra.collector import normalize, unpack
from integra.match import rank


class IntegraTest(unittest.TestCase):
    def test_allowlist_and_idempotent_hash(self):
        raw = {
            "slug": "pesquisadora-publica", "nome": "Pesquisadora Pública",
            "email": "privado@example.org", "cpf": "123.456.789-00", "telefone": "83999999999",
            "textoResumoCvRh": "<b>Energia solar</b> privado@example.org 123.456.789-00",
            "campus": {"nome": "Campus João Pessoa", "endereco": "Endereço não coletado"},
        }
        a = normalize("pesquisador", raw, "https://integra.ifpb.edu.br")
        b = normalize("pesquisador", dict(raw, email="outro@example.org"), "https://integra.ifpb.edu.br")
        self.assertEqual(a["hash_conteudo"], b["hash_conteudo"])
        self.assertIn("Energia solar", a["resumo"])
        for private in ("privado@example.org", "123.456.789-00", "83999999999", "Endereço não coletado"):
            self.assertNotIn(private, str(a))

    def test_pagination_formats(self):
        self.assertEqual(unpack([{"total": 1}, [{"id": 1}]]), ([{"id": 1}], 1))
        self.assertEqual(unpack({"content": [], "totalElements": 0}), ([], 0))

    def test_score_lacunas_consorcio_e_prazo(self):
        asset = {"id": 1, "tipo": "tecnologia", "titulo": "Energia solar fotovoltaica",
                 "resumo": None, "palavras_chave": [], "atributos": {"trl_estimado": None},
                 "url_origem": "https://example.org/ativo", "hash_conteudo": "hash",
                 "campus": "Campus A", "uo_codigo": "26417", "regiao": "Nordeste"}
        lab = dict(asset, id=2, tipo="laboratorio", campus="Campus B")
        source = {"id": "edital", "tipo": "edital", "titulo": "Energia solar", "descricao": "Projetos solares",
                  "situacao": "a_confirmar", "prazo": "2026-12-05"}
        today = date(2026, 12, 6)
        result = next(rank([asset], [source], [lab], today, "ict_federal"))[2]
        self.assertEqual(result["score_janela"], 0)
        self.assertEqual(result["explicacao_json"]["criterios"]["janela"]["situacao"], "encerrado")
        self.assertEqual(result["score_trl"], 0)
        self.assertTrue(any("TRL ausente" in gap for gap in result["lacunas_json"]))
        self.assertEqual(result["score_infraestrutura"], 6)
        self.assertEqual(result["consorcio_sugerido_json"][0]["campus"], "Campus B")
        self.assertAlmostEqual(result["score_total"], sum(result["score_" + key] for key in (
            "tematico", "elegibilidade", "trl", "infraestrutura", "janela"
        )))
        open_source = dict(source, prazo="2026-12-20")
        self.assertEqual(next(rank([asset], [open_source], [], today, "ict_federal"))[2]["score_janela"], 10)
        budget = dict(source, tipo="acao_ploa", uo="26417", acao="21B3", prazo=None,
                      situacao="proposta_orcamentaria")
        proven = dict(asset, atributos={"trl_estimado": 3})
        score = next(rank([proven], [budget], [], today, "ict_federal"))[2]
        self.assertEqual(score["score_trl"], 20)
        self.assertEqual(score["score_elegibilidade"], 25)


if __name__ == "__main__":
    unittest.main()
