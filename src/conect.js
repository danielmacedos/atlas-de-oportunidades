const projectTypes=['Solução para governo','Implantação de política pública','Avaliação de política pública','Pesquisa e desenvolvimento (P&D)'];
const fundingStages=['A mapear','Identificada','Em análise','Elegibilidade validada','Financiamento formalizado'];
const conectLabels={
  competence:'Competência vinculada',skills:'Equipe, competências e infraestrutura',track:'Experiência e evidências',
  demand:'Problema público ou demanda do governo',solution:'Solução e abordagem',outputs:'Entregáveis e resultados esperados',
  indicators:'Indicadores e método de avaliação',partners:'Parceiros e responsáveis',cost:'Custo estimado (R$)',
  fundingStatus:'Estágio do financiamento',fundingName:'Fonte principal de financiamento',fundingLink:'Registro vinculado no Atlas',
  fit:'Aderência, requisitos e pendências do financiamento',next:'Próximo passo'
};
Object.assign(labels,conectLabels);
let conectFilters={};

function relatedFunding(link){
  const [group,id]=String(link??'').split(':');
  if(group==='d')return fundingDirectory.find(x=>x.id===id);
  if(!['o','a','f'].includes(group))return undefined;
  return find(group,id);
}

function hasFunding(project){
  return Boolean(project.fundingName||relatedFunding(project.fundingLink));
}

function conect(){
  const projects=data.p.filter(x=>Object.entries(conectFilters).every(([key,value])=>!value||
    (key==='q'?norm([x.title,x.org,x.territory,x.fundingName,relatedFunding(x.fundingLink)?.title,find('c',x.competence)?.title].join(' ')).includes(norm(value)):x[key]===value)));
  const counts=[
    ['Competências cadastradas',data.c.length],
    ['Projetos na carteira',data.p.length],
    ['Projetos com fonte a mapear',data.p.filter(x=>!hasFunding(x)).length]
  ];
  return '<section class="hero conect-hero"><div class="kicker">Portfólio de projetos</div><h1>Conect</h1><p>Conecte o capital intelectual às demandas de governo e identifique uma fonte de financiamento para cada projeto.</p><div class="actions">'+
    btn('+ Novo projeto','edit-p','','primary')+btn('+ Cadastrar competência','edit-c','','secondary')+btn('Consultar fontes','page','funding','secondary')+btn('Oficina de Projetos','page','workshop','secondary')+'</div></section>'+
    '<div class="metrics action-metrics">'+counts.map(([title,count])=>'<div class="card"><span>'+title+'</span><strong>'+count+'</strong></div>').join('')+'</div>'+
    '<div class="action-grid"><section class="panel"><h2>Capital intelectual</h2>'+
    (data.c.length?data.c.map(x=>'<article class="item"><h3>'+esc(x.title)+'</h3><p class="muted">'+esc([x.institution,x.theme].filter(Boolean).join(' · '))+'</p><div class="tools">'+btn('Editar competência','edit-c',x.id)+btn('Criar projeto','conect-from',x.id)+'</div></article>').join(''):
      empty('Cadastre a primeira competência','Registre quem pode desenvolver a solução e quais capacidades já estão disponíveis.'))+'</section>'+
    '<section class="panel"><h2>Carteira de projetos</h2><form id="conect-filters"><div class="fields">'+
    textField('q',conectFilters.q,{label:'Buscar projeto, governo ou fonte'})+
    textField('kind',conectFilters.kind,{label:'Tipo de projeto',options:projectTypes,empty:'Todos'})+
    textField('fundingStatus',conectFilters.fundingStatus,{options:fundingStages,empty:'Todos'})+
    '</div><div class="tools"><button class="primary">Filtrar projetos</button>'+btn('Limpar','conect-clear')+'</div></form>'+
    (projects.length?projects.map(projectCard).join(''):empty('Nenhum projeto encontrado',data.p.length?'Ajuste a busca ou os filtros.':'Cadastre uma proposta a partir de uma competência.'))+'</section></div>'+integraPanel();
}

function projectCard(x){
  const funding=relatedFunding(x.fundingLink);
  const headline=[x.org,x.territory,find('c',x.competence)?.title].filter(Boolean).join(' · ');
  const [group,id]=String(x.fundingLink??'').split(':');
  const linked=group==='d'&&funding?'<a href="'+esc(funding.url)+'" target="_blank" rel="noopener noreferrer">Fonte oficial</a>':group==='f'?sourceLink(id):funding?btn('Ver registro no Atlas','edit-'+group,id):'';
  return '<article class="item conect-project"><div class="tools"><h3>'+esc(x.title)+'</h3>'+tag(x.kind)+reviewTag(x)+'</div>'+
    '<p class="muted">'+esc(headline)+'</p><div class="conect-funding"><strong>'+esc(x.fundingName||funding?.title||'Fonte a mapear')+'</strong>'+
    tag(x.fundingStatus)+(linked?'<div>'+linked+'</div>':'')+'</div>'+
    (x.matchIntegra?'<p>'+integraLink(x.matchIntegra.urlAtivo,'Ativo Integra')+' · '+integraLink(x.matchIntegra.urlFonte,'Fonte do match')+'</p>':'')+
    (x.next?'<p><strong>Próximo passo</strong><br>'+esc(x.next)+'</p>':'')+
    '<div class="tools">'+btn('Abrir projeto','edit-p',x.id)+btn('Revisar projeto','review-p',x.id)+'</div></article>';
}

function conectEditor(group,id,competence='',options={}){
  const route=options.route??'';
  const defaultFunding=regionalRoutes[route]?.funding??'';
  const x=find(group,id);
  const field=(key,opts)=>textField(key,x?.[key]??'',opts);
  let body=field('title',{required:true});
  if(group==='c'){
    body+=field('institution',{required:true})+field('theme')+field('territory')+
      field('skills',{area:true,required:true})+field('track',{area:true})+sourceField(x?.source);
  }else{
    if(options.regional||x?.regionalRoute)body+=regionalFields(x,route);
    const linkedRecords=[
      ...fundingDirectory.map(item=>['d:'+item.id,'Diretório · '+item.short]),
      ...data.o.map(o=>['o:'+o.id,'Oportunidade · '+o.title]),
      ...data.a.map(a=>['a:'+a.id,'Ação · '+a.action+' · '+a.title]),
      ...data.f.map(f=>['f:'+f.id,'Referência · '+f.title])
    ];
    body+=textField('competence',x?.competence??competence,{options:data.c.map(c=>[c.id,c.title+' · '+c.institution]),required:true})+
      field('kind',{label:'Tipo de projeto',options:projectTypes,required:true})+
      field('org',{label:'Governo ou órgão demandante',required:true})+field('territory')+
      field('demand',{area:true,required:true})+field('solution',{area:true,required:true})+
      field('outputs',{area:true})+field('indicators',{area:true})+field('partners',{area:true})+
      field('cost',{type:'number',attr:'min="0" step="0.01"'})+field('deadline',{type:'date'})+
      '<div class="info full">Registre a fonte principal, a situação da elegibilidade e o documento de respaldo. Uma fonte em análise pode permanecer como hipótese.</div>'+
      field('fundingName')+textField('fundingLink',x?.fundingLink??defaultFunding,{options:linkedRecords})+
      textField('fundingStatus',x?.fundingStatus??fundingStages[defaultFunding?1:0],{options:fundingStages,required:true})+
      textField('evidence',x?.evidence??(defaultFunding?'Hipótese':'Pendência'),{label:'Classificação da informação sobre financiamento',options:evidence,required:true})+
      sourceField(x?.source)+field('fit',{area:true})+field('next',{area:true});
  }
  modal((x?'Editar ':'Cadastrar ')+(group==='c'?'competência':'projeto'),body,async values=>{
    validateConect(group,values);
    await persist(version(group,group==='p'?{...values,review:null,...(x?.matchIntegra?{matchIntegra:x.matchIntegra}:{})}:x?.integraAtivo?{...values,integraAtivo:x.integraAtivo}:values,x,x?'Edição do registro':'Cadastro no Conect'));
  },recordHistory(x));
}

function validateConect(group,values){
  if(!values.title)throw Error('Informe o título.');
  if(group==='c'){
    if(!values.institution||!values.skills)throw Error('Informe a instituição e as competências disponíveis.');
    return;
  }
  if(!find('c',values.competence)||!values.org||!values.demand||!values.solution||!projectTypes.includes(values.kind)){
    throw Error('Informe a competência, o tipo de projeto, o órgão, a demanda e a solução.');
  }
  if(values.regionalRoute&&(!Object.hasOwn(regionalRoutes,values.regionalRoute)||!values.regionalProponent||!values.territory)){
    throw Error('Informe uma rota válida, o proponente e o território do projeto regional.');
  }
  const stage=fundingStages.indexOf(values.fundingStatus);
  if(stage<0||!evidence.includes(values.evidence))throw Error('Informe o estágio do financiamento e a classificação da informação.');
  if(stage>0&&!hasFunding(values))throw Error('Indique a fonte principal ou vincule um registro no Atlas.');
  if((stage>=3||values.evidence==='Fato confirmado')&&find('f',values.source)?.evidence!=='Fato confirmado'){
    throw Error('Vincule uma referência classificada como fato confirmado para documentar o financiamento.');
  }
  if(stage>=3&&!values.fit)throw Error('Descreva os requisitos conferidos ou identifique o instrumento que formalizou o financiamento.');
}
