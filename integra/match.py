"""Pontuação determinística com evidência por critério e sem imputação."""
from collections import Counter
from datetime import date
from math import log, sqrt
import re
import unicodedata

WEIGHTS = {"tematico": 35, "elegibilidade": 25, "trl": 20, "infraestrutura": 10, "janela": 10}
STOP = set("para pelo pela com como das dos uma uns que por entre projeto projetos instituto federal federais desenvolvimento apoio acoes nacional brasil paraiba".split())
TOPICS = {
    "ods7": {"solar", "fotovoltaica", "energia", "energetica", "renovaveis"},
    "ods9": {"automacao", "robotica", "prototipagem", "industrial", "manufatura", "infraestrutura"},
    "ods13": {"clima", "carbono", "mitigacao", "descarbonizacao", "climatica", "adaptacao"},
    "ods4": {"educacao", "ensino", "aprendizagem", "formacao", "estudantil"},
}
REGIONAL = {"fne", "fdne", "bnb"}
TRL_WINDOWS = {"21B3": (1, 3), "fndct": (1, 3), "finep": (4, 7), "bndes": (4, 7)}


def tokens(text):
    text = unicodedata.normalize("NFKD", text.lower())
    words = set(re.findall(r"[a-z0-9]{3,}", "".join(c for c in text if not unicodedata.combining(c))))
    words -= STOP
    return words | {code for code, vocabulary in TOPICS.items() if words & vocabulary}


def asset_terms(asset):
    attrs = asset["atributos"]
    return tokens(" ".join(filter(None, [asset["titulo"], asset["resumo"], *asset["palavras_chave"],
                                         *attrs.get("areas_atuacao", []), *attrs.get("equipamentos", []),
                                         *attrs.get("servicos_tecnicos", [])])))


def cosine(a, b, df, n):
    weight = lambda word: log((n + 1) / (df[word] + 1)) + 1
    product = sum(weight(word) ** 2 for word in a & b)
    norm = sqrt(sum(weight(word) ** 2 for word in a) * sum(weight(word) ** 2 for word in b))
    return product / norm if norm else 0


def rank(assets, sources, labs, today, proponente):
    asset_docs = [asset_terms(asset) for asset in assets]
    source_docs = [tokens(source["titulo"] + " " + source["descricao"]) for source in sources]
    docs = asset_docs + source_docs
    df = Counter(token for doc in docs for token in doc)
    lab_docs = [(lab, asset_terms(lab)) for lab in labs]
    for asset, a_terms in zip(assets, asset_docs):
        for source, f_terms in zip(sources, source_docs):
            yield asset, source, score(asset, source, a_terms, f_terms, lab_docs, df, len(docs),
                                       today, proponente)


def score(asset, source, a_terms, f_terms, labs, df, n, today, proponente):
    sid, kind = source["id"], source["tipo"]
    stage = source["situacao"]
    points = dict.fromkeys(WEIGHTS, 0)
    evidence = {}
    gaps = []
    shared = sorted(a_terms & f_terms)
    points["tematico"] = round(35 * cosine(a_terms, f_terms, df, n), 2)
    evidence["tematico"] = {"regra": "Cosseno TF-IDF binário com termos e grupos ODS", "termos_comuns": shared}
    territorial = sid in REGIONAL and asset["regiao"] == "Nordeste"
    legal = kind == "acao_ploa" and source.get("uo") == asset["uo_codigo"] and proponente == "ict_federal"
    points["elegibilidade"] = (10 if territorial else 0) + (25 if legal else 0)
    if sid in REGIONAL and not territorial:
        gaps.append("Recorte regional não confirmado para o território institucional.")
    if proponente != "ict_federal":
        gaps.append("Conferir instrumento de parceria e legitimidade do proponente selecionado.")
    if sid in {"gcf", "af"}:
        gaps.append("Identificar a entidade acreditada para apresentação do projeto.")
    if not legal:
        gaps.append("Conferir natureza jurídica, proponente, território e regras da linha ou edital.")
    if kind == "acao_ploa":
        gaps.append("Programação do PLOA condicionada à tramitação e ao instrumento de acesso.")
    if kind == "ted":
        gaps.append("TED firmado é precedente documental. Identificar instrumento futuro e unidade competente.")
    evidence["elegibilidade"] = {"nordeste": territorial, "uo_destinataria": legal, "proponente": proponente}
    trl = asset["atributos"].get("trl_estimado")
    window = TRL_WINDOWS.get(source.get("acao") or sid)
    infrastructure = source.get("acao") == "20RG" or sid == "finep-infra"
    if infrastructure and asset["tipo"] == "laboratorio":
        points["trl"] = 20
    elif trl is not None and window and window[0] <= trl <= window[1]:
        points["trl"] = 20
    elif trl is None:
        gaps.append("TRL ausente ou inaplicável no registro; confirmar maturidade quando exigida.")
    elif not window:
        gaps.append("Faixa de maturidade do instrumento ainda sem confirmação.")
    elif window:
        gaps.append("TRL registrado fora da faixa indicativa.")
    evidence["trl"] = {"trl_documentado": trl, "faixa_indicativa": window, "infraestrutura": infrastructure}
    adjacent = []
    for lab, terms in labs:
        common = sorted(terms & f_terms & a_terms)
        if not common or not lab["campus"] or (lab["id"] == asset["id"] and asset["tipo"] == "laboratorio"):
            continue
        adjacent.append({"id": lab["id"], "campus": lab["campus"], "titulo": lab["titulo"],
                         "url_origem": lab["url_origem"], "termos": common})
    adjacent.sort(key=lambda lab: (-len(lab["termos"]), lab["id"]))
    same = [lab for lab in adjacent if lab["campus"] == asset["campus"]]
    other = [lab for lab in adjacent if asset["campus"] and lab["campus"] != asset["campus"]]
    points["infraestrutura"] = 10 if same else 6 if other else 0
    if not points["infraestrutura"]:
        gaps.append("Capacidade instalada aderente sem evidência na amostra.")
    evidence["infraestrutura"] = {"mesmo_campus": same[:3], "intercampi": other[:3]}
    deadline = source.get("prazo")
    if kind == "edital" and deadline:
        days = (date.fromisoformat(deadline) - today).days
        stage = "encerrado" if days < 0 else "prazo_hoje" if days == 0 else "aberto"
        points["janela"] = 10 if days >= 7 else 5 if days >= 0 else 0
        if 0 <= days < 7:
            gaps.append("Prazo curto. Conferir horário oficial e tempo para submissão.")
    elif stage == "fluxo_continuo" and kind == "edital":
        points["janela"] = 10
    elif stage == "a_confirmar":
        gaps.append("Conferir disponibilidade e janela na fonte oficial.")
    evidence["janela"] = {"situacao": stage, "prazo": deadline, "referencia": today.isoformat()}
    return {
        "score_total": round(sum(points.values()), 2),
        **{"score_" + key: value for key, value in points.items()},
        "explicacao_json": {"versao": "1", "criterios": evidence,
                           "fonte": source, "ativo_hash": asset["hash_conteudo"],
                           "url_ativo": asset["url_origem"]},
        "lacunas_json": gaps,
        "consorcio_sugerido_json": other[:3],
    }
