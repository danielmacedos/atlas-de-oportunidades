const fundingCategories={
  nacional:'Fundos nacionais',
  internacional:'Fundos internacionais',
  banco:'Bancos de desenvolvimento no Brasil',
  multilateral:'Organismos multilaterais'
};
const mpoInternational='https://www.gov.br/planejamento/pt-br/assuntos/assuntos-internacionais-e-desenvolvimento/';
const fundingDirectory=[
  ['fndct','nacional','FNDCT','Fundo Nacional de Desenvolvimento Científico e Tecnológico','Ciência, tecnologia e inovação','Fomento à pesquisa, à infraestrutura científica e à inovação. Consulte o instrumento para conferir proponentes, despesas e contrapartidas.','https://www.gov.br/mcti/pt-br/acompanhe-o-mcti/fndct/paginas/publicacoes/ManualOperativodoFNDCTReviso2024OUTv1.pdf'],
  ['clima','nacional','Fundo Clima','Fundo Nacional sobre Mudança do Clima','Clima e infraestrutura','Consulte as linhas reembolsáveis do BNDES para mitigação e adaptação, incluindo desenvolvimento urbano resiliente.','https://www.bndes.gov.br/wps/portal/site/home/financiamento/produto/fundo-clima'],
  ['amazonia','nacional','Fundo Amazônia','Fundo Amazônia','Florestas e bioeconomia','Apoio não reembolsável administrado pelo BNDES. Confira os critérios territoriais, as diretrizes e o canal de apresentação.','https://www.fundoamazonia.gov.br/pt/como-apresentar-projetos/'],
  ['fnma','nacional','FNMA','Fundo Nacional do Meio Ambiente','Meio ambiente','Consulte os editais do MMA para identificar temas, proponentes e regras de apresentação.','https://www.gov.br/mma/pt-br/composicao/secex/dfre/fundo-nacional-do-meio-ambiente/editais-e-termos-de-referencia-1'],
  ['fne','nacional','FNE','Fundo Constitucional de Financiamento do Nordeste','Desenvolvimento produtivo','Crédito operado pelo Banco do Nordeste para atividades produtivas na área da Sudene. Confira se a entidade executora se enquadra na linha.','https://www.gov.br/sudene/pt-br/assuntos/fne'],
  ['fdne','nacional','FDNE','Fundo de Desenvolvimento do Nordeste','Infraestrutura e desenvolvimento produtivo','Consulte na Sudene as regras de enquadramento de projetos de investimento e os agentes operadores.','https://www.gov.br/sudene/pt-br/assuntos/fdne'],
  ['fno','nacional','FNO','Fundo Constitucional de Financiamento do Norte','Desenvolvimento produtivo','Crédito operado pelo Banco da Amazônia para atividades produtivas na Região Norte.','https://www.bancoamazonia.com.br/linhas-de-fomento/fno'],
  ['fust','nacional','FUST','Fundo de Universalização dos Serviços de Telecomunicações','Conectividade','Consulte as linhas e os perfis de beneficiários. A linha BNDES FUST Automático · Crédito Conectividade é voltada a provedores elegíveis.','https://www.bndes.gov.br/wps/portal/site/home/financiamento/produto/fust-automatico-conectividade'],
  ['gcf','internacional','GCF','Fundo Verde para o Clima','Mitigação e adaptação climática','Estruture a proposta com uma entidade acreditada e verifique as exigências nacionais de encaminhamento.','https://www.greenclimate.fund/access-funding/accreditation'],
  ['gef','internacional','GEF','Fundo Global para o Meio Ambiente','Biodiversidade, clima e recursos naturais','Verifique as prioridades, o papel da agência GEF e as condições de endosso nacional.','https://www.thegef.org/projects-operations/how-projects-work'],
  ['af','internacional','Adaptation Fund','Fundo de Adaptação','Adaptação climática','A apresentação de projetos ocorre por entidade implementadora acreditada. Consulte as modalidades e orientações do fundo.','https://www.adaptation-fund.org/apply-funding/project-funding/'],
  ['focem','internacional','FOCEM','Fundo para a Convergência Estrutural do Mercosul','Integração regional e infraestrutura','Consulte os programas e os procedimentos de apresentação do Mercosul, incluindo o papel da unidade técnica nacional.','https://focem.mercosur.int/pt/presentacion-projetos/'],
  ['bndes','banco','BNDES','Banco Nacional de Desenvolvimento Econômico e Social','Infraestrutura, inovação e transição ecológica','Consulte o produto, o público elegível e o canal de solicitação, direto ou por instituição financeira credenciada.','https://www.bndes.gov.br/wps/portal/site/home/financiamento'],
  ['bnb','banco','BNB','Banco do Nordeste do Brasil','Infraestrutura e desenvolvimento regional','Consulte o crédito para o poder público. O enquadramento é feito por produto e perfil do tomador.','https://www.bnb.gov.br/poder-publico/credito'],
  ['basa','banco','Banco da Amazônia','Banco da Amazônia','Desenvolvimento regional','Banco operador do FNO. Consulte os produtos, os beneficiários e o recorte territorial.','https://www.bancoamazonia.com.br/linhas-de-fomento/fno'],
  ['bdmg','banco','BDMG','Banco de Desenvolvimento de Minas Gerais','Infraestrutura municipal','Consulte as condições do crédito para municípios no recorte do banco.','https://www.bdmg.mg.gov.br/editalmunicipios/'],
  ['bid','multilateral','BID','Banco Interamericano de Desenvolvimento','Gestão pública, infraestrutura e desenvolvimento social','Consulte a estratégia para o Brasil para preparar propostas de crédito ou cooperação técnica e identificar o interlocutor institucional.','https://www.iadb.org/en/who-we-are/country-offices/brazil'],
  ['bird','multilateral','Banco Mundial (BIRD)','Banco Internacional para Reconstrução e Desenvolvimento','Serviços públicos, infraestrutura e resiliência','Consulte operações e instrumentos do Banco Mundial no Brasil. Verifique o proponente e o rito aplicável ao crédito externo.','https://www.worldbank.org/ext/pt/country/brazil'],
  ['caf','multilateral','CAF','Banco de Desenvolvimento da América Latina e do Caribe','Infraestrutura e integração regional','Banco multilateral de desenvolvimento. Consulte a página do MPO para identificar o canal institucional brasileiro e o rito de projetos.',mpoInternational+'bancos-multilaterias-de-desenvolvimento'],
  ['fonplata','multilateral','FONPLATA','FONPLATA Banco de Desenvolvimento','Infraestrutura urbana e integração regional','Consulte os projetos financiados no Brasil e verifique o enquadramento de uma eventual operação de crédito.','https://www.fonplata.org/pt/projetos/brasil'],
  ['ndb','multilateral','NDB','Novo Banco de Desenvolvimento','Infraestrutura e desenvolvimento sustentável','Consulte a carteira de projetos, com filtro por país, para identificar precedentes e instrumentos aplicáveis.','https://www.ndb.int/projects/'],
  ['fida','multilateral','FIDA','Fundo Internacional de Desenvolvimento Agrícola','Desenvolvimento rural e agricultura familiar','Instituição financeira internacional e agência especializada da ONU. Consulte os projetos e as modalidades de apoio no Brasil.','https://www.ifad.org/en/w/countries/brazil'],
  ['pnud','multilateral','PNUD','Programa das Nações Unidas para o Desenvolvimento','Governança e políticas públicas','Parceiro de cooperação técnica. Verifique o projeto de cooperação, os parceiros e a origem dos recursos em cada caso.','https://www.undp.org/pt/brazil/pnud-no-brasil'],
  ['unops','multilateral','UNOPS','Escritório das Nações Unidas de Serviços para Projetos','Infraestrutura, compras e implantação','Parceiro de implementação. Verifique o instrumento de cooperação e a entidade responsável pelos recursos.','https://www.unops.org/brazil'],
  ['fao','multilateral','FAO','Organização das Nações Unidas para a Alimentação e a Agricultura','Segurança alimentar e desenvolvimento rural','Parceiro de cooperação técnica em agricultura e alimentação. Consulte os programas no Brasil e a fonte de recursos de cada iniciativa.','https://www.fao.org/brasil/pt/']
].map(([id,category,short,title,theme,route,url])=>({id,category,short,title,theme,route,url}));
let fundingFilters={};

function fundingDirectoryPage(){
  const rows=fundingDirectory.filter(x=>(!fundingFilters.category||x.category===fundingFilters.category)&&
    (!fundingFilters.q||norm([x.short,x.title,x.theme,x.route].join(' ')).includes(norm(fundingFilters.q))));
  return heading('Fontes de financiamento','Consulte fundos, bancos e organismos e vincule fontes candidatas aos projetos do Conect.',btn('Abrir Conect','page','conect'))+
    '<section class="panel"><form id="funding-filters"><div class="fields">'+
    textField('q',fundingFilters.q,{label:'Buscar por nome, sigla ou tema'})+
    textField('category',fundingFilters.category,{label:'Categoria',options:Object.entries(fundingCategories),empty:'Todas'})+
    '</div><div class="tools"><button class="primary">Filtrar fontes</button>'+btn('Limpar','funding-clear')+'</div></form><p class="muted">'+rows.length+' fontes e parceiros encontrados</p></section>'+
    (rows.length?Object.entries(fundingCategories).map(([category,label])=>{
      const group=rows.filter(x=>x.category===category);
      return group.length?'<section class="panel"><h2>'+label+'</h2><div class="funding-grid">'+group.map(fundingCard).join('')+'</div></section>':'';
    }).join(''):empty('Nenhuma fonte encontrada','Ajuste a busca ou a categoria.'))+
    '<p class="muted">Cada projeto requer conferência do instrumento, da elegibilidade e da disponibilidade de recursos. Para crédito externo do setor público, consulte a <a href="'+mpoInternational+'cofiex" target="_blank" rel="noopener noreferrer">Cofiex</a>.</p>';
}
function fundingCard(x){
  const name=x.short===x.title?x.title:x.short+' · '+x.title;
  const saved=data.f.find(f=>f.id==='directory-'+x.id);
  return '<article class="funding-card"><span class="tag">'+esc(x.theme)+'</span><h3>'+esc(name)+'</h3><p>'+esc(x.route)+'</p>'+
    '<div class="tools"><a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">Fonte oficial</a>'+
    (saved?btn('Ver referência','edit-f',saved.id):btn('Salvar referência','funding-save',x.id))+'</div></article>';
}
function saveFundingReference(id){
  const x=fundingDirectory.find(item=>item.id===id);
  if(!x)return;
  const referenceId='directory-'+x.id;
  modal('Salvar referência','<div class="info full">'+esc(x.title)+'<br>'+esc(x.route)+'</div>',async()=>{
    if(find('f',referenceId))return;
    const next=structuredClone(data);
    next.f.unshift({id:referenceId,title:x.title,kind:'Fonte oficial',url:x.url,
      reference:x.route,evidence:'Fato confirmado',interpretation:'Referência institucional. A elegibilidade depende do instrumento e da revisão do projeto.',history:[]});
    await persist(next);
  });
}
