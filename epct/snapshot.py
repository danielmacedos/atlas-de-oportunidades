"""Gera somente a carga documental pública para a leitura degradada do Worker."""
import json

from .seed import AMENDMENTS, TED_RECORD, budget_rows, institution_rows


def encode(columns, rows):
    return [dict(zip(columns.split(), row, strict=True)) for row in rows]


def snapshot():
    return {
        "institutions": encode(
            "modelo uo_codigo sigla nome_formal uf regiao tipo_instituicao fonte_primaria url_origem data_referencia",
            institution_rows(),
        ),
        "budget": encode(
            "modelo uo_codigo exercicio estagio recorte titulo programa acao gnd rp valor fonte_primaria url_origem "
            "data_referencia estado_validacao nota", budget_rows(),
        ),
        "amendments": encode(
            "modelo uo_codigo numero_emenda autor classificacao gnd rp ma valor url_adicional fonte_primaria url_origem data_referencia",
            AMENDMENTS,
        ),
        "teds": encode(
            "uo_beneficiaria numero_ted orgao_descentralizador objeto assinado_em valor_pactuado fonte_primaria url_origem data_referencia",
            [TED_RECORD],
        ),
    }


if __name__ == "__main__":
    print(json.dumps(snapshot(), ensure_ascii=False, indent=2))
