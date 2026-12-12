CREATE TABLE integra_instituicoes (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sigla text NOT NULL UNIQUE,
    uo_codigo text NOT NULL UNIQUE CHECK (uo_codigo ~ '^[0-9]{5}$'),
    uf text NOT NULL CHECK (uf ~ '^[A-Z]{2}$'),
    regiao text NOT NULL,
    base_url text NOT NULL CHECK (base_url LIKE 'https://%'),
    modo_coleta text NOT NULL CHECK (modo_coleta IN ('publico','metabase')),
    ultima_coleta_em timestamptz,
    status_conector text NOT NULL DEFAULT 'pendente'
);

CREATE TABLE integra_ativos (
    tipo text NOT NULL,
    id bigint GENERATED ALWAYS AS IDENTITY,
    instituicao_id bigint NOT NULL REFERENCES integra_instituicoes,
    identificador_externo text NOT NULL,
    titulo text NOT NULL,
    campus text,
    resumo text,
    palavras_chave text[] NOT NULL DEFAULT '{}',
    atributos jsonb NOT NULL DEFAULT '{}',
    url_origem text NOT NULL CHECK (url_origem LIKE 'https://%'),
    hash_conteudo text NOT NULL CHECK (hash_conteudo ~ '^[0-9a-f]{64}$'),
    coletado_em timestamptz NOT NULL DEFAULT now(),
    atualizado_em timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (tipo, id),
    UNIQUE (tipo, instituicao_id, identificador_externo)
) PARTITION BY LIST (tipo);

CREATE TABLE integra_pesquisadores PARTITION OF integra_ativos FOR VALUES IN ('pesquisador');
CREATE TABLE integra_laboratorios PARTITION OF integra_ativos FOR VALUES IN ('laboratorio');
CREATE TABLE integra_tecnologias PARTITION OF integra_ativos FOR VALUES IN ('tecnologia');
CREATE TABLE integra_projetos_parcerias PARTITION OF integra_ativos FOR VALUES IN ('projeto');
CREATE INDEX integra_ativos_campus ON integra_ativos (instituicao_id, campus);

CREATE TABLE integra_coletas (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    instituicao_id bigint NOT NULL REFERENCES integra_instituicoes,
    modo text NOT NULL,
    inicio timestamptz NOT NULL DEFAULT now(),
    fim timestamptz,
    status text NOT NULL DEFAULT 'em_andamento',
    contagens jsonb NOT NULL DEFAULT '{}',
    erro text
);

CREATE TABLE match_financiamento (
    id uuid PRIMARY KEY,
    direcao text NOT NULL CHECK (direcao IN ('oportunidade_para_ict','ativo_para_fonte')),
    ativo_tipo text NOT NULL,
    ativo_id bigint NOT NULL,
    fonte_tipo text NOT NULL CHECK (fonte_tipo IN ('fundo','edital','acao_ploa','ted')),
    fonte_id text NOT NULL,
    score_total numeric(5,2) NOT NULL CHECK (score_total BETWEEN 0 AND 100),
    score_tematico numeric(5,2) NOT NULL CHECK (score_tematico BETWEEN 0 AND 35),
    score_elegibilidade numeric(5,2) NOT NULL CHECK (score_elegibilidade BETWEEN 0 AND 25),
    score_trl numeric(5,2) NOT NULL CHECK (score_trl BETWEEN 0 AND 20),
    score_infraestrutura numeric(5,2) NOT NULL CHECK (score_infraestrutura BETWEEN 0 AND 10),
    score_janela numeric(5,2) NOT NULL CHECK (score_janela BETWEEN 0 AND 10),
    explicacao_json jsonb NOT NULL,
    lacunas_json jsonb NOT NULL,
    consorcio_sugerido_json jsonb NOT NULL,
    estado_validacao text NOT NULL DEFAULT 'estimativa' CHECK (estado_validacao = 'estimativa'),
    criado_em timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (ativo_tipo, ativo_id) REFERENCES integra_ativos (tipo, id)
);
