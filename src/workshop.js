const regionalRoutes={
  fne:{
    label:'FNE',title:'Fundo Constitucional de Financiamento do Nordeste',funding:'d:fne',
    url:'https://www.gov.br/sudene/pt-br/assuntos/fne',
    summary:'Crédito para atividades produtivas na área de atuação da Sudene. O Banco do Nordeste opera as linhas do fundo.',
    checks:['Verificar município, setor, porte e perfil do tomador.','Identificar a linha do FNE e conferir itens financiáveis, contrapartidas e garantias.','Preparar a proposta para análise pelo Banco do Nordeste.']
  },
  fdne:{
    label:'FDNE',title:'Fundo de Desenvolvimento do Nordeste',funding:'d:fdne',
    url:'https://www.gov.br/sudene/pt-br/assuntos/fdne/guia-de-financiamento',
    summary:'Financiamento a projetos de investimento. A Sudene analisa a consulta prévia e o agente operador escolhido analisa o projeto.',
    checks:['Conferir localização, setor e condições do empreendimento.','Preparar a consulta prévia para enquadramento pela Sudene.','Após o enquadramento, tratar do projeto definitivo com um agente operador habilitado.']
  },
  sudene:{
    label:'Sudene',title:'Superintendência do Desenvolvimento do Nordeste',funding:'',
    url:'https://www.gov.br/sudene/pt-br',
    summary:'Planejamento regional e orientação sobre os instrumentos da área de atuação da Sudene.',
    checks:['Identificar a prioridade regional e delimitar os municípios beneficiados.','Conferir qual instrumento se aplica ao proponente e ao objeto.','Registrar a fonte candidata no Conect após identificar a rota de financiamento.']
  },
  bnb:{
    label:'Banco do Nordeste',title:'Crédito para o poder público',funding:'d:bnb',
    url:'https://www.bnb.gov.br/poder-publico/credito',
    summary:'Consulta às linhas do Banco do Nordeste para órgãos públicos. A ficha registra o banco como referência para identificar o produto e o tomador elegíveis.',
    checks:['Identificar o ente tomador e o objeto do investimento.','Conferir os produtos aplicáveis, as condições de crédito e as exigências do ente.','Preparar a documentação para análise pelo Banco do Nordeste.']
  }
};
Object.assign(labels,{
  regionalRoute:'Rota de desenvolvimento regional',regionalProponent:'Proponente ou tomador do crédito',
  regionalCounterpart:'Contrapartidas, garantias e arranjo institucional',regionalReadiness:'Documentos disponíveis e pendências de preparação'
});

function workshop(){
  const projects=data.p.filter(project=>(Object.hasOwn(regionalRoutes,project.regionalRoute)||project.matchIntegra));
  return heading('Oficina de Projetos','Desenvolvimento Regional',btn('Abrir Conect','page','conect'))+
    '<section class="hero workshop-hero"><h2>Da demanda regional ao projeto de investimento</h2>'+
    '<p>Defina o território, a competência da equipe e o proponente. Identifique a rota de financiamento e organize a documentação antes da análise de elegibilidade.</p>'+
    '<div class="actions">'+btn('+ Estruturar projeto','regional-new','','primary')+btn('Cadastrar competência','edit-c','','secondary')+'</div></section>'+
    '<section class="panel"><h2>Rotas e instituições</h2><div class="funding-grid workshop-routes">'+Object.entries(regionalRoutes).map(([id,route])=>
      '<article class="funding-card"><span class="tag">'+esc(route.label)+'</span><h3>'+esc(route.title)+'</h3><p>'+esc(route.summary)+'</p>'+
      '<ol>'+route.checks.map(step=>'<li>'+esc(step)+'</li>').join('')+'</ol><div class="tools">'+
      btn('Usar na oficina','regional-new',id)+'<a href="'+esc(route.url)+'" target="_blank" rel="noopener noreferrer">Orientações oficiais</a></div></article>'
    ).join('')+'</div></section>'+
    '<section class="panel"><h2>Projetos em preparação</h2>'+
    (projects.length?projects.map(project=>'<div class="regional-project">'+tag(regionalRoutes[project.regionalRoute]?.label??'Estimativa · Integra')+projectCard(project)+'</div>').join(''):
      empty('Nenhum projeto da oficina cadastrado','Escolha uma rota e vincule uma competência do Conect para começar.'))+'</section>';
}

function regionalFields(project,route){
  return '<div class="info full">Oficina de Projetos · Desenvolvimento Regional</div>'+
    textField('regionalRoute',project?.regionalRoute??route,{options:Object.entries(regionalRoutes).map(([id,item])=>[id,item.label]),required:true})+
    textField('regionalProponent',project?.regionalProponent,{required:true})+
    textField('regionalCounterpart',project?.regionalCounterpart,{area:true})+
    textField('regionalReadiness',project?.regionalReadiness,{area:true});
}

function startRegionalProject(route){
  if(!data.c.length){
    notice('Cadastre primeiro uma competência para vinculá-la ao projeto.');
    conectEditor('c','');
    return;
  }
  conectEditor('p','','',{regional:true,route});
}
