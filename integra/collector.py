"""Coleta somente rotas públicas observadas e cartões Metabase autorizados."""
import argparse
import asyncio
import hashlib
import json
import os
import re
from html import unescape
from urllib.parse import quote, urlsplit

import httpx
from dotenv import load_dotenv
from psycopg.types.json import Jsonb

from .db import connect

FEEDS = (
    ("pesquisador", "portfolio/pessoa", {}),
    ("laboratorio", "portfolio/infraestrutura", {"tipo": "Laboratorio", "representacao": "listagem"}),
    ("tecnologia", "inovacao/vitrine", {}),
    ("projeto", "portfolio/projeto-institucional", {}),
    ("projeto", "parcerias/organizacao", {"comParceriasEfetivadas": "true"}),
)
CONTACT = re.compile(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?<!\d)\d{3}[. ]?\d{3}[. ]?\d{3}[- ]?\d{2}(?!\d)|(?<!\d)(?:\+55\s*)?(?:\(\d{2}\)\s*|\d{2}\s+)?\d{4,5}-\d{4}(?!\d)|(?<!\d)\+?\d{8,}(?!\d)", re.I)


def clean(value, limit=3000):
    if not isinstance(value, str):
        return None
    text = re.sub(r"<[^>]*>", " ", unescape(value))
    text = CONTACT.sub("[dado suprimido]", text)
    return " ".join(text.split())[:limit] or None


def terms(value):
    if isinstance(value, str):
        value = re.split(r"[,;\n]", value)
    if not isinstance(value, list):
        return []
    return sorted(set(
        item for entry in value[:100]
        if (item := clean(entry.get("nome") if isinstance(entry, dict) else entry, 160))
    ))


def normalize(kind, row, base, partnership=False):
    slug = row.get("slug")
    slug = slug if isinstance(slug, str) and re.fullmatch(r"[a-zA-Z0-9_-]{1,180}", slug) else None
    external = slug if kind in ("pesquisador", "tecnologia") else row.get("id")
    external = str(external) if external is not None else ""
    if not re.fullmatch(r"[a-zA-Z0-9_.-]{1,180}", external):
        return None
    campus = row.get("campus")
    campus = clean((campus.get("nome") if isinstance(campus, dict) else campus) or row.get("campusNome"), 180)
    title = clean(row.get("nome") or row.get("titulo"), 300)
    description = clean(row.get("descricao") or row.get("resumo"))
    keywords = terms(row.get("palavrasChave"))
    attrs = {}
    if kind == "pesquisador":
        path = "/p/" + slug
        description = clean(row.get("textoResumoCvRh"))
        attrs = {"areas_atuacao": terms(row.get("areasAtuacao")), "formacao_resumo": description}
    elif kind == "laboratorio":
        path = "/ecossistema/laboratorios/" + slug if slug else "/ecossistema/laboratorios"
        label = (clean(row.get("tipo"), 80) or "").lower()
        category = next((code for word, code in (
            ("maker", "maker"), ("analítica", "central_analitica"),
            ("pesquisa", "pesquisa"), ("ensino", "ensino"), ("inovação", "ambiente_inovacao"),
        ) if word in label or word in (description or "").lower()), None)
        attrs = {"tipo": category, "equipamentos": terms(row.get("listaEquipamentos") or row.get("equipamentos")),
                 "servicos_tecnicos": terms(row.get("listaServicos") or row.get("servicos"))}
    elif kind == "tecnologia":
        path = "/vitrine/" + slug
        label = (clean(row.get("tipoPropriedadeIntelectual"), 80) or "").lower()
        category = next((code for word, code in (
            ("utilidade", "modelo_utilidade"), ("patente", "patente"), ("software", "software"),
            ("marca", "marca"), ("ptt", "ptt"),
        ) if word in label), None)
        trl = row.get("trl")
        attrs = {"tipo": category, "trl_estimado": trl if type(trl) is int and 1 <= trl <= 9 else None}
        keywords += terms(row.get("categorias")) + terms(row.get("setoresAplicacao"))
    else:
        path = "/parceria/" + quote(external) if partnership else "/ecossistema/projeto-institucional/" + quote(external)
        if partnership:
            external = "parceria-" + external
        attrs = {"natureza": (clean(row.get("tipoDescricao"), 100) or "parceria") if partnership else clean(row.get("natureza"), 100),
                 "organizacoes_parceiras": terms(row.get("organizacoesParceiras")),
                 "valor_mobilizado": None, "status": clean(row.get("status") or row.get("etapaDescricao"), 100)}
    if not title:
        return None
    normalized = {"tipo": kind, "identificador_externo": external, "titulo": title, "campus": campus,
                  "resumo": description, "palavras_chave": list(dict.fromkeys(keywords)),
                  "atributos": attrs, "url_origem": base + path}
    return with_hash(normalized)


def with_hash(record):
    payload = {key: value for key, value in record.items() if key != "hash_conteudo"}
    return {**payload, "hash_conteudo": hashlib.sha256(
        json.dumps(payload, ensure_ascii=False, sort_keys=True).encode()
    ).hexdigest()}


def unpack(payload):
    if isinstance(payload, list) and len(payload) == 2 and isinstance(payload[0], dict) and isinstance(payload[1], list):
        return payload[1], int(payload[0]["total"])
    if isinstance(payload, dict) and isinstance(payload.get("content"), list):
        return payload["content"], int(payload["totalElements"])
    raise ValueError("Formato de paginação desconhecido")


async def fetch_json(client, method, url, **kwargs):
    for attempt in range(3):
        await asyncio.sleep(0.35)
        try:
            response = await client.request(method, url, **kwargs)
            if response.status_code != 429 and response.status_code < 500:
                response.raise_for_status()
                return response.json()
            if attempt == 2:
                response.raise_for_status()
            delay = response.headers.get("Retry-After", "")
        except httpx.TransportError:
            if attempt == 2:
                raise
            delay = ""
        await asyncio.sleep(min(int(delay), 60) if delay.isdigit() else 2 ** attempt)


def https_origin(url):
    parsed = urlsplit(url)
    if parsed.scheme != "https" or not parsed.hostname or parsed.netloc != parsed.hostname or parsed.path not in ("", "/") or parsed.query or parsed.fragment:
        raise ValueError("Use uma origem HTTPS institucional sem caminho")
    return url.rstrip("/")


async def pages(client, inst, limit, offset):
    base = https_origin(inst["base_url"])
    if inst["modo_coleta"] == "publico" or os.getenv("INTEGRA_METABASE_ENABLED", "false").lower() != "true":
        for kind, feed, filters in FEEDS:
            start = offset
            for _ in range(limit):
                payload = await fetch_json(client, "GET", base + "/api/" + feed + "/data",
                                           params={"start": start, "length": 20, **filters})
                rows, total = unpack(payload)
                if feed == "parcerias/organizacao":
                    partnerships = [
                        {**project, "organizacoesParceiras": [organization.get("nome")]}
                        for organization in rows if isinstance(organization, dict)
                        for project in (organization.get("parcerias") or [])
                        if isinstance(project, dict) and project.get("ativo") is True
                    ]
                    yield kind, True, partnerships
                else:
                    yield kind, False, rows
                start += len(rows)
                if not rows or start >= total:
                    break
    else:
        prefix = "INTEGRA_" + inst["sigla"] + "_METABASE_"
        origin = os.getenv(prefix + "URL")
        token = os.getenv(prefix + "KEY")
        cards = os.getenv(prefix + "CARDS")
        if not (origin and token and cards):
            raise LookupError("Metabase aguarda URL, chave e cartões autorizados")
        card_map = json.loads(cards)
        for kind in dict.fromkeys(kind for kind, _, _ in FEEDS):
            card = card_map.get(kind)
            if type(card) is not int or card < 1:
                raise ValueError("Configure um cartão inteiro positivo por tipo")
            rows = await fetch_json(client, "POST", https_origin(origin) + f"/api/card/{card}/query/json",
                                    headers={"X-API-Key": token}, json={})
            if not isinstance(rows, list):
                raise ValueError("Cartão Metabase não retornou linhas JSON")
            yield kind, False, rows[offset:offset + limit * 20]


UPSERT = """
INSERT INTO integra_ativos
(tipo,instituicao_id,identificador_externo,titulo,campus,resumo,palavras_chave,atributos,url_origem,hash_conteudo)
VALUES (%(tipo)s,%(instituicao_id)s,%(identificador_externo)s,%(titulo)s,%(campus)s,%(resumo)s,
        %(palavras_chave)s,%(atributos)s,%(url_origem)s,%(hash_conteudo)s)
ON CONFLICT (tipo,instituicao_id,identificador_externo) DO UPDATE SET
titulo=EXCLUDED.titulo,campus=EXCLUDED.campus,resumo=EXCLUDED.resumo,palavras_chave=EXCLUDED.palavras_chave,
atributos=EXCLUDED.atributos,url_origem=EXCLUDED.url_origem,hash_conteudo=EXCLUDED.hash_conteudo,
coletado_em=now(),atualizado_em=CASE WHEN integra_ativos.hash_conteudo<>EXCLUDED.hash_conteudo
THEN now() ELSE integra_ativos.atualizado_em END
"""


async def collect(sigla, limit, offset):
    counts = {}
    with connect() as db:
        inst = db.execute("SELECT * FROM integra_instituicoes WHERE sigla=%s", (sigla,)).fetchone()
        if not inst:
            raise ValueError("Instituição não cadastrada")
        if not db.execute("SELECT pg_try_advisory_lock(%s) AS locked", (inst["id"],)).fetchone()["locked"]:
            raise RuntimeError("Já existe coleta para a instituição")
        if os.getenv("INTEGRA_METABASE_ENABLED", "false").lower() != "true":
            inst["modo_coleta"] = "publico"
        job = db.execute("INSERT INTO integra_coletas (instituicao_id,modo) VALUES (%s,%s) RETURNING id",
                         (inst["id"], inst["modo_coleta"])).fetchone()["id"]
        db.commit()
        status, error = "operacional", None
        try:
            pending = {}
            async with httpx.AsyncClient(timeout=20, follow_redirects=False) as client:
                async for kind, partnership, rows in pages(client, inst, limit, offset):
                    counts.setdefault(kind, 0)
                    normalized = [record for row in rows if isinstance(row, dict)
                                  and (record := normalize(kind, row, https_origin(inst["base_url"]), partnership))]
                    if rows and not normalized:
                        raise ValueError("Página sem identificadores ou títulos compatíveis")
                    for record in normalized:
                        key = (kind, record["identificador_externo"])
                        previous = pending.get(key)
                        if partnership and previous:
                            partners = record["atributos"]["organizacoes_parceiras"]
                            partners += previous["atributos"]["organizacoes_parceiras"]
                            record["atributos"]["organizacoes_parceiras"] = sorted(set(partners))
                            record = with_hash(record)
                        pending[key] = record
            with db.transaction(), db.cursor() as cur:
                cur.executemany(UPSERT, [{**record, "instituicao_id": inst["id"],
                                         "atributos": Jsonb(record["atributos"])} for record in pending.values()])
            for kind, _ in pending:
                counts[kind] += 1
        except LookupError:
            status, error = "pendente_credencial", "Cartões e credenciais não configurados"
        except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
            status, error = "indisponivel", type(exc).__name__
        db.execute("UPDATE integra_coletas SET fim=now(),status=%s,contagens=%s,erro=%s WHERE id=%s",
                   (status, Jsonb(counts), error, job))
        db.execute("""UPDATE integra_instituicoes SET status_conector=%s,
                   ultima_coleta_em=CASE WHEN %s='operacional' THEN now() ELSE ultima_coleta_em END WHERE id=%s""",
                   (status, status, inst["id"]))
    return {"id": job, "estado": status, "contagens": counts, "erro": error}


if __name__ == "__main__":
    load_dotenv()
    parser = argparse.ArgumentParser()
    parser.add_argument("sigla")
    parser.add_argument("--paginas", type=int, choices=range(1, 101), default=1, metavar="1–100")
    parser.add_argument("--inicio", type=int, default=0)
    args = parser.parse_args()
    if args.inicio < 0:
        parser.error("--inicio deve ser não negativo")
    result = asyncio.run(collect(args.sigla.upper(), args.paginas, args.inicio))
    print(json.dumps(result, ensure_ascii=False))
    raise SystemExit(0 if result["estado"] == "operacional" else 1)
