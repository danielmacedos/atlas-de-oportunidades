# Padrões de UX e Design System · Plataforma IHP

Anexo normativo para as Fases 1 a 10 da Plataforma de Inteligência Institucional e Estratégica do Instituto Horizonte Público. Os padrões orientam a evolução incremental do Atlas de Oportunidades Orçamentárias para 12 ou mais módulos. A [matriz de preservação da Fase 0](FASE_0_INVENTARIO_E_PRESERVACAO.md) é a referência para as 11 rotas existentes.

## 1. Quatro diferenciais de produto

1. **Rastreabilidade à vista.** Apresente o estado de validação junto de cada cifra financeira, métrica de rede e recomendação de financiamento. Ofereça acesso à fonte oficial em um clique e detalhes adicionais no painel de proveniência.
2. **Leitura visual antes da tabela densa.** Abra telas analíticas com KPIs, variação quando houver base comparável e uma visualização compacta. Use cascata para conciliação de valores e barras para distribuição. Disponibilize os registros em tabela logo após a síntese.
3. **Zero becos sem saída.** Leve o recorte orçamentário ao comparador com os filtros herdados. Dê ao edital e ao match do Integra um atalho para a Oficina de Projetos com contexto preenchido. Registre divergências na fila de Revisão Humana.
4. **Dois níveis de densidade.** A leitura executiva confortável é o padrão. O Modo Analista oferece densidade compacta e colunas completas de classificação, incluindo GND, RP, MA, IDU e fonte. A alternância conserva filtros, seleção e estágio.

## 2. Tokens visuais e tipografia

Aplique os tokens nos novos componentes, preservando a identidade aprovada do Atlas. Valide as combinações de primeiro plano e fundo para o contraste mínimo de 4,5:1 no texto, conforme WCAG 2.2 AA.

| Token CSS | Valor de referência | Uso |
|---|---|---|
| `--ihp-navy-900` | `#081C2E` | Barra lateral fixa e hero institucional |
| `--ihp-teal-700` | `#0F6E6E` | Navegação ativa, botões secundários e links institucionais |
| `--ihp-mint-400` | `#5EEAD4` | Destaque em fundo escuro, monograma Atlas e ação primária no hero |
| `--ihp-mint-50` | `#EAF7F5` | Destaques, resumos e realce discreto de linhas |
| `--ihp-ice-200` | `#C7DDF9` | Títulos institucionais grandes em fundo escuro |
| `--ihp-surface-50` | `#F7FAFA` | Fundo da área de trabalho |
| `--ihp-surface-0` | `#FFFFFF` | Cartões, tabelas e painéis, com borda sutil `#DCE6E6` |
| `--ihp-ink-900` | `#0F172A` | Texto principal e valores |
| `--ihp-ink-600` | `#475569` | Subtítulos, metadados e rótulos de eixo |

Aplique `font-variant-numeric: tabular-nums` e `text-align: right` aos valores financeiros em KPIs, tabelas e comparadores. Formate números em pt-BR. Use o valor integral ou a escala explícita em R$ mil, R$ mi ou R$ bi, conforme a dimensão e o espaço. Mantenha o valor integral na tabela, no detalhe ou na exportação quando o gráfico usar arredondamento.

## 3. Navegação e contexto global

| Núcleo | Destinos |
|---|---|
| Visão Geral | `/` |
| Orçamento & Legislativo | Atlas Orçamentário com abas `#pldo-ploa`, `#acoes-orcamentarias` e `#comparar`. Inteligência Legislativa e Rede Federal EPCT, com atalhos para IFPB · UO 26417 e UFPB · UO 26240. |
| Fomento & Projetos | Oportunidades & Radar `#oportunidades`, Fundos e Financiamento `#financiamento`, Conect / Integra `#conect` e Oficina de Projetos `#oficina`. |
| Inteligência & Estratégia | Inteligência Institucional, Redes Institucionais, Inteligência Territorial e Laboratório Estratégico. |
| Governança | Incidência `#incidencia`, Metodologia e Dados `#referencias` e Revisão Humana `#revisao`. |

Organize os núcleos em grupos recolhíveis e mantenha as 11 rotas atuais como destinos diretos. Preserve a separação institucional da UFPB em Ensino Superior. A navegação futura deve apontar para recursos operacionais à medida que os módulos forem disponibilizados.

Mantenha no cabeçalho a **Busca global**, acessível por teclado e por `Ctrl/Cmd + K`. Pesquise identificadores e nomes de UOs, ações, emendas, parlamentares, fundos, laboratórios do Integra e projetos. A seleção deve abrir o destino com a entidade e o recorte correspondentes.

O seletor **Instituição em foco** mantém o contexto ao trocar de tela. Inclua os recortes IFPB · UO 26417, UFPB · UO 26240 e Toda a Rede EPCT onde aplicáveis. Exiba o contexto efetivo e preserve os filtros específicos de cada módulo.

## 4. Governança visual e proveniência

Use selos em caixa mista, com texto escuro sobre fundo claro. Separe visual e semanticamente selos de controles. Expresse o estado em texto além da cor.

| Selo | Significado | Fundo | Texto |
|---|---|---|---|
| Fato confirmado | Validação em documento oficial com evidência primária | `#E6F4EA` | `#137333` |
| Estimativa | Cálculo analítico, simulação ou sugestão de match | `#E8F0FE` | `#174EA6` |
| Preliminar | Referência aguardando detalhamento ou anexo oficial | `#FEF7E0` | `#935000` |
| Divergente | Conflito entre fontes ou versões | `#FCE8E6` | `#A50E0E` |
| Pendência | Item aguardando conferência na Revisão Humana | `#EEF2F6` | `#334155` |
| Prazo encerrado | Edital ou janela fora de vigência | `#F1F5F9` | `#475569` |

O âmbar original `#B06000` permanece como referência de paleta. Para texto do selo Preliminar, aplique `#935000`, que atinge 5,78:1 sobre `#FEF7E0`.

Ao lado do valor auditável ou do card de match, disponibilize o link **Fonte oficial ↗** e um controle discreto **Proveniência** que abre o painel lateral direito. Inclua valor ou score, estágio da despesa quando aplicável, fonte primária, link direto ao PDF ou à API, data de coleta, metodologia resumida e ação **Enviar para Revisão Humana**. Preserve o registro e seu contexto ao enviá-lo. Garanta operação por teclado, identificação acessível e retorno do foco ao controle de abertura.

## 5. Visualização por módulo

- **Cartão de visualização.** Use quatro abas acopladas em gráficos e mapas interativos. Rotule a primeira como **Gráfico** ou **Mapa**, seguida de **Tabela**, **Fontes e Metodologia** e **Exportar** com CSV e JSON. As quatro visões usam o mesmo recorte. Represente filtros compartilháveis na URL e restaure o recorte ao abri-la diretamente, mantendo compatibilidade com as rotas por fragmento. Exemplo: `/?uo=26417&programa=5112#acoes-orcamentarias`.
- **Cascata orçamentária.** Nas páginas de UO, apresente a ponte entre PLOA, ajustes preliminares, emendas parlamentares, relatório setorial, LOA e dotação atualizada. Mostre totais e variações com seus estágios. Exiba empenho, liquidação e pagamento em bloco próprio de execução. Represente estágios indisponíveis como ausentes e mantenha a fonte em cada valor.
- **Grafo com evidência na aresta.** Ao selecionar uma conexão, abra um inspetor lateral com tipo de vínculo, vigência, documento oficial e aviso metodológico fixo. Disponibilize a mesma evidência pela tabela de relações.
- **Destaques em Oportunidades.** Ao implementar este padrão em `#oportunidades`, substitua o ticker animado por cartões estáticos e acrescente o filtro rápido **Vencendo em 15 dias**. Preserve os registros curados, as quatro abas com seus contadores e o acesso aos documentos. Calcule a janela pela data de referência do painel e mantenha itens vencidos classificados como encerrados.

## 6. Tabelas, filtros, estados vazios e responsividade

- **Tabelas financeiras.** Use cabeçalho fixo durante a rolagem, ordenação identificável por coluna, busca instantânea e controle de densidade **Confortável / Compacto**. Ordene pelos valores numéricos originais e aplique a formatação pt-BR apenas na apresentação.
- **Filtros reativos.** Mostre chips removíveis acima dos resultados, como **UO 26417 ×** e **Programa 5112 ×**, com a ação **Limpar tudo** e totalizador sempre visível. Atualize resultados, visualizações e exportação quando o recorte mudar.
- **Estados vazios acionáveis.** Em Ações Orçamentárias, Conect, Incidência e Revisão Humana, explique em uma frase o papel do módulo e ofereça uma ação principal operacional. Exemplos de ação são consultar ou importar ações do PLOA, consultar ou sincronizar o Integra quando configurado, cadastrar incidência e abrir os registros disponíveis para revisão.
- **Responsividade.** Abaixo de 1024 px, use gaveta retrátil para navegação. Em tabelas largas, ofereça rolagem horizontal e fixe a primeira coluna à esquerda. Empilhe os cards comparativos e preserve a leitura integral dos valores monetários.

## 7. Bloco de injeção rápida para prompts Codex

Copie o bloco abaixo no início de qualquer prompt de frontend das Fases 1 a 10.

```text
Leia docs/PADROES_UX_DESIGN_SYSTEM_IHP.md e a matriz da Fase 0 antes de editar o frontend. Evolua o Atlas incrementalmente, com as 11 rotas, a identidade visual e os fluxos existentes preservados.

Use os tokens semânticos IHP e mantenha contraste mínimo de 4,5:1 no texto. Formate valores em pt-BR, com números tabulares e alinhados à direita. Abra telas analíticas com síntese visual e ofereça o Modo Analista com classificações completas.

Mostre estado de validação, link oficial e proveniência junto dos dados críticos. Separe evidência confirmada, estimativa, dado preliminar, divergência, pendência e prazo encerrado. Encaminhe divergências para a Revisão Humana. Mantenha estágio, unidade de medida e contexto da fonte.

Use navegação agrupada, Busca global e Instituição em foco quando aplicáveis. Mantenha filtros reativos, chips removíveis, totalizador e recortes compartilháveis na URL. Em gráficos e mapas, ofereça Tabela, Fontes e Metodologia e Exportar CSV/JSON além da visualização.

Aplique os padrões específicos ao módulo da fase. Preserve a separação entre dotação e execução e entre UFPB e Rede EPCT. Mantenha um próximo passo operativo em estados vazios e resultados, incluindo atalhos para o comparador, a Oficina e a fila de Revisão Humana.

Valide teclado, foco, contraste, uso abaixo de 1024 px e regressão das 11 rotas. Teste a restauração de filtros pela URL, os links oficiais e a exportação quando fizerem parte do escopo. Registre verificações executadas e limitações.
```
