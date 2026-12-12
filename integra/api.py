"""API de leitura e análise do Portal Integra no Atlas."""
import os
from datetime import date, datetime
from hmac import compare_digest
from typing import Annotated, Literal
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Query
from pydantic import AnyHttpUrl, BaseModel, Field
from psycopg import OperationalError
from psycopg.types.json import Jsonb
from starlette.responses import JSONResponse

from epct.api import router as education_router

from .db import connect
from .match import rank

load_dotenv()
app = FastAPI(title="Atlas IHP · Portal Integra", version="1.0.0")
prefix = "/api/v1/integra"
Kind = Literal["pesquisador", "laboratorio", "tecnologia", "projeto"]


class Fonte(BaseModel):
    id: str = Field(min_length=1, max_length=180, pattern=r"^[A-Za-z0-9_.:-]+$")
    tipo: Literal["fundo", "edital", "acao_ploa", "ted"]
    titulo: str = Field(min_length=1, max_length=300)
    descricao: str = Field(max_length=3000)
    url: AnyHttpUrl
    situacao: Literal["a_confirmar", "proposta_orcamentaria", "precedente", "fluxo_continuo"] = "a_confirmar"
    prazo: date | None = None
    uo: str | None = Field(default=None, pattern=r"^[0-9]{5}$")
    acao: str | None = Field(default=None, pattern=r"^[0-9A-Z]{4}$")


class Consulta(BaseModel):
    direcao: Literal["oportunidade_para_ict", "ativo_para_fonte"]
    sigla: str = Field(default="IFPB", pattern=r"^[A-Z0-9-]{2,20}$")
    ativo_tipo: Kind | None = None
    ativo_id: int | None = Field(default=None, ge=1)
    fontes: list[Fonte] = Field(min_length=1, max_length=100)
    proponente: Literal["ict_federal", "fundacao_apoio", "parceiro_privado"] = "ict_federal"
    limite: int = Field(default=10, ge=1, le=20)


def authorize(authorization: Annotated[str | None, Header()] = None):
    key = os.getenv("INTEGRA_API_TOKEN")
    if not key:
        raise HTTPException(503, "Serviço ainda sem autenticação configurada")
    if not compare_digest((authorization or "").encode(), ("Bearer " + key).encode()):
        raise HTTPException(401, "Credencial inválida")


app.include_router(education_router, dependencies=[Depends(authorize)])

@app.get("/api/v1/health", tags=["Operação"], responses={503: {"description": "PostgreSQL indisponível"}})
def health():
    if not os.getenv("INTEGRA_DATABASE_URL"):
        raise HTTPException(503, "Conexão PostgreSQL não configurada")
    with connect(connect_timeout=3, options="-c statement_timeout=3000") as db:
        db.execute("SELECT 1").fetchone()
    return {"status": "ok", "postgresql": "disponivel"}


@app.exception_handler(OperationalError)
async def unavailable(_request, _exc):
    return JSONResponse({"detail": "Banco Integra indisponível"}, status_code=503)


@app.get(prefix + "/instituicoes", dependencies=[Depends(authorize)])
def institutions():
    with connect() as db:
        return db.execute("""SELECT id,sigla,uo_codigo,uf,regiao,base_url,modo_coleta,
                          ultima_coleta_em,status_conector FROM integra_instituicoes ORDER BY sigla""").fetchall()


ASSETS = """SELECT a.*, i.sigla, i.uo_codigo, i.uf, i.regiao
            FROM integra_ativos a JOIN integra_instituicoes i ON i.id=a.instituicao_id"""


@app.get(prefix + "/ativos", dependencies=[Depends(authorize)])
def assets(sigla: Annotated[str, Query(pattern=r"^[A-Z0-9-]{2,20}$")] = "IFPB",
           tipo: Kind | None = None, busca: Annotated[str, Query(max_length=120)] = "",
           limite: Annotated[int, Query(ge=1, le=100)] = 30,
           inicio: Annotated[int, Query(ge=0)] = 0):
    with connect() as db:
        return db.execute(ASSETS + """
            WHERE i.sigla=%s AND (%s::text IS NULL OR a.tipo=%s)
            AND position(lower(%s) in lower(concat_ws(' ',a.titulo,a.campus,a.resumo)))>0
            ORDER BY a.titulo,a.tipo,a.id LIMIT %s OFFSET %s
        """, (sigla, tipo, tipo, busca, limite, inicio)).fetchall()


@app.get(prefix + "/coletas", dependencies=[Depends(authorize)])
def collections(sigla: Annotated[str, Query(pattern=r"^[A-Z0-9-]{2,20}$")] = "IFPB",
                limite: Annotated[int, Query(ge=1, le=100)] = 20):
    with connect() as db:
        return db.execute("""SELECT c.id,i.sigla,c.modo,c.inicio,c.fim,c.status,c.contagens,c.erro
            FROM integra_coletas c JOIN integra_instituicoes i ON i.id=c.instituicao_id
            WHERE i.sigla=%s ORDER BY c.id DESC LIMIT %s""", (sigla, limite)).fetchall()


@app.post(prefix + "/matches", dependencies=[Depends(authorize)])
def matches(body: Consulta):
    direct = body.direcao == "ativo_para_fonte"
    if direct and (not body.ativo_id or not body.ativo_tipo):
        raise HTTPException(422, "Informe ID e tipo do ativo")
    if not direct and (body.ativo_id or body.ativo_tipo or len(body.fontes) != 1):
        raise HTTPException(422, "Selecione uma única fonte para pesquisar ativos")
    if len({(item.tipo, item.id) for item in body.fontes}) != len(body.fontes):
        raise HTTPException(422, "Fontes repetidas")
    sources = [item.model_dump(mode="json") for item in body.fontes]
    today = datetime.now(ZoneInfo("America/Fortaleza")).date()
    with connect() as db:
        labs = db.execute(ASSETS + " WHERE i.sigla=%s AND a.tipo='laboratorio' ORDER BY a.id",
                          (body.sigla,)).fetchall()
        if direct:
            items = db.execute(ASSETS + " WHERE i.sigla=%s AND a.tipo=%s AND a.id=%s",
                               (body.sigla, body.ativo_tipo, body.ativo_id)).fetchall()
            if not items:
                raise HTTPException(404, "Ativo não encontrado")
        else:
            items = db.execute(ASSETS + " WHERE i.sigla=%s ORDER BY a.tipo,a.id", (body.sigla,)).fetchall()
        ranked = sorted(rank(items, sources, labs, today, body.proponente),
                        key=lambda row: (row[2]["explicacao_json"]["criterios"]["janela"]["situacao"] == "encerrado",
                                         -row[2]["score_total"], row[1]["id"], row[0]["id"]))
        output = []
        for asset, source, result in ranked[:body.limite]:
            identifier = uuid4()
            result["explicacao_json"]["ativo"] = {k: asset[k] for k in (
                "id", "tipo", "titulo", "campus", "sigla", "uf", "resumo", "url_origem"
            )}
            saved = db.execute("""
                INSERT INTO match_financiamento
                (id,direcao,ativo_tipo,ativo_id,fonte_tipo,fonte_id,score_total,score_tematico,score_elegibilidade,
                 score_trl,score_infraestrutura,score_janela,explicacao_json,lacunas_json,consorcio_sugerido_json)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING *
            """, (identifier, body.direcao, asset["tipo"], asset["id"], source["tipo"], source["id"],
                  *(result["score_" + key] for key in ("total", "tematico", "elegibilidade", "trl",
                                                       "infraestrutura", "janela")),
                  *(Jsonb(result[key]) for key in ("explicacao_json", "lacunas_json", "consorcio_sugerido_json"))))
            output.append(saved.fetchone())
    return output


@app.get(prefix + "/matches/{identifier}", dependencies=[Depends(authorize)])
def get_match(identifier: UUID):
    with connect() as db:
        row = db.execute("SELECT * FROM match_financiamento WHERE id=%s", (identifier,)).fetchone()
    if not row:
        raise HTTPException(404, "Match não encontrado")
    return row
