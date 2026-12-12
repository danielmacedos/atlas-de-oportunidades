"""Leituras do piloto educacional. Dotação e TED têm consultas independentes."""
from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field

from integra.db import connect

router = APIRouter(prefix="/api/v1/educacao", tags=["Educação"])
UO = Annotated[str, Query(pattern=r"^[0-9]{5}$")]
YEAR = Annotated[int, Query(ge=2000, le=2100)]
ORDER = Literal["asc", "desc"]
STAGE = Literal["ploa_executivo", "ajustes_preliminares", "acrescimos_parlamentares", "cancelamentos_setoriais",
                "relatorio_setorial", "loa_sancionada", "dotacao_atualizada", "empenhado", "liquidado", "pago"]
METRIC = Literal["dotacao_propria", "orcamento_por_estudante", "orcamento_por_matricula_equivalente"]


class Pagination(BaseModel):
    limite: int = Field(50, ge=1, le=100)
    inicio: int = Field(0, ge=0)
    ordem: ORDER = "asc"


class Record(BaseModel):
    model_config = ConfigDict(extra="allow")
    fonte_primaria: str | None = None
    url_origem: str | None = None
    data_referencia: date | None = None
    estado_validacao: Literal["validado", "preliminar", "divergente", "indisponivel"]


class Page(BaseModel):
    dados: list[Record]
    total: int
    limite: int
    inicio: int


def listing(sql, params, page, columns):
    # Identificadores e sentidos vêm exclusivamente de constantes e enumerações.
    with connect() as db:
        total = db.execute(f"SELECT count(*) AS n FROM ({sql}) AS dados", params).fetchone()["n"]
        rows = db.execute(f"SELECT * FROM ({sql}) AS dados ORDER BY {columns} {page.ordem} NULLS LAST, uo_codigo"
                          " LIMIT %s OFFSET %s", (*params, page.limite, page.inicio)).fetchall()
    return {"dados": rows, "total": total, "limite": page.limite, "inicio": page.inicio}


def uo_query(table, uo, page, order, extra="", params=()):
    return listing(f"SELECT * FROM {table} WHERE (%s::text IS NULL OR uo_codigo=%s)" + extra,
                   (uo, uo, *params), page, order)


@router.get("/epct/instituicoes", response_model=Page)
def institutions(page: Annotated[Pagination, Depends()], uo: UO | None = None,
                 uf: Annotated[str | None, Query(pattern=r"^[A-Z]{2}$")] = None,
                 regiao: Annotated[str | None, Query(max_length=32)] = None):
    return uo_query("epct_instituicoes", uo, page, "sigla",
                    " AND (%s::text IS NULL OR uf=%s) AND (%s::text IS NULL OR regiao=%s)",
                    (uf, uf, regiao, regiao))


@router.get("/epct/campi", response_model=Page)
def campuses(page: Annotated[Pagination, Depends()], uo: UO | None = None):
    return uo_query("epct_campi", uo, page, "nome")


@router.get("/epct/matriculas", response_model=Page)
def enrollment(page: Annotated[Pagination, Depends()], uo: UO | None = None, exercicio: YEAR = 2025):
    return listing("""SELECT i.uo_codigo,i.sigla,COALESCE(m.exercicio,%s) AS exercicio,
             m.nivel_modalidade,m.matriculas_totais,m.matriculas_equivalentes,
             m.fonte_primaria,m.url_origem,m.data_referencia,
             COALESCE(m.estado_validacao,'indisponivel') AS estado_validacao
             FROM epct_instituicoes i LEFT JOIN epct_matriculas_pnp m
             ON m.uo_codigo=i.uo_codigo AND m.exercicio=%s
             WHERE (%s::text IS NULL OR i.uo_codigo=%s)""", (exercicio, exercicio, uo, uo), page, "sigla, nivel_modalidade")


@router.get("/epct/orcamento", response_model=Page)
def budget(page: Annotated[Pagination, Depends()], uo: UO | None = None, exercicio: YEAR = 2027,
           estagio: STAGE | None = None, acao: Annotated[str | None, Query(pattern=r"^[0-9A-Z]{4}$")] = None):
    return uo_query("epct_orcamento_estagios", uo, page, "recorte, estagio",
                    """ AND modelo='epct' AND exercicio=%s AND (%s::text IS NULL OR estagio=%s)
                    AND (%s::text IS NULL OR acao=%s)""", (exercicio, estagio, estagio, acao, acao))


@router.get("/epct/emendas", response_model=Page)
def amendments(page: Annotated[Pagination, Depends()], uo: UO | None = None, exercicio: YEAR = 2027):
    return uo_query("epct_emendas", uo, page, "numero_emenda", " AND modelo='epct' AND exercicio=%s", (exercicio,))


@router.get("/epct/ted", response_model=Page)
def teds(page: Annotated[Pagination, Depends()], uo: UO | None = None, exercicio: YEAR | None = None):
    return listing("""SELECT t.*,uo_beneficiaria AS uo_codigo FROM epct_teds t
                    WHERE (%s::text IS NULL OR uo_beneficiaria=%s)
                    AND (%s::integer IS NULL OR extract(year FROM assinado_em)=%s)""",
                   (uo, uo, exercicio, exercicio), page, "numero_ted")


RANKING = """
 SELECT i.uo_codigo,i.sigla,i.uf,i.regiao,i.nome_formal,b.valor AS dotacao_propria,
 b.fonte_primaria,b.url_origem,b.data_referencia,COALESCE(b.estado_validacao,'indisponivel') AS estado_validacao,
 m.matriculas_totais,m.matriculas_equivalentes,m.url_origem AS url_pnp,m.data_referencia AS referencia_pnp,
 %s AS exercicio_orcamento,%s AS exercicio_pnp,%s AS estagio,
 CASE WHEN m.matriculas_totais>0 THEN round(b.valor/m.matriculas_totais,2) END AS orcamento_por_estudante,
 CASE WHEN m.matriculas_equivalentes>0 THEN round(b.valor/m.matriculas_equivalentes,2) END AS orcamento_por_matricula_equivalente
 FROM epct_instituicoes i
 LEFT JOIN epct_orcamento_estagios b ON b.modelo=i.modelo AND b.uo_codigo=i.uo_codigo
   AND b.estagio=%s AND b.exercicio=%s AND b.recorte='total_uo' AND b.estado_validacao='validado'
 LEFT JOIN epct_matriculas_pnp m ON m.uo_codigo=i.uo_codigo AND m.exercicio=%s
   AND m.nivel_modalidade='total' AND m.estado_validacao='validado'
 WHERE (%s::text IS NULL OR i.regiao=%s) AND (%s::text IS NULL OR i.uf=%s)
"""


@router.get("/epct/ranking", response_model=Page)
def ranking(page: Annotated[Pagination, Depends()], exercicio: YEAR = 2027, exercicio_pnp: YEAR = 2025,
            regiao: Annotated[str | None, Query(max_length=32)] = None,
            uf: Annotated[str | None, Query(pattern=r"^[A-Z]{2}$")] = None,
            metrica: METRIC = "dotacao_propria",
            estagio: Literal["ploa_executivo", "relatorio_setorial", "loa_sancionada", "dotacao_atualizada"] = "ploa_executivo",
            uo: UO | None = None):
    result = listing(RANKING + " AND (%s::text IS NULL OR i.uo_codigo=%s)",
                     (exercicio, exercicio_pnp, estagio, estagio, exercicio, exercicio_pnp,
                      regiao, regiao, uf, uf, uo, uo), page, metrica)
    for row in result["dados"]:
        row["estado_metrica"] = "indisponivel" if row[metrica] is None else "validado"
    return result


def totals(db, uo, year, stage, ted_year):
    dotation = db.execute("""SELECT valor FROM epct_orcamento_estagios WHERE modelo='epct'
        AND uo_codigo=%s AND exercicio=%s AND estagio=%s AND recorte='total_uo' AND estado_validacao='validado'""",
                          (uo, year, stage)).fetchone()
    credits = db.execute("""SELECT sum(valor_pactuado) AS pactuado,
        CASE WHEN count(*)=count(valor_executado) THEN sum(valor_executado) END AS executado
        FROM epct_teds WHERE uo_beneficiaria=%s AND extract(year FROM assinado_em)=%s AND estado_validacao='validado'""",
                         (uo, ted_year)).fetchone()
    return {"dotacao_propria": dotation["valor"] if dotation else None,
            "recursos_descentralizados_ted": credits["pactuado"], "ted_valor_executado": credits["executado"]}


@router.get("/epct/indicadores", response_model=Page)
def indicators(page: Annotated[Pagination, Depends()], uo: UO | None = None, exercicio: YEAR = 2027,
               exercicio_pnp: YEAR = 2025, exercicio_ted: YEAR = 2026):
    result = ranking(page, exercicio, exercicio_pnp, uo=uo)
    with connect() as db:
        for item in result["dados"]:
            item.update(totals(db, item["uo_codigo"], exercicio, "ploa_executivo", exercicio_ted))
            item["exercicio_ted"] = exercicio_ted
    return result


@router.get("/epct/comparativos", response_model=Page)
def comparisons(page: Annotated[Pagination, Depends()], uo_base: UO = "26417", exercicio: YEAR = 2027,
                comparar_com: Annotated[str, Query(pattern=r"^[0-9]{5}(,[0-9]{5}){0,19}$")] = "26418,26419"):
    units = list(dict.fromkeys([uo_base, *comparar_com.split(",")]))
    with connect() as db:
        found = db.execute("SELECT uo_codigo FROM epct_instituicoes WHERE uo_codigo=ANY(%s)", (units,)).fetchall()
    if len(found) != len(units):
        raise HTTPException(422, "Comparativos aceitam somente UOs da Rede EPCT")
    return listing("""SELECT i.sigla,b.* FROM epct_orcamento_estagios b JOIN epct_instituicoes i
        ON b.uo_codigo=i.uo_codigo AND b.modelo=i.modelo
        WHERE b.uo_codigo=ANY(%s) AND b.exercicio=%s AND b.recorte='total_uo'""",
                   (units, exercicio), page, "uo_codigo, estagio")


@router.get("/universidades", response_model=Page)
def universities(page: Annotated[Pagination, Depends()], uo: UO | None = None, exercicio: YEAR = 2027):
    result = uo_query("universidades_federais", uo, page, "sigla")
    with connect() as db:
        for row in result["dados"]:
            params = (row["uo_codigo"], exercicio)
            row["acoes"] = db.execute("""SELECT * FROM epct_orcamento_estagios WHERE modelo='universidade'
                AND uo_codigo=%s AND exercicio=%s ORDER BY acao""", params).fetchall()
            row["emendas"] = db.execute("""SELECT * FROM epct_emendas WHERE modelo='universidade'
                AND uo_codigo=%s AND exercicio=%s ORDER BY numero_emenda""", params).fetchall()
    return result
