CREATE TABLE educacao_instituicoes (
 modelo text NOT NULL, uo_codigo text NOT NULL CHECK (uo_codigo ~ '^[0-9]{5}$'),
 sigla text NOT NULL, nome_formal text NOT NULL, uf text NOT NULL CHECK (uf ~ '^[A-Z]{2}$'),
 regiao text NOT NULL, tipo_instituicao text NOT NULL, num_campi integer CHECK (num_campi >= 0),
 fonte_primaria text NOT NULL, url_origem text NOT NULL, data_referencia date NOT NULL,
 estado_validacao text NOT NULL CHECK (estado_validacao IN ('validado','preliminar','divergente','indisponivel')),
 PRIMARY KEY (modelo,uo_codigo),
 CHECK ((modelo='epct' AND uo_codigo<>'26240' AND tipo_instituicao IN ('IF','CEFET','CPII'))
     OR (modelo='universidade' AND tipo_instituicao='Universidade federal'))
) PARTITION BY LIST(modelo);
CREATE TABLE epct_instituicoes PARTITION OF educacao_instituicoes FOR VALUES IN ('epct');
CREATE TABLE universidades_federais PARTITION OF educacao_instituicoes FOR VALUES IN ('universidade');

CREATE TABLE epct_campi (
 modelo text NOT NULL DEFAULT 'epct' CHECK (modelo='epct'),
 uo_codigo text NOT NULL, codigo_campus text NOT NULL, nome text NOT NULL,
 fonte_primaria text NOT NULL, url_origem text NOT NULL, data_referencia date NOT NULL,
 estado_validacao text NOT NULL CHECK (estado_validacao IN ('validado','preliminar','divergente','indisponivel')),
 PRIMARY KEY (uo_codigo,codigo_campus),
 FOREIGN KEY (modelo,uo_codigo) REFERENCES educacao_instituicoes
);
CREATE TABLE epct_matriculas_pnp (
 modelo text NOT NULL DEFAULT 'epct' CHECK (modelo='epct'),
 uo_codigo text NOT NULL, exercicio integer NOT NULL CHECK (exercicio BETWEEN 2000 AND 2100),
 nivel_modalidade text NOT NULL, matriculas_totais bigint CHECK (matriculas_totais >= 0),
 matriculas_equivalentes numeric(16,4) CHECK (matriculas_equivalentes >= 0),
 fonte_primaria text NOT NULL, url_origem text NOT NULL, data_referencia date NOT NULL,
 estado_validacao text NOT NULL CHECK (estado_validacao IN ('validado','preliminar','divergente','indisponivel')),
 PRIMARY KEY (uo_codigo,exercicio,nivel_modalidade),
 FOREIGN KEY (modelo,uo_codigo) REFERENCES educacao_instituicoes
);
CREATE TABLE epct_orcamento_estagios (
 modelo text NOT NULL, uo_codigo text NOT NULL, exercicio integer NOT NULL CHECK (exercicio BETWEEN 2000 AND 2100),
 estagio text NOT NULL CHECK (estagio IN ('ploa_executivo','ajustes_preliminares','acrescimos_parlamentares',
 'cancelamentos_setoriais','relatorio_setorial','loa_sancionada','dotacao_atualizada','empenhado','liquidado','pago')),
 recorte text NOT NULL, titulo text NOT NULL, programa text, acao text, gnd integer, rp integer,
 valor numeric(18,2), fonte_primaria text NOT NULL, url_origem text NOT NULL, data_referencia date NOT NULL,
 estado_validacao text NOT NULL CHECK (estado_validacao IN ('validado','preliminar','divergente','indisponivel')),
 nota text,
 CHECK ((valor IS NULL) = (estado_validacao='indisponivel')),
 CHECK (valor>=0 OR estagio IN ('ajustes_preliminares','cancelamentos_setoriais')),
 PRIMARY KEY (modelo,uo_codigo,exercicio,estagio,recorte),
 FOREIGN KEY (modelo,uo_codigo) REFERENCES educacao_instituicoes
);
CREATE TABLE epct_emendas (
 modelo text NOT NULL, uo_codigo text NOT NULL, exercicio integer NOT NULL,
 numero_emenda text NOT NULL, autor text, classificacao text NOT NULL, esfera text NOT NULL,
 gnd integer NOT NULL, rp integer NOT NULL, ma integer NOT NULL, idu integer NOT NULL, fonte text NOT NULL,
 parecer text NOT NULL, valor numeric(18,2) NOT NULL CHECK (valor>=0), url_adicional text,
 fonte_primaria text NOT NULL, url_origem text NOT NULL, data_referencia date NOT NULL,
 estado_validacao text NOT NULL CHECK (estado_validacao IN ('validado','preliminar','divergente','indisponivel')),
 PRIMARY KEY (modelo,uo_codigo,exercicio,numero_emenda),
 FOREIGN KEY (modelo,uo_codigo) REFERENCES educacao_instituicoes
);
CREATE TABLE epct_teds (
 modelo text NOT NULL DEFAULT 'epct' CHECK (modelo='epct'), uo_beneficiaria text NOT NULL,
 numero_ted text NOT NULL, orgao_descentralizador text NOT NULL, acao_orcamentaria text,
 objeto text NOT NULL, assinado_em date NOT NULL, vigencia text,
 valor_pactuado numeric(18,2) NOT NULL CHECK (valor_pactuado>=0),
 valor_executado numeric(18,2) CHECK (valor_executado>=0),
 fonte_primaria text NOT NULL, url_origem text NOT NULL, data_referencia date NOT NULL,
 estado_validacao text NOT NULL CHECK (estado_validacao IN ('validado','preliminar','divergente','indisponivel')),
 PRIMARY KEY (uo_beneficiaria,orgao_descentralizador,numero_ted),
 FOREIGN KEY (modelo,uo_beneficiaria) REFERENCES educacao_instituicoes(modelo,uo_codigo)
);
