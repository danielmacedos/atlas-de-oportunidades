const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const types=['LOA','LDO','Emenda parlamentar','Transferência discricionária','TED','Convênio','Chamada pública','Fundo','Banco multilateral','Programa ministerial'];
const evidence=['Pendência','Hipótese','Estimativa','Fato confirmado'];
const stages=['Mapeamento','Qualificação','Articulação','Acompanhamento','Encerrado'];
const priorities=['A definir','Alta','Média','Baixa'];
const sections={epct:['▥','Rede Federal EPCT'],ifpb:['▥','IFPB · UO 26417'],universidades:['▥','Universidades Federais'],home:['▦','Visão geral'],conect:['◇','Conect'],workshop:['▣','Oficina de Projetos'],funding:['▧','Fontes de financiamento'],a:['▥','Ações Orçamentárias'],official:['▤','PLDO e PLOA 2027'],o:['▤','Oportunidades'],compare:['▥','Comparar exercícios'],i:['◇','Incidência'],f:['▧','Fontes e referências'],review:['✓','Revisão humana']};
const labels={functionCode:'Função orçamentária',subfunctionCode:'Subfunção orçamentária',title:'Título',type:'Instrumento',min:'Ministério',org:'Órgão',unit:'Unidade responsável',program:'Programa',action:'Ação orçamentária',gnd:'GND',rp:'RP',mod:'Modalidade de aplicação',fund:'Fonte de recurso',territory:'Território',theme:'Tema',institution:'Instituição',audience:'Público-alvo',purpose:'Finalidade',requirements:'Requisitos',docs:'Documentos',deadline:'Prazo',contacts:'Contatos institucionais',stage:'Estágio de articulação',priority:'Prioridade',prob:'Probabilidade de avanço (%)',criteria:'Critérios e premissas',interpretation:'Interpretação e pontos a confirmar',evidence:'Classificação da informação',year:'Exercício',phase:'Fase da dotação',scope:'Recorte e metodologia',amount:'Dotação (R$)',basis:'Base da estimativa de impacto (R$)',rate:'Parcela da variação com efeito estimado (%)'};
const filterKeys=['min','org','program','action','territory','theme','fund','stage','priority','deadline','institution','type','evidence'];
const data={a:[],o:[],f:[],i:[],c:[],p:[]};
let actionFilters={}, activeAction='';
const pageRoutes={epct:'#rede-epct',ifpb:'#ifpb',universidades:'#universidades-federais',home:'',official:'#pldo-ploa',a:'#acoes-orcamentarias',compare:'#comparar',o:'#oportunidades',funding:'#financiamento',conect:'#conect',workshop:'#oficina',i:'#incidencia',f:'#referencias',review:'#revisao'};
const pageGroups=[
  ['', ['home']],
  ['Orçamento', ['official','a','compare','epct']],
  ['Fomento e projetos', ['o','funding','conect','workshop']],
  ['Gestão institucional', ['i','f','review']]
];
const locationPage=()=>Object.keys(pageRoutes).find(key=>pageRoutes[key]===location.hash)??'home';
let revision=0,page=locationPage(),filters={},selected={};
const btn=(label,act,id='',cls='')=>'<button type="button" class="'+cls+'" data-act="'+act+'" data-id="'+esc(id)+'">'+label+'</button>';
const heading=(title,desc,action='')=>'<div class="heading"><div><h1>'+title+'</h1><p>'+desc+'</p></div>'+action+'</div>';
const empty=(title,desc)=>'<div class="empty"><strong>'+title+'</strong>'+desc+'</div>';
const tag=v=>'<span class="tag '+({'Pendência':'warning','Hipótese':'purple','Estimativa':'blue'}[v]??'')+'">'+esc(v)+'</span>';
const date=v=>v?v.split('-').reverse().join('/'):'—';
const money=v=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v);
const finance=v=>'<span class="financial">'+money(v)+'</span>';
const percent=v=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(v)+'%';
const find=(group,id)=>data[group].find(x=>x.id===id);
const name=id=>find('o',id)?.title??'—';
const reviewScopes={'Decisão proposta':'Decisão','Contato institucional proposto':'Contato institucional','Publicação proposta':'Publicação'};
const latest=x=>x.review?.state==='Aprovado'&&(!reviewScopes[x.kind]||x.review.scope===reviewScopes[x.kind]);
const validUrl=v=>{try{return /^https?:$/.test(new URL(v).protocol);}catch{return false;}};
const textField=(key,value='',opts={})=>{
  const label=opts.label??labels[key]??key;
  const required=opts.required?' required':'';
  const attr=opts.attr??'';
  let control;
  if(opts.options){
    control='<select name="'+key+'"'+required+'><option value="">'+esc(opts.empty??'Selecione')+'</option>'+opts.options.map(raw=>{
      const [v,t]=Array.isArray(raw)?raw:[raw,raw];
      return '<option value="'+esc(v)+'"'+(String(value)===String(v)?' selected':'')+'>'+esc(t)+'</option>';
    }).join('')+'</select>';
  }else if(opts.area){control='<textarea name="'+key+'"'+required+'>'+esc(value)+'</textarea>';}
  else{control='<input name="'+key+'" type="'+(opts.type??'text')+'" value="'+esc(value)+'"'+required+' '+attr+'>';}
  return '<label class="'+(opts.area?'full':'')+'">'+esc(label)+control+'</label>';
};
const sourceField=(value,required=false)=>textField('source',value,{label:'Fonte ou referência cadastrada',options:data.f.map(x=>[x.id,x.title]),required});
const sourceLink=id=>{
  const x=find('f',id);
  if(!x)return '—';
  return validUrl(x.url)?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+'</a>':esc(x.title);
};
const reviewTag=x=>tag(latest(x)?'Aprovado para '+x.review.scope.toLowerCase():x.review?.state==='Solicitar ajustes'?'Ajustes solicitados':'A revisar');
const norm=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const filtered=()=>data.o.filter(x=>Object.entries(filters).every(([k,v])=>!v||(k==='q'?norm([...Object.values(x).filter(y=>typeof y==='string'),find('a',x.actionId)?.action,find('a',x.actionId)?.title].join(' ')).includes(norm(v)):(k==='action'?(find('a',x.actionId)?.action||x.action):x[k])===v)));
function opportunityTable(rows){
  if(!rows.length)return empty('Nenhuma oportunidade encontrada','Cadastre uma oportunidade ou ajuste os filtros.');
  return '<div class="table"><table><thead><tr><th>Oportunidade</th><th>Instrumento</th><th>Informação</th><th>Estágio</th><th>Prazo</th><th>Revisão</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+btn(esc(x.title),'edit-o',x.id)+'<br><small>'+esc([x.org,find('a',x.actionId)?.action||x.action].filter(Boolean).join(' · '))+'</small></td><td>'+esc(x.type||'—')+'</td><td>'+tag(x.evidence)+'</td><td>'+esc(x.stage||'—')+'</td><td>'+date(x.deadline)+'</td><td>'+reviewTag(x)+'</td></tr>').join('')+'</tbody></table></div>';
}
function home(){
  const entry=(label,title,desc,links)=>'<article class="home-entry"><p class="home-entry-label">'+label+'</p><h3>'+title+'</h3><p>'+desc+'</p><div class="tools">'+
    links.map(([text,target,action='page'])=>btn(text,action,target,'home-link')).join('')+'</div></article>';
  return '<section class="home-hero" aria-labelledby="atlas-title"><div class="home-hero-content"><p class="home-eyebrow">Instituto Horizonte Público</p>'+
    '<h1 id="atlas-title"><span>Atlas</span> <small>de Oportunidades Orçamentárias</small></h1>'+
    '<p>Consulte o orçamento público, encontre fontes de financiamento e estruture projetos para governos.</p><div class="actions">'+
    btn('Explorar o orçamento','page','official','home-primary')+btn('Ver editais e TEDs','page','o','home-secondary')+'</div></div></section>'+
    '<section class="home-service" aria-labelledby="home-service-title"><div><h2 id="home-service-title">Encontre financiamento para seu projeto</h2>'+
    '<p>O Atlas é um serviço do Instituto Horizonte Público que reúne dados orçamentários, editais e fontes de financiamento para ajudar equipes a estruturar projetos para governos e avaliar quais instrumentos se aplicam à sua proposta.</p></div>'+
    '<div class="actions">'+btn('Estruturar um projeto','page','workshop','primary')+btn('Consultar fontes','page','funding','home-service-secondary')+'</div></section>'+
    '<section class="home-modules" aria-labelledby="home-modules-title"><h2 id="home-modules-title">Explore o Atlas</h2><div class="home-entries">'+
    entry('Planejamento','Da competência ao projeto','Informe as competências da sua ICT. O Atlas ajuda você a identificar qual órgão procurar, com quem dialogar e o que pode ser financiado.',[['Cadastrar competências','','edit-c'],['Consultar PLDO e PLOA','official'],['Comparar exercícios','compare']])+
    entry('Oportunidades','Editais e TEDs','Veja prazos de chamadas e consulte precedentes de parceria.',[['Abrir radar','o']])+
    entry('Financiamento','Fundos e bancos','Encontre fundos, bancos de desenvolvimento e organismos multilaterais.',[['Consultar fontes','funding']])+
    entry('Conect','Carteira de projetos','Vincule competências institucionais, demandas de governo e fontes de financiamento.',[['Abrir projetos','conect'],['Oficina de Projetos','workshop']])+
    '</div></section><div class="split home-records"><section class="panel"><div class="heading"><h2>Oportunidades recentes</h2>'+btn('+ Nova oportunidade','edit-o','','primary')+'</div>'+
    (data.o.length?opportunityTable(data.o.slice(0,4)):'<p class="muted">Consulte editais com prazo publicado e precedentes de TED.</p>'+btn('Abrir radar de editais e TEDs','page','o','primary'))+'</section><section class="panel"><h2>Revisão humana</h2><p class="muted">Consulte o estado das informações antes de encaminhar decisões, contatos e publicações.</p><div class="tools">'+
    evidence.map(tag).join('')+'</div><p>'+btn('Abrir fila de revisão','page','review')+'</p></section></div>'+
    '';
}
function opportunities(){
  const accessible=filtered();
  return heading('Oportunidades','Consulte chamadas com prazo publicado e acompanhe suas oportunidades em revisão.',btn('+ Nova oportunidade','edit-o','','primary'))+radar()+
  '<section class="panel"><h2>Oportunidades cadastradas</h2><form id="filters">'+textField('q',filters.q,{label:'Buscar oportunidades'})+'<details '+(Object.keys(filters).some(k=>k!=='q'&&filters[k])?'open':'')+'><summary>Filtros do cadastro</summary><div class="fields filters">'+filterKeys.map(k=>textField(k,filters[k],{options:[...new Set(data.o.map(x=>k==='action'?(find('a',x.actionId)?.action||x.action):x[k]).filter(Boolean))].sort().map(v=>[v,k==='deadline'?date(v):v]),empty:'Todos'})).join('')+'</div></details><div class="tools"><button class="primary">Aplicar filtros</button>'+btn('Limpar filtros','clear')+'</div></form></section><section class="panel"><h2>'+accessible.length+' oportunidades cadastradas</h2>'+(accessible.length?opportunityTable(accessible):empty('Nenhuma ficha neste recorte','Adicione um edital do radar, cadastre uma oportunidade ou ajuste os filtros do cadastro.'))+'</section>';
}
function list(group){
  const isSource=group==='f';
  const rows=data[group];
  return heading(sections[group][1],isSource?'Cadastre referências reutilizáveis e vincule-as às oportunidades e às dotações.':'Registre estratégias, interlocutores, reuniões e ações que precisam de deliberação.',btn(isSource?'+ Nova referência':'+ Novo registro','edit-'+group,'','primary'))+
  '<section class="panel">'+(rows.length?rows.map(x=>'<article class="item"><div class="tools"><h2>'+esc(x.title)+'</h2>'+tag(x.evidence)+(isSource?'':reviewTag(x))+'</div><p class="muted">'+(isSource?esc(x.kind)+(x.url?' · '+sourceLink(x.id):''):esc([x.kind,name(x.opportunity),x.when?date(x.when):''].filter(Boolean).join(' · ')))+'</p><p>'+esc(isSource?x.reference:[x.strategy,x.next].filter(Boolean).join('\n'))+'</p>'+btn('Abrir registro','edit-'+group,x.id)+'</article>').join(''):empty(isSource?'Nenhuma referência cadastrada':'Nenhum registro de incidência',isSource?'Adicione uma fonte oficial, nota técnica, link ou referência.':'Cadastre a primeira estratégia ou reunião.'))+'</section>';
}
function review(){
  const rows=[...data.p.map(x=>['p',x]),...data.a.map(x=>['a',x]),...data.o.map(x=>['o',x]),...data.i.map(x=>['i',x])];
  return heading('Revisão humana','Registre a conferência, a identidade do revisor e a justificativa para cada encaminhamento.')+'<section class="panel">'+(rows.length?rows.map(([g,x])=>'<article class="item"><div class="tools"><h2>'+esc(x.title)+'</h2>'+tag(x.evidence)+reviewTag(x)+'</div><p>'+esc(x.review?[x.review.scope,x.review.reviewer,x.review.note].join(' · '):'Registro aguardando revisão.')+'</p><div class="tools">'+btn('Consultar registro','edit-'+g,x.id)+btn('Registrar revisão','review-'+g,x.id,'primary')+'</div></article>').join(''):empty('Fila de revisão vazia','Os projetos, ações, oportunidades e propostas de incidência aparecem aqui.'))+'</section>';
}

function actions(){
  const keys=['min','org','program','territory','theme','evidence'];
  const rows=data.a.filter(a=>Object.entries(actionFilters).every(([key,value])=>!value||
    (key==='q'?norm([a.action,a.title,a.org,a.unit,a.program].join(' ')).includes(norm(value)):a[key]===value)));
  const x=rows.find(a=>a.id===activeAction)??rows[0];
  const filtersForm='<form id="action-filters">'+textField('q',actionFilters.q,{label:'Buscar por código, nome, órgão ou programa'})+
    '<details '+(keys.some(k=>actionFilters[k])?'open':'')+'><summary>Filtros de ações</summary><div class="fields filters">'+
    keys.map(k=>textField(k,actionFilters[k],{options:[...new Set(data.a.map(a=>a[k]).filter(Boolean))].sort(),empty:'Todos'})).join('')+
    '</div></details><div class="tools"><button class="primary">Buscar</button>'+btn('Limpar','clear-actions')+'</div></form>';
  return heading('Ações Orçamentárias','Localize ações, acompanhe dotações e reúna as oportunidades vinculadas.','<div class="tools">'+btn('Consultar PLDO e PLOA','page','official')+btn('+ Nova ação','edit-a','','primary')+'</div>')+
    '<div class="metrics action-metrics">'+[
      ['Ações cadastradas',data.a.length],['Com dotações',data.a.filter(a=>a.budget.length).length],
      ['A revisar',data.a.filter(a=>!latest(a)).length]
    ].map(([label,value])=>'<div class="card"><span>'+label+'</span><strong>'+value+'</strong></div>').join('')+'</div>'+
    '<div class="action-grid"><section class="panel"><h2>Catálogo de ações</h2>'+filtersForm+
    '<p class="muted">'+rows.length+' ações encontradas</p>'+
    (rows.length?'<div class="action-list">'+rows.map(a=>'<button type="button" class="action-row" data-act="select-action" data-id="'+esc(a.id)+'" aria-pressed="'+(x.id===a.id)+'"><span class="code">'+esc(a.action)+'</span><span><strong>'+esc(a.title)+'</strong><small>'+esc([a.org,a.unit].filter(Boolean).join(' · '))+'</small></span></button>').join('')+'</div>':
      empty('Nenhuma ação encontrada',data.a.length?'Ajuste os filtros para consultar o catálogo.':'Cadastre o código e o órgão da primeira ação.'))+'</section>'+
    '<section class="panel">'+(x?actionDetail(x):empty('Ficha da ação','Selecione uma ação para consultar dotações, fontes e oportunidades.'))+'</section></div>';
}
function actionDetail(x){
  const linked=data.o.filter(o=>o.actionId===x.id);
  const rows=[...x.budget].sort((a,b)=>b.year.localeCompare(a.year));
  const classification=mappedFunctional(x);
  const details={...x,functionCode:codeLabel(classification.functionCode,functionNames),subfunctionCode:codeLabel(classification.subfunctionCode,subfunctionNames)};
  const fields=['min','org','unit','program','functionCode','subfunctionCode','territory','theme','purpose','criteria','interpretation'].filter(k=>details[k]);
  return '<div class="action-detail"><span class="code">'+esc(x.action)+'</span><h2>'+esc(x.title)+'</h2><div class="tools">'+tag(x.evidence)+reviewTag(x)+'</div>'+
    '<div class="tools">'+btn('Editar ação','edit-a',x.id)+btn('Revisar','review-a',x.id)+'</div>'+
    '<dl class="action-facts">'+fields.map(k=>'<div><dt>'+esc(labels[k])+'</dt><dd>'+esc(details[k])+'</dd></div>').join('')+
    (x.source?'<div><dt>Referência</dt><dd>'+sourceLink(x.source)+'</dd></div>':'')+'</dl></div>'+
    '<section class="item"><div class="heading"><h3>Dotações por exercício</h3><div class="tools">'+btn('+ Dotação','budget','a:'+x.id,'primary')+btn('Comparar exercícios','compare-action',x.id)+'</div></div>'+
    (rows.length?'<div class="table"><table><thead><tr><th>Exercício e recorte</th><th>Dotação</th><th>Informação</th><th>Edição</th></tr></thead><tbody>'+
      rows.map(r=>'<tr><td><strong>'+esc(r.year)+'</strong><br><small>'+esc([r.phase,'GND '+r.gnd,r.rp?'RP '+r.rp:'',r.scope].filter(Boolean).join(' · '))+'</small></td><td>'+finance(r.amount)+'</td><td>'+tag(r.evidence)+'<br>'+sourceLink(r.source)+'</td><td>'+btn('Editar','budget','a:'+x.id+':'+r.id)+'</td></tr>').join('')+
      '</tbody></table></div>':empty('Sem dotações cadastradas','Registre o exercício, a fase, o valor e o recorte da dotação.'))+'</section>'+
    '<section class="item"><div class="heading"><h3>Oportunidades vinculadas</h3>'+btn('+ Oportunidade','new-linked',x.id)+'</div>'+
    (linked.length?opportunityTable(linked):'<p class="muted">Nenhuma oportunidade vinculada a esta ação.</p>')+'</section>'+recordHistory(x);
}

function comparisons(){
  const isAction=selected.opp?.startsWith('a:');
  const x=find(isAction?'a':'o',isAction?selected.opp.slice(2):selected.opp);
  const key=x?(isAction?'a:':'o:')+x.id:'';
  const rows=x?.budget??[];
  const years=[...new Set(rows.map(r=>r.year))].sort();
  const comparable=(a,b)=>['phase','gnd','rp','mod','fund','scope'].every(k=>norm(a[k]).trim()===norm(b[k]).trim());
  const pairs=rows.filter(a=>a.year===selected.from).flatMap(a=>rows.filter(b=>b.year===selected.to&&comparable(a,b)).map(b=>[a,b]));
  const result=pairs.map(([a,b])=>{
    const d=Number(b.amount)-Number(a.amount);
    const impact=b.rate===''?'—':finance(d*Number(b.rate)/100)+' (estimativa)';
    const group={'3':'Custeio · GND 3','4':'Investimento · GND 4'}[b.gnd]??'GND '+b.gnd;
    return '<tr><td>'+esc(group)+'<br><small>'+esc([a.phase,a.scope,a.rp&&'RP '+a.rp,a.mod,a.fund].filter(Boolean).join(' · '))+'</small></td><td>'+finance(a.amount)+'<br>'+tag(a.evidence)+'</td><td>'+finance(b.amount)+'<br>'+tag(b.evidence)+'</td><td class="'+(d<0?'down':'up')+'">'+(d<0?'Redução':d>0?'Expansão':'Estável')+'<br>'+finance(d)+(Number(a.amount)?' · '+percent(d/Number(a.amount)*100):'')+'</td><td>'+impact+'</td></tr>';
  }).join('');
  return heading('Comparar exercícios','Identifique reduções e expansões em dotações com o mesmo recorte.',x?btn('+ Nova dotação','budget',key,'primary'):'')+
  '<section class="panel"><form id="comparison"><div class="fields filters">'+textField('opp',selected.opp,{label:'Ação ou oportunidade',options:[...data.a.map(a=>['a:'+a.id,'Ação · '+a.action+' · '+a.title]),...data.o.map(o=>[o.id,'Oportunidade · '+o.title])]})+textField('from',selected.from,{label:'Exercício base',options:years})+textField('to',selected.to,{label:'Exercício comparado',options:years})+'</div><button class="primary">Comparar</button></form></section><section class="panel"><h2>Variação de dotação e impacto estimado</h2><p class="muted">O pareamento usa fase, GND, RP, modalidade, fonte e recorte. O impacto aplica à variação nominal a parcela informada no exercício comparado.</p>'+
  (result&&selected.from!==selected.to?'<div class="table"><table><thead><tr><th>Recorte</th><th>Base</th><th>Comparado</th><th>Variação</th><th>Impacto</th></tr></thead><tbody>'+result+'</tbody></table></div>':empty('Selecione dois exercícios distintos com dotações comparáveis','Cadastre as dotações com recortes equivalentes para calcular a variação.'))+'</section>'+
  (x?'<section class="panel"><h2>Dotações cadastradas</h2>'+rows.map(r=>'<article class="item"><div class="tools"><strong>'+esc(r.year+' · GND '+r.gnd+' · '+r.phase)+'</strong>'+tag(r.evidence)+btn('Editar','budget',key+':'+r.id)+'</div><p>'+finance(r.amount)+' · '+esc(r.scope)+' · '+sourceLink(r.source)+'</p></article>').join('')+'</section>':'');
}
function draw(){
  $('#main').classList.toggle('atlas-home',page==='home');
  const navLink=key=>{
    const [icon,label]=sections[key];
    return '<a href="'+(pageRoutes[key]||'#')+'" '+((page===key||(key==='epct'&&educationPages.includes(page)))?'aria-current="page" ':'')+'data-act="page" data-id="'+key+'">'+
      '<span class="navicon" aria-hidden="true">'+icon+'</span>'+label+'</a>';
  };
  $('#nav').innerHTML=pageGroups.map(([title,keys])=>'<div class="nav-group">'+
    (title?'<p class="nav-heading">'+title+'</p>':'')+keys.map(navLink).join('')+'</div>').join('');
  $('#crumb').textContent=sections[page][1];
  $('#main').innerHTML=({home,conect,workshop,funding:fundingDirectoryPage,a:actions,official:officialBudget,o:opportunities,compare:comparisons,i:()=>list('i'),f:()=>list('f'),review,epct:educationShell,ifpb:educationShell,universidades:educationShell}[page])();
  syncInstitutionFocus();
  renderFilterChips();
  if(educationPages.includes(page))educationLoad();
  for(const region of $('#main').querySelectorAll('.table')){
    region.tabIndex=0;
    region.setAttribute('role','region');
    region.setAttribute('aria-label','Tabela com rolagem horizontal');
  }
}
let timer;
function notice(m){$('#notice').textContent=m;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',6500);}
async function load(){
  const r=await fetch('/api/atlas',{cache:'no-store'});
  if(!r.ok)throw Error('O Atlas não conseguiu carregar os registros.');
  const state=await r.json();
  revision=state.revision;
  Object.assign(data,state.data);
}
async function persist(next){
  const r=await fetch('/api/atlas',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,data:next})});
  if(r.status===409){await load();draw();throw Error('O Atlas foi atualizado em outra sessão. Copie as alterações, reabra o registro e confira a versão atual antes de salvar.');}
  if(!r.ok)throw Error('Falha ao salvar. Os dados digitados permanecem no formulário.');
  revision=(await r.json()).revision;
  Object.assign(data,next);
}
function snapshot(x){const {history,...record}=x;return record;}
function version(group,record,previous,reason){
  const next=structuredClone(data);
  const saved={...record,id:previous?.id??crypto.randomUUID(),history:previous?[{at:new Date().toISOString(),reason,record:snapshot(previous)},...(previous.history??[])]:[]};
  next[group]=[saved,...next[group].filter(x=>x.id!==saved.id)];
  return next;
}
const formatTime=s=>new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Fortaleza'}).format(new Date(s));
function recordHistory(x){
  return !x?.history?.length?'':'<details><summary>Histórico de versões ('+x.history.length+')</summary>'+x.history.map(v=>'<details class="item"><summary>'+esc(formatTime(v.at)+' · '+v.reason)+'</summary><dl>'+Object.entries(v.record).filter(([k,value])=>k!=='id'&&value!==''&&value!=null).map(([k,value])=>'<dt><strong>'+esc(labels[k]??({source:'Referência',actionId:'Ação do catálogo',review:'Revisão humana',budget:'Dotações',kind:'Tipo',url:'Link',reference:'Referência bibliográfica',when:'Data',opportunity:'Oportunidade vinculada',strategy:'Estratégia',interlocutor:'Interlocutores',meeting:'Reunião',decision:'Encaminhamento',next:'Próximos passos'}[k]??k))+'</strong></dt><dd>'+esc(k==='source'?(find('f',value)?.title??value):k==='opportunity'?name(value):k==='actionId'?(find('a',value)?.title??value):typeof value==='object'?JSON.stringify(value,null,2):value)+'</dd>').join('')+'</dl></details>').join('')+'</details>';
}
let saveForm;
function modal(title,body,save,extras=''){
  const d=$('#dialog');saveForm=save;
  d.innerHTML='<div class="modal"><div class="heading"><h2 id="modal-title">'+title+'</h2>'+btn('Fechar','close')+'</div><form id="editor"><div class="fields">'+body+'</div><p id="form-error" role="alert"></p><div class="tools"><button class="primary">Salvar</button></div></form>'+extras+'</div>';
  d.setAttribute('aria-labelledby','modal-title');
  if(!d.open)d.showModal();
}
function edit(group,id,actionId=''){
  if(group==='c'||group==='p'){conectEditor(group,id,actionId);return;}
  const x=find(group,id);
  const field=(key,opts)=>textField(key,x?.[key]??'',opts);
  const classification=textField('evidence',x?.evidence??'Pendência',{options:evidence,required:true});
  let body=field('title',{required:true});
  if(group==='a'){
    const classification=mappedFunctional(x);
    body+=textField('functionCode',classification.functionCode,{options:Object.entries(functionNames).map(([k,v])=>[k,codeLabel(k,functionNames)])})+
      textField('subfunctionCode',classification.subfunctionCode,{attr:'pattern="[0-9]{3}" inputmode="numeric" placeholder="Ex.: 363"'});
    body+=field('action',{required:true})+field('org',{required:true})+field('min')+field('unit')+field('program')+field('theme')+field('territory')+
      classification+sourceField(x?.source)+['purpose','criteria','interpretation'].map(k=>field(k,{area:true})).join('');
  }else if(group==='o'){
    body+=textField('actionId',x?.actionId??actionId,{label:'Ação do catálogo',options:data.a.map(a=>[a.id,a.action+' · '+a.title])})+field('type',{options:types,required:true})+classification+sourceField(x?.source)+
    ['min','org','unit','program','action','gnd','rp','mod','fund','territory','theme','institution','audience'].map(k=>field(k)).join('')+
    field('deadline',{type:'date'})+textField('stage',x?.stage??'Mapeamento',{options:stages,required:true})+textField('priority',x?.priority??'A definir',{options:priorities,required:true})+
    field('prob',{type:'number',attr:'min="0" max="100" step="0.01"'})+['purpose','requirements','docs','contacts','criteria','interpretation'].map(k=>field(k,{area:true})).join('');
  }else if(group==='i'){
    body+=field('kind',{label:'Tipo de registro',options:['Estratégia','Reunião','Decisão proposta','Contato institucional proposto','Publicação proposta','Próximo passo'],required:true})+
    field('opportunity',{label:'Oportunidade vinculada',options:data.o.map(o=>[o.id,o.title])})+classification+sourceField(x?.source)+field('when',{label:'Data da reunião ou prazo',type:'date'})+
    [['strategy','Estratégia de incidência'],['interlocutor','Interlocutores e instituições'],['meeting','Pauta e registro da reunião'],['decision','Decisão ou encaminhamento para revisão'],['next','Próximos passos'],['criteria','Critérios e premissas'],['interpretation','Interpretação e pontos a confirmar']].map(([k,label])=>field(k,{label,area:true})).join('');
  }else{
    body+=field('kind',{label:'Tipo de referência',options:['Fonte oficial','Nota técnica','Link','Referência bibliográfica'],required:true})+classification+field('url',{label:'Link (HTTP ou HTTPS)',type:'url'})+field('when',{label:'Data de consulta',type:'date'})+field('reference',{label:'Referência, página ou seção',area:true})+field('interpretation',{label:'Observações sobre a fonte',area:true});
  }
  modal((x?'Editar ':'Cadastrar ')+({a:'ação orçamentária',o:'oportunidade',i:'registro de incidência',f:'referência'}[group]),body,async values=>{
    if(!values.title)throw Error('Informe um título.');
    if(group==='a'){
      if(!values.action||!values.org)throw Error('Informe o código da ação e o órgão.');
      values.action=values.action.toUpperCase();
      if(data.a.some(a=>a.id!==id&&['action','org','unit'].every(k=>norm(a[k]).trim()===norm(values[k]).trim())))throw Error('Já existe uma ação com este código, órgão e unidade.');
    }
    if(group==='f'){
      if(values.url&&!validUrl(values.url))throw Error('Informe um endereço HTTP ou HTTPS válido.');
      if(!values.url&&!values.reference)throw Error('Informe o link ou a referência.');
    }else if(values.evidence==='Fato confirmado'&&find('f',values.source)?.evidence!=='Fato confirmado'){
      throw Error('Vincule uma referência cadastrada como fato confirmado.');
    }
    await persist(version(group,{...values,...(['o','a'].includes(group)?{budget:x?.budget??[],...(x?.officialId?{officialId:x.officialId}:{})}:{}),...(group==='f'?{}:{review:null})},x,'Edição do registro'));
    if(group==='a')activeAction=x?.id??data.a[0].id;
  },recordHistory(x)+(x&&group==='o'?'<p>'+btn('Gerenciar dotações','open-budget',id)+'</p>':''));
}
function budget(key){
  const [group,id,rowId]=key.split(':');
  const x=find(group,id),row=x?.budget?.find(r=>r.id===rowId);
  if(!x)return;
  const field=(k,opts)=>textField(k,row?.[k]??'',opts);
  const form='<div class="info full">'+esc(x.title)+'</div>'+field('year',{type:'number',required:true,attr:'min="1900" max="2200" step="1"'})+
    field('phase',{options:['Proposta','Dotação inicial','Dotação atualizada'],required:true})+
    field('gnd',{options:['1','2','3','4','5','6','9'],required:true})+['rp','mod','fund'].map(k=>field(k)).join('')+
    field('scope',{required:true,area:true})+field('amount',{type:'number',attr:'min="0" step="0.01"',required:true})+
    field('rate',{type:'number',attr:'min="0" max="100" step="0.01"'})+field('criteria',{label:'Premissas da estimativa de impacto',area:true})+
    textField('evidence',row?.evidence??'Pendência',{options:evidence,required:true})+sourceField(row?.source);
  modal(row?'Editar dotação':'Cadastrar dotação',form,async values=>{
    if(!values.scope)throw Error('Informe o recorte e a metodologia.');
    if(values.rate!==''&&!values.criteria)throw Error('Informe as premissas da estimativa.');
    if(values.evidence==='Fato confirmado'&&find('f',values.source)?.evidence!=='Fato confirmado')throw Error('Vincule uma referência cadastrada como fato confirmado.');
    const keys=['year','phase','gnd','rp','mod','fund','scope'];
    if(x.budget.some(r=>r.id!==rowId&&keys.every(k=>norm(r[k])===norm(values[k]))))throw Error('Já existe uma dotação com este exercício e recorte. Edite o lançamento existente.');
    const updated=x.budget.filter(r=>r.id!==rowId).concat({...values,id:rowId??crypto.randomUUID()});
    await persist(version(group,{...x,budget:updated,review:null},x,row?'Alteração de dotação':'Inclusão de dotação'));
    if(page==='compare')selected={...selected,opp:group==='a'?'a:'+id:id};
  });
}
function human(group,id){
  const x=find(group,id);
  if(!x)return;
  const body='<div class="info full">'+esc(x.title)+' · '+esc(x.evidence)+'</div>'+textField('scope',reviewScopes[x.kind]??'Conferência do registro',{label:'Objeto da revisão',options:reviewScopes[x.kind]?[reviewScopes[x.kind]]:['Conferência do registro'],required:true})+
    textField('reviewer','',{label:'Nome do revisor',required:true})+textField('state','',{label:'Resultado',options:['Aprovado','Solicitar ajustes'],required:true})+
    textField('note','',{label:'Justificativa e condições do encaminhamento',area:true,required:true});
  modal('Registrar revisão humana',body,async values=>{
    if(!values.reviewer||!values.note)throw Error('Informe o nome e a justificativa da revisão.');
    if(group==='p'&&values.state==='Aprovado'&&(!hasFunding(x)||x.fundingStatus==='A mapear'))throw Error('Identifique a fonte principal antes de aprovar o projeto.');
    await persist(version(group,{...x,review:{...values,at:new Date().toISOString()}},x,'Revisão humana'));
  },recordHistory(x));
}
function openPage(id,{updateHistory=true,render=true}={}){
  if(!Object.hasOwn(pageRoutes,id))return;
  page=id;
  if(updateHistory&&location.hash!==pageRoutes[id])window.history.pushState(null,'',location.pathname+pageRoutes[id]);
  $('.menu-toggle').setAttribute('aria-expanded','false');
  if(!render)return;
  draw();
  $('#main').focus({preventScroll:true});
  window.scrollTo(0,0);
}
window.addEventListener('popstate',()=>{const next=locationPage();if(next!==page||educationPages.includes(next))openPage(next,{updateHistory:false});});
document.addEventListener('keydown',event=>{
  const tab=event.target.closest('.edu-tabs [role=tab]');
  if(tab&&['ArrowRight','ArrowLeft','Home','End'].includes(event.key)){
    event.preventDefault();
    const index=educationTabs.findIndex(([key])=>key===tab.dataset.id);
    const count=educationTabs.length;
    const next=event.key==='Home'?0:event.key==='End'?count-1:(index+(event.key==='ArrowRight'?1:-1)+count)%count;
    educationSelectTab(educationTabs[next][0]);
  }
  const toggle=$('.menu-toggle');
  if(event.key==='Escape'&&!$('#dialog').open&&toggle.getAttribute('aria-expanded')==='true'){
    toggle.setAttribute('aria-expanded','false');
    toggle.focus();
  }
});
document.addEventListener('click',event=>{
  const b=event.target.closest('[data-act]');
  if(!b)return;
  const {act,id}=b.dataset;
  if(act==='skip-content'){event.preventDefault();$('#main').focus();return;}
  if(act==='toggle-menu'){
    b.setAttribute('aria-expanded',String(b.getAttribute('aria-expanded')!=='true'));
    return;
  }
  if(act==='page'){
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    openPage(id);
    return;
  }
  if(act==='global-search'){openGlobalSearch();return;}
  if(act==='global-close'){globalSearchDialog.close();return;}
  if(act==='search-result'){goSearchResult(id);return;}
  if(act==='remove-chip'){removeFilterChip(id);return;}
  if(act.startsWith('edu-')){educationAction(act,id);return;}
  if(act==='integra-open'){integraOpen();return;}
  if(['integra-search','integra-by-asset','integra-by-source'].includes(act)){integraSearch(act,id);return;}
  if(act==='integra-draft'){integraDraft(id);return;}
  if(act==='close')$('#dialog').close();
  if(act==='clear'){filters={};draw();}
  if(act==='clear-actions'){actionFilters={};draw();}
  if(act==='official-function'){
    officialFilters={functionCode:id};
    draw();
    $('#official-action-list').scrollIntoView();
    $('#official-action-list').focus({preventScroll:true});
  }
  if(act==='radar-prazo'){
    radarFilters.prazo=radarFilters.prazo===id?'':id;
    radarFilters.status='';
    if(radarFilters.group==='ted')radarFilters.group='';
    draw();
    document.querySelector('[data-act="radar-prazo"][data-id="'+id+'"]')?.focus();
  }
  if(act==='radar-group'){
    const form=$('#radar-filters');
    const prazo=radarFilters.prazo;
    radarFilters=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
    radarFilters.group=id;
    if(id!=='ted'&&prazo)radarFilters.prazo=prazo;
    if((id==='ted'&&radarFilters.status!=='Firmado')||(id&&id!=='ted'&&radarFilters.status==='Firmado'))radarFilters.status='';
    draw();
    $('#main').querySelector('[data-act="radar-group"][aria-pressed="true"]').focus({preventScroll:true});
  }
  if(act==='radar-clear'){radarFilters={};draw();}
  if(act==='radar-import')radarImport(id);
  if(act==='official-clear'){officialFilters={};draw();}
  if(act==='view-official-action'){activeAction=id;actionFilters={};openPage('a');}
  if(act==='official-import')importOfficial(id);
  if(act==='regional-new')startRegionalProject(id);
  if(act==='conect-from')edit('p','',id);
  if(act==='funding-clear'){fundingFilters={};draw();}
  if(act==='funding-save')saveFundingReference(id);
  if(act==='conect-clear'){conectFilters={};draw();}
  if(act==='new-linked')edit('o','',id);
  if(act==='select-action'){activeAction=id;draw();}
  if(act==='compare-action'){selected={opp:'a:'+id};openPage('compare');}
  if(act.startsWith('edit-'))edit(act.slice(5),id);
  if(act==='budget')budget(id);
  if(act==='open-budget'){$('#dialog').close();selected={opp:id};openPage('compare');}
  if(act.startsWith('review-'))human(act.slice(7),id);
});
document.addEventListener('change',event=>{
  const form=event.target.form;
  if(form?.id==='official-filters'&&event.target.name==='functionCode'){
    officialFilters={...officialFilters,...Object.fromEntries(new FormData(form)),subfunctionCode:''};
    draw();
    $('#official-filters [name="functionCode"]').focus();
  }
  if(event.target.form?.id==='comparison'&&event.target.name==='opp'){selected={opp:event.target.value};draw();}
});
document.addEventListener('submit',async event=>{
  event.preventDefault();
  const form=event.target;
  const values=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
  if(form.id==='edu-filters'){
    history.pushState(null,'',educationUrl(page,values));
    educationLoad();
    return;
  }
  if(form.id==='funding-filters'){fundingFilters=values;draw();return;}
  if(form.id==='radar-filters'){radarFilters={...values,prazo:values.status||values.group==='ted'?'':radarFilters.prazo};draw();return;}
  if(form.id==='conect-filters'){conectFilters=values;draw();return;}
  if(form.id==='filters'){filters=values;draw();return;}
  if(form.id==='official-filters'){officialFilters={...values,uo:officialFilters.uo};draw();return;}
  if(form.id==='action-filters'){actionFilters=values;draw();return;}
  if(form.id==='comparison'){selected=values;draw();return;}
  if(form.id!=='editor')return;
  const submit=form.querySelector('button[type="submit"],button:not([type])');
  submit.disabled=true;
  try{await saveForm(values);$('#dialog').close();draw();notice('Registro salvo.');}
  catch(error){$('#form-error').textContent=error.message;}
  finally{submit.disabled=false;}
});
const budgetDocuments={
  mec:['Volume V','volume5finalploa2027_momento5000_siopproducao202608281858'],
  first:['Volume IV, tomo I','volume4finaltomo1ploa2027_momento5000_siopproducao202608281858'],
  second:['Volume IV, tomo II','volume4finaltomo2ploa2027_momento5000_siopproducao202608281858']
};
const ploaBase='https://www.gov.br/planejamento/pt-br/assuntos/orcamento/orcamentos-anuais/2027/';
const pldoAnnex='https://www.congressonacional.leg.br/documents/150599582/156145089/AnexoVIII.pdf/471f27bf-a992-4f47-8083-a702e1124a56';
const pldoOverview='https://www.congressonacional.leg.br/web/orcamento/acompanhe/diretrizes-orcamentarias/-/ldo/2027/etapas/apresentacao-ldo';
const health='Ministério da Saúde';
const social='Ministério do Desenvolvimento e Assistência Social, Família e Combate à Fome';
const education='Ministério da Educação';
const science='Ministério da Ciência, Tecnologia e Inovação';
const cities='Ministério das Cidades';
const environment='Ministério do Meio Ambiente e Mudança do Clima';
const culture='Ministério da Cultura';
// Lançamentos na ordem GND, RP, modalidade, IU, fonte, valor em reais.
const officialActions=[
  ...[
    ['20RL','Funcionamento das Instituições da Rede Federal de Educação Profissional, Científica e Tecnológica',436,[[3,2,90,8,1000,46160201],[3,2,90,8,1050,3282278],[3,2,91,8,1000,32823]]],
    ['20RG','Reestruturação e Modernização das Instituições da Rede Federal de Educação Profissional, Científica e Tecnológica',436,[[4,2,90,8,1000,6122851]]],
    ['21B3','Fomento às Ações de Ensino, Pesquisa, Extensão, Inovação e Sustentabilidade na Educação Profissional e Tecnológica',437,[[3,2,90,8,1000,2573670],[4,2,90,8,1000,50000]]],
    ['2994','Assistência aos Estudantes da Rede Federal de Educação Profissional, Científica e Tecnológica',437,[[3,2,90,0,1000,2665132],[3,2,90,0,9444,7375425]]],
    ['21IH','Assistência para Atendimento a Pessoas com Deficiência',437,[[3,2,90,0,1000,1180235],[3,2,90,0,9444,3266153]]],
    ['21IV','Apoio à Alimentação do Estudante da Rede Federal de Educação Profissional, Científica e Tecnológica',437,[[3,2,90,0,1000,1274096],[3,2,90,0,9444,3525904]]]
  ].map(([code,title,page,lines])=>[education,'26000','26417 - Instituto Federal da Paraíba','5112',code,title,'0025','Paraíba','mec',page,lines]),
  ...[
    ['20RK','Funcionamento de Instituições Federais de Ensino Superior',[[3,2,90,8,1000,91432487],[3,2,90,8,1050,6333922],[3,2,91,8,1000,68016],[4,2,90,8,1000,1768165],[4,2,90,8,1050,600000],[4,2,90,8,1051,606000]]],
    ['4002','Assistência ao Estudante de Ensino Superior',[[3,2,90,0,1000,13500601],[3,2,90,0,9444,37361249],[4,2,90,0,1000,77711]]],
    ['20GK','Fomento às Ações de Graduação, Pós-Graduação, Ensino, Pesquisa e Extensão',[[3,2,90,8,1000,12699400]]],
    ['21D7','Apoio à Educação a Distância',[[3,2,90,8,1000,172015],[4,2,90,8,1000,38718]]],
    ['21GS','Internacionalização da Educação Superior',[[3,2,90,8,1000,96845],[4,2,90,8,1000,7500]]],
    ['15R3','Apoio à Implementação, Consolidação, Reestruturação, Expansão e Modernização das Instituições Federais de Ensino Superior',[[4,2,90,8,1000,10000]]],
    ['8282','Reestruturação e Modernização das Instituições Federais de Ensino Superior',[[3,2,90,8,1000,3000],[4,2,90,8,1000,3000]]]
  ].map(([code,title,lines])=>[education,'26000','26240 - Universidade Federal da Paraíba (UFPB)','5113',code,title,'0025','Paraíba','mec',74,lines]),
  [health,'36000','36901 - Fundo Nacional de Saúde','5119','219A','Piso de Atenção Primária à Saúde','0025','Paraíba','first',234,[[3,1,41,6,1001,934423066]]],
  [health,'36000','36901 - Fundo Nacional de Saúde','5123','20YJ','Fortalecimento do Sistema Nacional de Vigilância em Saúde e Ambiente','0001','Nacional','first',243,[[3,2,80,6,1001,108900000],[3,2,90,6,1001,175800000],[4,2,41,6,1001,32000000],[4,2,90,6,1001,2000000]]],
  [science,'24000','24101 - Administração Direta','1158','20VA','Apoio a Estudos e Projetos de Pesquisas e Desenvolvimento Relacionados à Mudança do Clima','0001','Nacional','first',46,[[3,2,90,0,1000,544961],[3,2,90,0,9444,1508119],[4,2,90,0,1000,180000]]],
  [social,'55000','55101 - Administração Direta','5128','8442','Transferência Direta e Condicionada de Renda às Famílias Beneficiárias do Programa Bolsa Família','0001','Nacional','second',255,[[3,1,90,0,1001,145477261292],[3,1,90,9,9444,10365530425]]],
  [social,'55000','55101 - Administração Direta','5128','00US','Apoio aos Entes Federados por meio do Índice de Gestão Descentralizada do Bolsa Família e do Cadastro Único','0001','Nacional','second',255,[[3,1,31,0,1001,16831000],[3,1,41,0,1001,1202615310]]],
  [cities,'56000','56101 - Administração Direta','5602','00T2','Apoio à urbanização de favelas','0001','Nacional','second',270,[[4,3,30,0,1000,20000000],[4,3,40,0,1000,280000000]]],
  [cities,'56000','56101 - Administração Direta','5602','00SW','Apoio à regularização fundiária urbana','0001','Nacional','second',270,[[3,3,90,0,1000,1592620],[3,3,90,0,9444,4407380],[4,3,30,0,1000,10000000],[4,3,40,0,1000,184000000]]],
  [environment,'44000','44101 - Administração Direta','1190','21A9','Implementação de Programas, Planos e Ações para Melhoria da Qualidade Ambiental e Conservação de Água e Solo','0001','Nacional','second',74,[[3,2,80,0,1000,278709],[3,2,80,0,9444,771291],[3,2,90,0,1000,1990775],[3,2,90,0,9444,5509225],[4,2,90,0,1000,2500000]]],
  [culture,'42000','42204 - Instituto do Patrimônio Histórico e Artístico Nacional','5125','20ZH','Preservação do Patrimônio Cultural Brasileiro','0001','Nacional','second',56,[[3,2,90,0,1000,17084841],[3,2,90,0,9444,47280185],[4,2,90,0,1000,6000000]]]
].map(([min,org,unit,program,code,title,subtitle,territory,doc,page,lines])=>{
  const [volume,filename]=budgetDocuments[doc];
  const [functionCode,subfunctionCode]=officialFunctionalCodes[code];
  return {functionCode,subfunctionCode,min,org,unit,program,code,title,subtitle,territory,volume,page,lines,
    id:'2027-'+unit.slice(0,5)+'-'+code+'-'+subtitle,
    url:ploaBase+filename+'.pdf/@@display-file/file#page='+page,
    total:lines.reduce((sum,line)=>sum+line[5],0)};
});
const pldoByProgram={
  '5119':['0069','80% de cobertura populacional estimada da Atenção Primária à Saúde.',3],
  '5123':['0485','50% dos municípios com cobertura adequada de vacinas selecionadas para crianças de até um ano.',3],
  '5128':['0244','100% de atendimento às famílias com perfil Bolsa Família.',1]
};
let officialFilters={};
function officialBudget(){
  const ministries=[...new Set(officialActions.map(x=>x.min))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const functions=[...new Set(officialActions.map(x=>x.functionCode))].sort();
  const inFunction=x=>!officialFilters.functionCode||x.functionCode===officialFilters.functionCode;
  const subfunctions=[...new Set(officialActions.filter(inFunction).map(x=>x.subfunctionCode))].sort();
  const chosen=officialActions.filter(x=>inFunction(x)&&(!officialFilters.uo||x.unit.startsWith(officialFilters.uo+' '))&&(!officialFilters.min||x.min===officialFilters.min)&&
    (!officialFilters.subfunctionCode||x.subfunctionCode===officialFilters.subfunctionCode)&&
    (!officialFilters.q||norm([x.code,x.title,x.unit,x.territory,x.program,codeLabel(x.functionCode,functionNames),codeLabel(x.subfunctionCode,subfunctionNames)].join(' ')).includes(norm(officialFilters.q))));
  const classifiedTotal=chosen.reduce((sum,x)=>sum+x.total,0);
  return heading('PLDO e PLOA 2027','Rastreie prioridades, funções e dotações da proposta orçamentária federal.',btn('Abrir catálogo','page','a'))+
    '<section class="panel"><h2>Prioridades e metas do PLDO</h2><p>O Anexo I indica os quadros que a proposta orçamentária deve trazer, inclusive por função, subfunção e programa. O Anexo VIII identifica objetivos e metas físicas. A coluna do PLDO usa o código do programa como vínculo documental. A meta pertence ao programa e tem o alcance indicado no anexo.</p>'+
    '<p>No Anexo IV, a meta de resultado primário do Governo Central é de <strong>R$ 73,2 bilhões (0,50% do PIB)</strong>.</p>'+
    '<p><a href="'+pldoOverview+'" target="_blank" rel="noopener">Projeto e anexos</a> · <a href="'+pldoAnnexOne+'#page=1" target="_blank" rel="noopener">Anexo I · item VI</a> · <a href="'+pldoAnnex+'" target="_blank" rel="noopener">Anexo VIII · Prioridades e metas</a></p></section>'+
    summaryByFunction()+
    '<section class="panel" id="official-action-list" tabindex="-1"><h2>Ações do PLOA por função e subfunção</h2><p class="muted">Seleção de ações com destaque para o IFPB e a UFPB. As dotações se referem à unidade e ao subtítulo exibidos.</p><form id="official-filters"><div class="fields filters">'+
    textField('min',officialFilters.min,{options:ministries,empty:'Todos'})+
    textField('functionCode',officialFilters.functionCode,{options:functions.map(k=>[k,codeLabel(k,functionNames)]),empty:'Todas'})+
    textField('subfunctionCode',officialFilters.subfunctionCode,{options:subfunctions.map(k=>[k,codeLabel(k,subfunctionNames)]),empty:'Todas'})+
    textField('q',officialFilters.q,{label:'Buscar ação, programa, unidade ou território'})+
    '</div><div class="tools"><button class="primary">Filtrar ações</button>'+btn('Limpar filtros','official-clear')+'</div></form><p class="muted">'+chosen.length+' ações no recorte'+(chosen.length?' · '+finance(classifiedTotal)+' em dotações selecionadas':'')+'</p>'+
    (chosen.length?'<div class="table"><table><thead><tr><th>Ministério e ação</th><th>Função e subfunção</th><th>Unidade e recorte</th><th>PLOA 2027</th><th>Meta do PLDO por programa</th><th>Catálogo</th></tr></thead><tbody>'+
      chosen.map(x=>{
        const meta=pldoByProgram[x.program];
        const saved=data.a.find(a=>a.officialId===x.id);
        return '<tr><td><small>'+esc(x.min)+'</small><br><span class="code">'+x.code+'</span> '+esc(x.title)+'<br><small>Programa '+x.program+'</small></td><td>'+esc(codeLabel(x.functionCode,functionNames))+'<br><small>'+esc(codeLabel(x.subfunctionCode,subfunctionNames))+'</small></td><td>'+esc(x.unit)+'<br><small>'+esc(x.territory)+' · '+x.subtitle+'</small></td><td><strong>'+finance(x.total)+'</strong><br><a href="'+esc(x.url)+'" target="_blank" rel="noopener">'+esc(x.volume)+' · PDF p. '+x.page+'</a>'+
          (x.code==='8442'?'<br><small>Inclui '+finance(10365530425)+' com IU 9 (condicionado).</small>':'')+'</td><td>'+
          (meta?'<a href="'+pldoAnnex+'#page='+meta[2]+'" target="_blank" rel="noopener">OE '+meta[0]+' · '+esc(meta[1])+'</a>':'Vínculo a verificar no Anexo VIII')+'</td><td>'+
          (saved?btn('Ver ficha','view-official-action',saved.id):btn('Adicionar para revisão','official-import',x.id))+'</td></tr>';
      }).join('')+'</tbody></table></div>':empty('Nenhuma ação encontrada','Ajuste os filtros para consultar outro recorte.'))+'</section>';
}
function officialImportData(x){
  const next=structuredClone(data);
  const sourceId='ploa-'+x.id;
  const source={id:sourceId,title:'PLOA 2027 · '+x.code+' · '+x.volume+' · PDF p. '+x.page,kind:'Fonte oficial',evidence:'Fato confirmado',url:x.url,reference:'Quadro dos Créditos Orçamentários · UO '+x.unit+' · subtítulo '+x.subtitle,history:[]};
  if(!next.f.some(f=>f.id===sourceId))next.f.unshift(source);
  const existing=next.a.find(a=>a.action===x.code&&a.unit?.slice(0,5)===x.unit.slice(0,5));
  const budget=x.lines.map(([gnd,rp,mod,iu,fund,amount],index)=>({
    id:x.id+'-'+index,year:'2027',phase:'Proposta',gnd:String(gnd),rp:String(rp),mod:String(mod),fund:String(fund),
    scope:'Subtítulo '+x.subtitle+' · '+x.territory+' · IU '+iu,amount:String(amount),rate:'',criteria:'',evidence:'Fato confirmado',source:sourceId
  }));
  if(existing)throw Error('Já existe uma ficha para o código e a unidade. Consulte o catálogo para incorporar o lançamento à ficha existente.');
  next.a.unshift({id:x.id,officialId:x.id,min:x.min,org:x.org+' - '+x.min,unit:x.unit,program:x.program,functionCode:x.functionCode,subfunctionCode:x.subfunctionCode,
    action:x.code,title:x.title,territory:x.territory,budget,evidence:'Fato confirmado',source:sourceId,
    interpretation:'Dotação proposta pelo Executivo no PLOA 2027. Recorte por unidade orçamentária e subtítulo.',review:null,history:[]});
  return next;
}
function importOfficial(id){
  const x=officialActions.find(a=>a.id===id);
  if(!x)return;
  modal('Adicionar ação para revisão','<div class="info full">'+esc(x.code+' · '+x.title)+'<br>'+esc(x.unit)+' · '+finance(x.total)+' na proposta de 2027.</div>',async()=>{
    await persist(officialImportData(x));
    activeAction=x.id;
    actionFilters={};
    openPage('a',{render:false});
  });
}

load().then(draw).catch(error=>{$('#main').innerHTML='<section class="panel"><h1>Atlas de Oportunidades Orçamentárias</h1><p role="alert">'+esc(error.message)+'</p><a href="/">Tentar novamente</a></section>';});
