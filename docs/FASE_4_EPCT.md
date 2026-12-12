# Fase 4 · Rede Federal EPCT

O piloto acrescenta as rotas `#rede-epct`, `#ifpb` e `#universidades-federais` ao Atlas existente. A interface consulta o PostgreSQL pelo mesmo serviço FastAPI já usado pelo Integra. O Worker encaminha apenas as rotas conhecidas, com os segredos de servidor existentes. O D1 continua a persistir os registros privados e a fila de Revisão Humana.

## Instalação

Use as dependências de `integra/requirements.txt` e as variáveis de servidor descritas em `docs/PORTAL_INTEGRA.md`. Execute `python -m epct.seed` para aplicar as migrações e a carga do piloto. A carga é idempotente e deixa intactas chaves já importadas. Inicie `uvicorn integra.api:app` e consulte `/docs` ou `/openapi.json` na origem do serviço. O proxy do Worker utiliza `INTEGRA_API_ORIGIN` e o Secret `SERVICE_TOKEN`. Veja [Publicação do Atlas](PUBLICACAO_ATLAS.md). O adaptador Metabase fica desativado até definir explicitamente `INTEGRA_METABASE_ENABLED=true` e fornecer a configuração autorizada.

## Fontes e recortes

- A base inclui 42 cadastros EPCT identificados por UO na programação do MEC do PLOA 2027, entre IFs, CEFETs e Colégio Pedro II. As séries de valores iniciais do ranking cobrem IFPB, IFPE, IFRS e IFFar conforme a carga documental do piloto.
- A conciliação do IFPB reproduz a posição setorial da Área III de 2/12/2026. O total da UO, o subtotal do programa, os totais de ação e os subrecortes possuem chaves distintas, de modo que um subtotal jamais participa da consulta da dotação própria.
- Os recortes da LOA 2026 e o GND 4 de 21B3 foram preservados como **Preliminar** por solicitação para esta carga. O total de ajustes do parecer preliminar tem respaldo no relatório, e a quebra analítica fica sinalizada como preliminar até ingestão do anexo requerido. As colunas do IFFar além da proposta ficam nulas.
- O indicador da dotação própria lê somente o recorte `total_uo` validado no estágio selecionado. TEDs são consultados em tabela independente e totalizados pelo ano de assinatura. A execução do TED 238/2026 permanece nula. O TED é exibido como pactuado e não entra em métricas por estudante.
- A UFPB está na partição `universidades_federais` e seu orçamento/Emenda são consultados explicitamente pelo modelo universidade. Consultas de ranking partem de `epct_instituicoes` e comparativos rejeitam UOs alheias à Rede EPCT.

## Importação PNP

O extrato oficial completo ainda não foi carregado. O ranking conserva denominadores nulos e deixa o indicador indisponível quando a matrícula não foi ingerida ou quando o denominador é zero. A consulta compara os mesmos exercícios e estágio entre instituições. A interface explicita orçamento 2027 e PNP 2025.

Para carregar um recorte oficial, normalize o CSV em UTF-8, preservando os códigos oficiais e usando ponto decimal e campos vazios para dados ausentes. Para matrículas, os cabeçalhos são `uo_codigo,exercicio,nivel_modalidade,matriculas_totais,matriculas_equivalentes`. Use `total` exclusivamente para o total institucional oficial do exercício. Recortes por modalidade ficam em linhas separadas e não formam o denominador do ranking. Para campi, use `uo_codigo,codigo_campus,nome`; a contagem institucional permanece nula enquanto não houver contagem oficial completa.

Execute `python -m epct.import_pnp matriculas arquivo.csv --fonte URL_OFICIAL --data-referencia AAAA-MM-DD`. Substitua `matriculas` por `campi` para o cadastro de unidades. O importador rejeita chaves repetidas no arquivo e vínculos a UOs externas à EPCT.

## Testes

`python -m unittest discover -s tests -p '*_test.py' -v` cobre as regras do piloto e o motor Integra. Aplique a carga a um PostgreSQL descartável e configure `EPCT_TEST_DATABASE=1` para também executar os testes de contrato e persistência. Use `npm test` para a regressão Chromium e configure `INTEGRA_TEST_ORIGIN` e `INTEGRA_API_TOKEN` para exercitar o fluxo com a API real.

## Resultado verificado

A migração e a carga foram executadas duas vezes no PostgreSQL 17 de teste. Os 10 testes Python passaram, sendo 6 unitários e 4 de contrato com persistência. Os 10 testes Chromium passaram no Worker compilado com a API real, incluindo as 11 rotas originais, Conect/Integra, cascata, abas, proveniência, encaminhamento para revisão, downloads CSV/JSON, filtros do ranking e isolamento da UFPB. Swagger e as 10 operações educacionais foram verificados no ambiente de teste. A publicação e a ingestão integral PNP/LOA permanecem pendentes.
