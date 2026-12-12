# Portal Integra e financiamento no Conect

O Conect consulta um serviço FastAPI separado do Worker e apoiado em PostgreSQL. O Worker mantém o acesso autenticado no servidor e encaminha somente as rotas do Integra. O fluxo legado continua usando `/api/atlas` e D1. Ao salvar um rascunho, o Conect usa a mesma revisão otimista para gravar a competência, quando necessária, e o projeto em uma atualização. O projeto aparece na Oficina e na Revisão humana, com as ligações oficiais do ativo e da fonte.

## Instalação e execução

1. Instale `integra/requirements.txt` em ambiente virtual e crie um banco PostgreSQL para o serviço. Copie `.env.example` para `.env` no servidor e configure a conexão e um token de serviço forte. O arquivo é ignorado pelo Git.
2. Execute `python -m integra.db` para aplicar a migração e registrar IFPB, UO 26417. Execute `python -m integra.collector IFPB --paginas 1` para uma coleta inicial. `--paginas` é o máximo por catálogo e cada página pública solicita até 20 linhas. `--inicio` permite retomar por recorte. Agende o coletor no servidor conforme a necessidade.
3. Execute `uvicorn integra.api:app` atrás de HTTPS. Configure o Worker com `INTEGRA_API_ORIGIN` apontando para essa origem e `SERVICE_TOKEN` como secret com o mesmo valor de `INTEGRA_API_TOKEN` no FastAPI. O navegador usa apenas a origem do Atlas. As 11 telas carregam normalmente quando o serviço está indisponível.
4. Consulte `/docs` ou `/openapi.json` na origem FastAPI. As operações com dados requerem `Authorization: Bearer`. Os caminhos sob `/api/v1/integra` são `GET /instituicoes`, `GET /ativos`, `GET /coletas`, `POST /matches` e `GET /matches/{id}`.

Para adicionar uma instituição, cadastre sigla, UO, UF, região, origem HTTPS e modo em `integra_instituicoes`. Valide as rotas e a versão de cada portal antes de agendar. O adaptador Metabase usa cartões privados autorizados por instituição, com URL, chave e mapa de cartões no ambiente do servidor. Os cartões precisam devolver os campos permitidos pelo adaptador, como `slug`, `nome`, `id`, `campus` e os campos descritivos definidos no normalizador. Credenciais ausentes produzem `pendente_credencial`. A configuração real do IFPB usa o modo público.

## Coleta e dados

O modo público usa as cinco listagens JSON observadas no Portal Integra IFPB, sob `/api`: `portfolio/pessoa/data`, `portfolio/infraestrutura/data`, `inovacao/vitrine/data`, `portfolio/projeto-institucional/data` e `parcerias/organizacao/data`. Parcerias ativas são extraídas com o identificador oficial da parceria. A coleta de teste retornou a listagem de projetos institucionais vazia na primeira página. Nenhum registro foi inventado para preenchê-la.

A coleta limita o ritmo de chamadas, tenta novamente em 429, 5xx e falhas de transporte e registra resultados em `integra_coletas`. Usa chaves por instituição, tipo e identificador oficial, com hash SHA-256 calculado após a normalização. Uma nova coleta atualiza o instante de observação e altera a data de atualização apenas quando o hash muda. A exclusão de registros não decorre da ausência em páginas parciais. As entidades são partições PostgreSQL por tipo, com atributos residuais em JSONB. A lista de organizações de uma parceria cobre as organizações observadas no recorte coletado.

São persistidos apenas campos explicitamente aceitos. Campos de contato, identificadores pessoais, endereços do campus e autores de tecnologia são descartados. Padrões de CPF, e-mail e telefone são suprimidos no texto descritivo antes do armazenamento. TRL e demais atributos ausentes permanecem nulos. O valor mobilizado permanece nulo quando a listagem não oferece um valor classificável.

## Pontuação e interpretação

| Critério | Máximo | Cálculo |
|---|---:|---|
| Tema | 35 | Cosseno TF-IDF binário, com vocabulário ODS explícito na implementação. |
| Elegibilidade | 25 | Testa compatibilidade conhecida de UF/região institucional e UO destinatária da ação. Requisitos ausentes são lacunas de validação. |
| TRL e instrumento | 20 | Compara o TRL documentado com faixas indicativas, ou identifica ativo laboratorial compatível com ação de infraestrutura. |
| Infraestrutura | 10 | 10 pontos com laboratório aderente no mesmo campus ou 6 com laboratório aderente de outro campus. A sugestão apresenta o campus, a fonte e os termos em comum. |
| Janela | 10 | Considera prazo no fuso America/Fortaleza. Ao menos sete dias ou fluxo contínuo declarado recebem 10. Prazo mais curto recebe 5. Edital encerrado recebe zero e aparece com selo próprio. |

Os candidatos disponíveis no navegador são os catálogos públicos de Financiamento, Radar e PLDO/PLOA já distribuídos pelo Atlas. O backend registra o candidato submetido junto do hash do ativo e das evidências da pontuação. A pontuação é uma estimativa. Fundos com requisitos por linha, ações do PLOA e TEDs firmados têm lacunas e estados próprios. Propostas de consórcio são indicações a partir da evidência registrada.

## Testes

Execute `python -m unittest discover -s tests -p integra_test.py -v` para testar normalização e pontuação. Para a regressão do Atlas, use `npm test`. O cenário E2E adicional usa um FastAPI real com dados coletados quando `INTEGRA_TEST_ORIGIN` (origem HTTP de loopback) e `INTEGRA_API_TOKEN` estão configurados para o servidor de testes.

Em 6 de dezembro de 2026, duas coletas públicas consecutivas no PostgreSQL 17 retornaram 72 ativos únicos: 20 perfis, 20 laboratórios, 19 tecnologias e 13 parcerias. A segunda coleta manteve as chaves e os hashes, e atualizou a marca de observação. A migração foi aplicada duas vezes em banco dedicado. A verificação HTTP confirmou OpenAPI 3.1, autenticação e recuperação por ID do match inverso. Os 3 testes do motor e os 9 testes Chromium passaram, incluindo as 11 rotas legadas e o fluxo Conect → Oficina → Revisão com API real.
