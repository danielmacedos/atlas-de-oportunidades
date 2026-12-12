# Fase 0 · Inventário e preservação do Atlas IHP

A referência é o Site `atlas-orcamentario-ihp`, versão 16, no commit `27b528d4f1a099f88e6356887563f5b156694f08`. A tag local `fase-0-baseline` marca o estado anterior a esta fase. A branch `feat/fase-0-inventario` reúne documentação e testes.

## Arquitetura e árvore rastreada

| Caminho | Responsabilidade |
|---|---|
| `src/index.html` | Documento pt-BR, barra lateral, navegação, breadcrumb, área principal, diálogo e avisos. |
| `src/atlas.js` | Roteamento por fragmento, estado, renderização, formulários e eventos delegados. Contém visão geral, ações, PLDO/PLOA, comparador, oportunidades, referências, incidência e revisão. |
| `src/functional.js` | Tabela funcional, dicionários de função/subfunção, referências do Congresso e do SIOP/MTO e correspondência de ações importadas por ID. |
| `src/funding.js` | Diretório de fundos, bancos e organismos, seus filtros e importação como referência. |
| `src/radar.js` | Chamadas e TEDs curados, ticker, abas, prazos, filtros e abertura de ficha para revisão. |
| `src/conect.js` | Competências, carteira de projetos, vínculos com financiamento, filtros e validações. |
| `src/workshop.js` | Rotas regionais, listas de conferência e projetos preparatórios ligados ao Conect. |
| `src/atlas.css` | Layout, tokens, tipografia, estados de foco, cartões, tabelas, diálogos, adaptações móveis e redução de movimento no ticker. |
| `src/atlas-logo.webp`, `src/horizonte.webp`, `src/simbolo.webp` | Recursos gráficos da identidade do Atlas e do Instituto. |
| `src/open-sans-condensed.woff`, `src/open-sans-license.txt` | Fonte servida localmente e licença. |
| `src/worker.js` | Worker HTTP que serve os recursos e o contrato legado `GET/PUT /api/atlas`. O PUT valida origem, JSON, tamanho, estrutura e revisão. |
| `drizzle/0000_atlas.sql`, `drizzle/meta/_journal.json` | Migração inicial D1 e metadados da migração. |
| `build.mjs`, `package.json` | Build Node sem dependências npm de execução. Concatena scripts na ordem dos símbolos globais, incorpora HTML/CSS e recursos e escreve `dist/server/index.js`. |
| `.openai/hosting.json`, `.gitignore` | Identidade do Site, vínculo D1 `DB` e exclusão do build gerado do Git. |

Frontend em JavaScript, HTML e CSS, sem roteador externo. O Worker é o backend do Site publicado. A tabela D1 `atlas` contém uma linha com `id = 1`, `revision` e `body` JSON. O browser carrega o documento via GET. O PUT utiliza `json_patch` e compara a revisão, retornando 409 em conflito. Os grupos persistidos são ações (`a`), oportunidades (`o`), fontes (`f`), incidência (`i`), competências (`c`) e projetos (`p`). Dotações, histórico e parecer de revisão acompanham os registros pertinentes. Filtros e seleções ficam no estado da página em memória durante a navegação. Os cadastros podem referenciar outros registros por ID ou uma fonte do diretório. Os conjuntos curados fazem parte do bundle e a interface oferece importações seletivas.

A publicação usa o Worker compilado e a migração D1 vinculados ao mesmo projeto Sites. A verificação local usa o Worker de produção e aplica a migração existente a um SQLite descartável. O adaptador de teste reproduz a pequena interface D1 consumida pelo Worker.

## Identidade visual

A barra lateral e o hero usam azul-marinho, com base `#0a1d32`. O fundo claro usa `#edf5f4`, o teal usa `#006e70` e elementos de destaque usam menta `#6ce0d2`. O corpo usa Inter e fontes do sistema como fallback. O CSS define a fonte Atlas Condensed local e preserva os cartões, a hierarquia de cabeçalhos, as tabelas com rolagem horizontal e o menu móvel. O HTML, o CSS e os recursos gráficos permanecem iguais ao baseline.

## Inventário e matriz de preservação

A coluna de regressão descreve o critério a reaplicar nas próximas fases. Os cenários automatizados executados nesta fase estão identificados na seção de validação.

| ID | Tela e componentes | Dados, filtros e contadores | Critério de regressão |
|---|---|---|---|
| NAV-01 | Todas, barra lateral, breadcrumb e navegação por fragmento | 11 destinos, estado ativo, menu móvel e link de salto | Abrir cada rota diretamente, conferir título, breadcrumb e link ativo. Abrir e fechar menu móvel ao navegar. |
| UI-01 | Todas, tokens visuais, painel, cards, tabelas, diálogos e avisos | CSS comum com layouts responsivos, foco, fonte local e preferência de movimento | Manter o CSS e os recursos da referência. Confirmar navegação em desktop e a 390 px. |
| VGE-01 | Visão geral `/`, hero, cards de exploração e rodapé | Links para orçamento, editais, financiamento, Conect, Oficina e revisão | Exibir hero e os atalhos, com cada destino apontando para a rota preexistente. |
| VGE-02 | Painéis de oportunidades recentes e revisão | Até quatro oportunidades cadastradas, quatro etiquetas de evidência e alternativa para cadastro vazio | Exibir os registros de referência e levar à fila ou ao formulário da oportunidade. |
| ORC-01 | PLDO e PLOA 2027 `#pldo-ploa`, prioridades e tabela funcional | 29 classificações, incluindo Reserva de Contingência. PLOA 2026/2027, variação nominal e contagem das ações no recorte por função | Contar 29 linhas, manter fontes e abrir ações pelo botão da função correspondente. |
| ORC-02 | Seleção de ações do PLOA e referências por linha | 22 registros, filtros ministério, função, subfunção e pesquisa por código/programa/unidade/território. Contagem e soma do recorte. Três metas do PLDO associadas por programa | Contar 22 linhas sem filtro, reduzir a 20RL e limpar. Preservar denominação, unidade, subtítulo, PDF e ação de importação ou ficha já cadastrada. |
| ACO-01 | Ações Orçamentárias `#acoes-orcamentarias`, catálogo e ficha | Busca por código, nome, órgão, unidade ou programa. Filtros ministério, órgão, programa, território, tema e classificação. Contadores de cadastradas, com dotações, a revisar e encontradas | Validar contadores, seleção da ficha, busca sem resultados e restauração após limpar. |
| ACO-02 | Ficha e edição da ação, dotações e vínculos | Referência, classificação funcional, dotações por exercício, oportunidade vinculada e histórico | Abrir ficha com dotação e links, registrar alteração e verificar versões e vínculos. |
| CMP-01 | Comparar exercícios `#comparar`, seletor, tabela e histórico de dotações | Ação ou oportunidade, exercícios base/comparado, pareamento por fase, GND, RP, modalidade, fonte e recorte. Diferença nominal, percentual e impacto estimado | Exibir somente recortes pareáveis. Excluir linha de outra fase. Preservar estado vazio com exercícios iguais ou sem pares. |
| OPO-01 | Oportunidades `#oportunidades`, ticker e cards de chamadas/TED | 11 itens curados, com abas Todos 11, Editais nacionais 4, Editais internacionais 4 e TEDs firmados 3. Filtros por busca, tipo e situação. Situação do prazo calculada no fuso America/Fortaleza | Validar as quatro contagens e a pausa do ticker. Filtrar para três TEDs e preservar a ficha do TED 238/2026 Incra–IFPB com R$ 4.950.000,00 e link para o documento. |
| OPO-02 | Oportunidades cadastradas e formulário de cadastro | Busca livre e filtros ministério, órgão, programa, ação, território, tema, fonte, estágio, prioridade, prazo, instituição, instrumento e evidência. Contador após filtros | Filtrar e limpar, abrir edição e preservar vínculos e estados de revisão. Chamadas elegíveis podem ser incorporadas pela interface. |
| FIN-01 | Fontes de financiamento `#financiamento`, diretório e cards | 25 fontes e parceiros. Filtros nome/sigla/tema e categoria. Contador de resultados | Exibir 25 cards, buscar BNDES e limpar. Preservar links oficiais e opção de salvar referência reutilizável. |
| CON-01 | Conect `#conect`, competências e carteira de projetos | Contadores de competências, projetos e projetos com fonte a mapear. Filtros texto, tipo e situação do financiamento | Conferir métricas, busca e estados vazios. Verificar criação de projeto a partir de competência e resolução da fonte. |
| OFI-01 | Oficina de Projetos `#oficina`, hero, rotas e projetos em preparação | Quatro rotas FNE, FDNE, Sudene e BNB, com passos e orientações. Lista filtra projetos que têm rota regional reconhecida | Exibir quatro cards, abrir editor pela rota escolhida e exigir competência antes de estruturar o projeto. |
| INC-01 | Incidência `#incidencia`, lista e editor | Estratégias, propostas e reuniões, vínculos com oportunidades, evidência e revisão. Lista sem filtro dedicado | Exibir e editar registros, preservando vínculo, próximos passos e aprovação por escopo. |
| REF-01 | Fontes e referências `#referencias`, lista e editor | Tipo, título, link, referência e classificação de evidência. Lista sem filtro dedicado | Exibir e editar referência, mantendo a resolução por ID nas ações e oportunidades. |
| REV-01 | Revisão humana `#revisao`, fila e modal | Fila agrega projetos, ações, oportunidades e incidência. Evidência: Pendência, Hipótese, Estimativa e Fato confirmado. Revisão separada: escopo, revisor, resultado e justificativa | Exibir os grupos da fila e abrir o modal correto. Preservar a exigência de fonte para aprovar projetos e os escopos de decisão, contato e publicação. |
| API-01 | Persistência `/api/atlas` | GET com revisão e corpo. PUT condicional com validações e preservação de grupos omitidos | Aplicar migração limpa no SQLite de teste, validar leitura, escrita, 403 sem origem, 409 com revisão obsoleta e preservação das coleções. |

Os 29 registros funcionais e as 22 ações ficam em conjuntos separados. As primeiras são agregados da União em R$ bilhões, enquanto as ações são recortes por unidade e subtítulo. As 11 oportunidades do radar são independentes dos cadastros privados. As 25 fontes são um diretório curado, distinto das referências que o usuário salva.

## Execução e recuperação

Use Node 22.13 ou superior para `node:sqlite`, Python 3 com as dependências em `tests/requirements.txt` e Chromium. A suíte utiliza `CHROMIUM_PATH` quando configurado, o Chromium do sistema quando instalado ou o navegador gerenciado pelo Playwright. Execute `npm test` na raiz. O servidor de teste escuta apenas em loopback e não envia dados ao D1 publicado.

A tag pode ser inspecionada com `git show fase-0-baseline` e restaurada em checkout separado com `git worktree add --detach ../atlas-baseline fase-0-baseline`. O bundle verificado na etapa de descoberta contém a versão 16 e o histórico original. A exportação e a restauração do estado D1 operacional continuam necessárias antes de qualquer migração em produção.

## Validação executada

O comando `npm test` recompilou o Worker e aprovou 8 testes em Chromium e SQLite local. A navegação direta cobriu as 11 telas sem erros JavaScript ou HTTP. Os cenários exercitaram filtros e limpeza, contagens dos conjuntos embarcados, pareamento de exercícios, ticker, TED 238/2026, menu móvel e a gravação de uma revisão seguida de recarga. A suíte também confirmou o conflito de revisão e a preservação de coleções omitidas em uma atualização do contrato legado.

A suíte cobre os fluxos principais da matriz. A verificação documental das fontes externas e o ensaio de recuperação do D1 operacional ficam fora deste teste local.

## Compatibilidade para a Fase 1

- Introduzir FastAPI e PostgreSQL ao lado do Worker. Manter o contrato `/api/atlas`, as rotas por fragmento, os estilos e o vínculo D1 enquanto a migração de dados estiver em validação.
- Migrar por versão e por origem, preservando IDs legados e os vínculos entre coleções. O identificador oficial deve ser interpretado no contexto do sistema emissor. Preservar a evidência textual e o resultado da revisão como campos distintos. Usar `Pendência`, `Hipótese` e `Estimativa` como entradas preliminares, mantendo o rótulo original. Admitir `Fato confirmado` como validado após conferir a documentação e os requisitos financeiros da nova base.
- Usar centavos inteiros ou escala decimal exata para valores monetários. Preservar nulos e separar estágio, exercício, UO, ação e classificações. Aplicar as regras de agregação na API antes de publicar comparativos.
- Documentar contratos OpenAPI 3.1, paginação e erros a partir de endpoints sustentados por migrações e consultas reais. Preparar PostGIS em migração testada no ambiente PostgreSQL alvo.
