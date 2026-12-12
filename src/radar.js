const cnpqCalls='https://www.gov.br/cnpq/pt-br/chamadas/todas-as-chamadas/chamadas-2026/';
const incraTeds='https://www.gov.br/incra/pt-br/centrais-de-conteudos/publicacoes/editais-de-licitacoes/termo-de-execucao-descentralizada/2026/';
const erasmusGuide='https://erasmus-plus.ec.europa.eu/programme-guide/part-b/';
const radarChecked='2026-11-26';
const radarGroups={nacional:'Editais nacionais',internacional:'Editais internacionais',ted:'TEDs firmados'};
const radarCalls=[
  ['arc-34','nacional','CNPq 34/2026 · Auxílio à Promoção de Eventos (ARC)','CNPq','Brasil','Eventos científicos e tecnológicos','2026-12-04','','Apoio a eventos científicos, tecnológicos e de inovação de grande porte realizados no Brasil.','Confira o perfil do proponente e a janela de realização do evento no edital.',cnpqCalls+'chamada-no-34-2026/chamada-publica-cnpq-N-34-2026'],
  ['mai-dai-30','nacional','CNPq/CAPES 30/2026 · MAI/DAI','CNPq e CAPES','Brasil','Pós-graduação e inovação','2026-12-11','','Projetos de mestrado e doutorado para inovação vinculados a demandas de parceiros.','Universidades e instituições de pesquisa com parceiros do setor produtivo, do poder público ou do terceiro setor.','https://www.gov.br/capes/pt-br/assuntos/noticias/abertas-as-inscricoes-para-o-programa-de-mestrado-e-doutorado-para-inovacao-em-parceria-com-empresas'],
  ['produtividade-33','nacional','CNPq 33/2026 · Bolsas de Produtividade','CNPq','Brasil','Pesquisa e desenvolvimento tecnológico','2027-01-07','','Bolsas nas modalidades DT, PQ e PQ Sênior.','Candidatura individual de pesquisador, conforme critérios da modalidade e do comitê assessor.',cnpqCalls+'chamada-no-33-2026/chamada-publica-cnpq-N-33-2026'],
  ['lelia-23','nacional','CNPq/MIR 23/2026 · Programa Lélia Gonzalez','CNPq e Ministério da Igualdade Racial','Brasil','Desigualdades étnico-raciais','2027-03-01','','Apoio à produção científica sobre desigualdades étnico-raciais na ciência, na educação e na sociedade.','Confira as condições de elegibilidade, a composição da equipe e as linhas de pesquisa previstas na chamada.',cnpqCalls+'chamada-no-23-2026/'],
  ['jean-monnet','internacional','Erasmus+ 2027 · Jean Monnet no ensino superior','Comissão Europeia','Internacional','Ensino superior e estudos sobre a União Europeia','2027-02-03','17h, horário de Bruxelas','Apoio a módulos, cátedras e centros de excelência em estudos sobre a União Europeia.','Instituições de ensino superior de países não associados podem candidatar-se, conforme a modalidade e o guia.',erasmusGuide+'jean-monnet-actions/higher-education'],
  ['brasil-suecia','internacional','MCTI/CNPq/CISB/SAAB 37/2026 · Brasil–Suécia','MCTI, CNPq, CISB e SAAB','Brasil e Suécia','Mobilidade científica','2027-03-12','','Bolsas para doutorado-sanduíche ou pós-doutorado na Suécia nas áreas priorizadas pela chamada.','Candidatura individual. Confira as áreas temáticas, as regras de cada modalidade e os documentos exigidos.',cnpqCalls+'chamada-no-37-2026'],
  ['brasil-franca','internacional','MCTI/CNPq/ANR 32/2026 · Brasil–França','MCTI, CNPq e ANR','Brasil e França','Pesquisa e cooperação científica','2027-03-31','','Projetos de pesquisa conjuntos entre grupos brasileiros e franceses.','O prazo nesta ficha é o publicado pelo CNPq. Confira também as exigências e o cronograma da ANR para a equipe francesa.',cnpqCalls+'chamada-no-32-2026/chamada-publica-cnpq-N-32-2026'],
  ['erasmus-vet','internacional','Erasmus+ 2027 · Formação profissional na América Latina','Comissão Europeia','América Latina','Educação profissional e tecnológica','2027-05-12','17h, horário de Bruxelas','Desenvolvimento de capacidades na educação profissional. Tópico ERASMUS-EDU-2027-CB-VET-LA.','Instituições de países não associados podem participar como parceiras. A coordenação cabe a uma organização elegível da UE ou de país associado.',erasmusGuide+'key-action-2/capacity-building-vet']
].map(([id,group,title,org,territory,theme,deadline,time,purpose,requirements,url])=>({id,group,title,org,territory,theme,deadline,time,purpose,requirements,url}));
const radarTeds=[
  {id:'incra-unb-255',group:'ted',title:'TED 255/2026 · Incra e UnB',org:'Incra',institution:'Universidade de Brasília',territory:'Federal',theme:'Educação na reforma agrária',signed:'2026-11-17',amount:12996995.76,purpose:'Realizar encontros nacionais de educação e pesquisa na reforma agrária, no contexto dos 30 anos do Pronera.',url:incraTeds+'ted_termo_de_execucao_255_2026_incra_unb.pdf/@@display-file/file'},
  {id:'secties-fapesq-0059',group:'ted',title:'TED 0059/2026 · SECTIES e FAPESQ',org:'SECTIES da Paraíba',institution:'Fundação de Apoio à Pesquisa do Estado da Paraíba',territory:'Paraíba · estadual',theme:'Eventos científicos',signed:'2026-11-12',amount:200000,purpose:'Realizar o 40º Encontro de Física do Norte e Nordeste. Extrato no Diário Oficial da Paraíba de 17/11/2026.',url:'https://auniao.pb.gov.br/servicos/doe/2026/novembro/diario-oficial-17-11-2026-portal.pdf#page=36'},
  {id:'incra-ifpb-238',group:'ted',title:'TED 238/2026 · Incra e IFPB',org:'Incra',institution:'Instituto Federal da Paraíba (IFPB)',territory:'Paraíba · federal',theme:'Ensino superior e reforma agrária',signed:'2026-07-06',amount:4950000,purpose:'Ofertar uma turma de bacharelado em Zootecnia a beneficiários do Pronera. Precedente do IFPB incluído pela relevância institucional.',url:incraTeds+'ted_termo_de_execucao_238_2026_incra_ifpb.pdf/@@display-file/file'}
];
let radarFilters={};
const radarWindows={breve:'Vencendo em 15 dias',abertos:'Abertos',encerrados:'Encerrados'};

function radarWindowMatches(item, key, today){
  if(!key)return true;
  if(item.group==='ted')return false;
  if(key==='encerrados')return item.deadline<today;
  if(key==='abertos')return item.deadline>=today;
  const end=new Date(today+'T00:00:00Z');
  end.setUTCDate(end.getUTCDate()+15);
  return item.deadline>=today&&item.deadline<=end.toISOString().slice(0,10);
}

function radarHighlights(today){
  return '<div class="radar-highlights" aria-label="Destaques por prazo">'+Object.entries(radarWindows).map(([key,label])=>
    '<button type="button" data-act="radar-prazo" data-id="'+key+'" aria-pressed="'+(radarFilters.prazo===key)+'">'+
    '<span>'+label+'</span><strong>'+radarCalls.filter(item=>radarWindowMatches(item,key,today)).length+'</strong></button>').join('')+'</div>';
}

function radarQuickFilters(){
  return '<div class="radar-quick tools" role="group" aria-label="Filtros rápidos do radar">'+
    [['','Todos',radarCalls.length+radarTeds.length],...Object.entries(radarGroups).map(([group,label])=>
      [group,label,group==='ted'?radarTeds.length:radarCalls.filter(x=>x.group===group).length])].map(([group,label,count])=>
      '<button type="button" data-act="radar-group" data-id="'+group+'" aria-pressed="'+((radarFilters.group??'')===group)+'">'+
      esc(label)+' <span>'+count+'</span></button>').join('')+'</div>';
}


function radarDate(){
  const formatter=new Intl.DateTimeFormat('en',{timeZone:'America/Fortaleza',year:'numeric',month:'2-digit',day:'2-digit'});
  const parts=Object.fromEntries(formatter.formatToParts(new Date()).map(({type,value})=>[type,value]));
  return [parts.year,parts.month,parts.day].join('-');
}
function radarStatus(x,today){
  if(x.group==='ted')return 'Firmado';
  if(x.deadline<today)return 'Prazo encerrado';
  return x.deadline===today?'Prazo hoje':'Prazo a vencer';
}
function radar(){
  const today=radarDate();
  const listed=[...radarCalls,...radarTeds].filter(x=>{
    const q=norm(radarFilters.q?.trim());
    return radarWindowMatches(x,radarFilters.prazo,today)&&(!radarFilters.group||x.group===radarFilters.group)&&
      (!radarFilters.status||radarStatus(x,today)===radarFilters.status)&&
      (!q||norm([x.title,x.org,x.institution,x.theme,x.territory,x.purpose].join(' ')).includes(q));
  });
  return '<section class="panel radar" aria-labelledby="radar-title"><div class="heading"><div><h2 id="radar-title">Radar de editais e TEDs</h2><p>Seleção conferida em '+date(radarChecked)+'. Os TEDs firmados servem como precedentes de parceria.</p></div></div>'+
    radarHighlights(today)+radarQuickFilters()+'<form id="radar-filters"><div class="fields filters">'+textField('q',radarFilters.q,{label:'Buscar edital, órgão, instituição ou tema'})+
    textField('group',radarFilters.group,{label:'Tipo de registro',options:Object.entries(radarGroups),empty:'Todos'})+
    textField('status',radarFilters.status,{label:'Situação',options:['Prazo a vencer','Prazo hoje','Prazo encerrado','Firmado'],empty:'Todas'})+
    '</div><div class="tools"><button class="primary">Filtrar radar</button>'+btn('Limpar filtros','radar-clear')+'</div></form>'+
    '<p class="muted">'+listed.length+(listed.length===1?' registro no radar':' registros no radar')+'</p>'+
    (listed.length?Object.entries(radarGroups).map(([group,label])=>{
      const rows=listed.filter(x=>x.group===group);
      return rows.length?'<section class="radar-group"><h3>'+label+'</h3><div class="funding-grid">'+rows.map(x=>radarCard(x,today)).join('')+'</div></section>':'';
    }).join(''):empty('Nenhum registro com esses filtros','Busque por outro termo ou limpe os filtros.'))+'</section>';
}
function radarCard(x,today){
  const ted=x.group==='ted';
  const timing=ted?'Assinatura: '+date(x.signed):'Prazo: '+date(x.deadline)+(x.time?' · '+x.time:'');
  const saved=find('o','radar-'+x.id);
  return '<article class="funding-card">'+tag(radarStatus(x,today))+'<h3>'+esc(x.title)+'</h3><p class="radar-meta">'+
    esc([x.org,x.institution,x.territory].filter(Boolean).join(' · '))+'<br><strong>'+esc(timing)+'</strong>'+
    (ted?'<br>Valor do instrumento: '+finance(x.amount):'')+'</p><p>'+esc(x.purpose)+'</p>'+
    (x.requirements?'<p>'+esc(x.requirements)+'</p>':'')+'<div class="tools"><a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+(ted?'Ver termo ou extrato':'Ver chamada oficial')+'</a>'+
    (ted?'':saved?btn('Abrir ficha','edit-o',saved.id):x.deadline>=today?btn('Adicionar para revisão','radar-import',x.id):'')+'</div></article>';
}
function radarImportData(x){
  const next=structuredClone(data);
  const id='radar-'+x.id;
  if(find('o',id))return next;
  if(x.deadline<radarDate())throw Error('O prazo registrado para esta chamada já se encerrou.');
  if(!find('f',id)){
    next.f.unshift({id,title:x.title,kind:'Fonte oficial',url:x.url,reference:'Chamada oficial consultada em '+date(radarChecked)+'.',evidence:'Fato confirmado',history:[]});
  }
  next.o.unshift({id,title:x.title,type:'Chamada pública',org:x.org,territory:x.territory,theme:x.theme,deadline:x.deadline,
    purpose:x.purpose,requirements:x.requirements,docs:x.url,source:id,evidence:'Fato confirmado',stage:'Mapeamento',priority:'A definir',
    interpretation:'Prazo publicado: '+date(x.deadline)+(x.time?' · '+x.time:'')+'. Conferir elegibilidade e eventuais retificações na revisão.',budget:[],review:null,history:[]});
  return next;
}
function radarImport(id){
  const x=radarCalls.find(item=>item.id===id);
  if(!x)return;
  modal('Adicionar edital para revisão','<div class="info full">'+esc(x.title)+'<br>'+esc(date(x.deadline)+(x.time?' · '+x.time:''))+'</div>',
    async()=>{await persist(radarImportData(x));});
}
