"""Carga documental da Fase 4, com identificadores e recortes explícitos."""
import json
from pathlib import Path

from dotenv import load_dotenv

from integra.db import connect, migrate

DOC = "https://legis.senado.gov.br/sdleg-getter/documento/download/4f5dd831-0f22-49d7-853a-91f8f0b0c98a?ts=1796246444326&disposition=inline"
MPO = "https://www.gov.br/planejamento/pt-br/assuntos/orcamento/orcamentos-anuais/2027/"
V2 = MPO + "volume2finalploa2027_momento5000_siopproducao202608281858.pdf/@@display-file/file"
V5 = MPO + "volume5finalploa2027_momento5000_siopproducao202608281858.pdf/@@display-file/file"
LOA = "https://www.gov.br/planejamento/pt-br/assuntos/orcamento/orcamentos-anuais/2026#loa"
TED = "https://www.gov.br/incra/pt-br/centrais-de-conteudos/publicacoes/editais-de-licitacoes/termo-de-execucao-descentralizada/2026/ted_termo_de_execucao_238_2026_incra_ifpb.pdf/@@display-file/file"
INFORMATIVO = "https://www25.senado.leg.br/documents/150599582/159576811/Informativo++Conjunto+emendas+apresentadas+LOA+2027/a94dc2a6-d8b8-4483-984e-cd226022ff1b"
IFPB, UFPB = "26417", "26240"
STAGES = ("ploa_executivo", "ajustes_preliminares", "acrescimos_parlamentares", "cancelamentos_setoriais", "relatorio_setorial")
TITLES = ("Proposta do Executivo", "Ajustes preliminares", "Acréscimos parlamentares", "Cancelamentos setoriais", "Relatório setorial")
GLOBAL = {
    IFPB: (949282146, -951632, 9100010, 0, 957430524),
    "26418": (912572534, -1083490, 3500001, 0, 914989045),
    "26419": (815145330, -1245078, 6295449, 0, 820195701),
    "26420": (532146204, None, None, None, None),
}
ACTIONS = {
    IFPB: (
        ("20RL", "Funcionamento das Instituições da Rede Federal de Educação Profissional, Científica e Tecnológica", 49475302),
        ("2994", "Assistência aos Estudantes da Rede Federal de Educação Profissional, Científica e Tecnológica", 10040557),
        ("20RG", "Reestruturação e Modernização da Rede Federal", 6122851),
        ("21IV", "Apoio à Alimentação do Estudante", 4800000),
        ("21IH", "Assistência para Atendimento a Pessoas com Deficiência", 4446388),
        ("21B3", "Fomento a Ensino, Pesquisa, Extensão, Inovação e Sustentabilidade", 2623670),
    ),
    UFPB: (
        ("20RK", "Funcionamento de Instituições Federais de Ensino Superior", 100808590),
        ("4002", "Assistência ao Estudante de Ensino Superior", 50939561),
        ("20GK", "Fomento às Ações de Graduação, Pós-Graduação, Ensino, Pesquisa e Extensão", 12699400),
        ("21D7", "Apoio à Educação a Distância", 210733),
    ),
}
REGIONS = {uf: region for region, ufs in [
    ("Nordeste", "AL BA CE MA PB PE PI RN SE"), ("Norte", "AC AP AM PA RO RR TO"),
    ("Centro-Oeste", "DF GO MT MS"), ("Sudeste", "ES MG RJ SP"), ("Sul", "PR RS SC"),
] for uf in ufs.split()}
CMO = ("CMO · Relatório Setorial da Área III", DOC, "2026-12-02")
PLOA = ("MPO/SIOP · PLOA 2027, Volume II", V2 + "#page=55", "2026-08-31")


def budget_rows():
    for uo, values in GLOBAL.items():
        for stage, title, value in zip(STAGES, TITLES, values, strict=True):
            note = ("Quebra por ação/GND/RP preliminar, aguardando ingestão do anexo de cancelamentos prévios."
                    if uo == IFPB and stage == "ajustes_preliminares" else None)
            yield ("epct", uo, 2027, stage, "total_uo", title, None, None, None, None,
                   value, *CMO, "validado" if value is not None else "indisponivel", note)
    for uo, rows in ACTIONS.items():
        model, program = ("epct", "5112") if uo == IFPB else ("universidade", "5113")
        source = PLOA if uo == IFPB else ("MPO/SIOP · PLOA 2027, Volume V", V5 + "#page=74", "2026-08-31")
        for code, name, value in rows:
            yield (model, uo, 2027, "ploa_executivo", "acao-" + code, name, program, code, None, None,
                   value, *source, "validado", None)
    yield ("epct", IFPB, 2027, "ploa_executivo", "programa-5112", "Programa 5112 · subtotal",
           "5112", None, None, None, 77508768, *PLOA, "validado", "Subtotal das seis ações. Evitar agregação sobreposta.")
    yield ("epct", IFPB, 2027, "ploa_executivo", "acao-21B3-gnd4", "21B3 · Investimentos",
           "5112", "21B3", 4, None, 50000, "MPO/SIOP · PLOA 2027, Volume V", V5 + "#page=437", "2026-08-31",
           "preliminar", "Subrecorte aguardando ingestão analítica. Já incluído no total da ação.")
    for code, key, label, gnd, rp, value in (
        ("20RL", "rp2", "20RL · RP 2", None, 2, 59720000),
        ("20RL", "rp6", "20RL · RP 6", None, 6, 1000000),
        ("21B3", "gnd4", "21B3 · GND 4", 4, None, 120512),
    ):
        yield ("epct", IFPB, 2026, "loa_sancionada", "acao-" + code + "-" + key, label, "5112", code, gnd, rp,
               value, "Lei nº 15.346/2026 · referência para conferência", LOA, "2026-01-14", "preliminar",
               "Referência preliminar. Aguardando ingestão do arquivo oficial neste módulo.")


AMENDMENTS = [
    ("epct", IFPB, "71160007", "Bancada da Paraíba", "12.363.5112.20RG.0025", 4, 7, 90, 9100000, INFORMATIVO, *CMO),
    ("epct", IFPB, "12710009", None, "12.363.5112.20RL.0025", 3, 6, 99, 10, None, *CMO),
    ("universidade", UFPB, "71160010", "Bancada da Paraíba", "12.364.5113.15R3.7005", 4, 7, 90, 5082945, None, *CMO),
]
TED_RECORD = ("26417", "238/2026", "Incra", "Turma de Bacharelado em Zootecnia pelo Pronera",
              "2026-07-06", 4950000, "Incra · Termo de Execução Descentralizada", TED, "2026-07-06")


def institution_rows():
    institutions = json.loads(Path(__file__).with_name("instituicoes.json").read_text())
    return [
        ("universidade" if uo == UFPB else "epct", uo, sigla, name, uf, REGIONS[uf], kind,
         "MPO/SIOP · PLOA 2027, Volume V", V5, "2026-08-31")
        for uo, sigla, name, uf, kind in institutions
    ]


def seed(db):
    institutions = institution_rows()
    with db.cursor() as cur:
        cur.executemany("""INSERT INTO educacao_instituicoes
            (modelo,uo_codigo,sigla,nome_formal,uf,regiao,tipo_instituicao,fonte_primaria,url_origem,data_referencia,estado_validacao)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,'validado') ON CONFLICT DO NOTHING""", institutions)
        cur.executemany("""INSERT INTO epct_orcamento_estagios VALUES
            (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING""", budget_rows())
        cur.executemany("""INSERT INTO epct_emendas VALUES
            (%s,%s,2027,%s,%s,%s,'F',%s,%s,%s,8,'1000','Pela Aprovação',%s,%s,%s,%s,%s,'validado')
            ON CONFLICT DO NOTHING""", AMENDMENTS)
    db.execute("""INSERT INTO epct_teds
        (uo_beneficiaria,numero_ted,orgao_descentralizador,objeto,assinado_em,valor_pactuado,
        fonte_primaria,url_origem,data_referencia,estado_validacao)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,'validado')
        ON CONFLICT DO NOTHING""", TED_RECORD)


if __name__ == "__main__":
    load_dotenv()
    migrate()
    with connect() as connection:
        seed(connection)
