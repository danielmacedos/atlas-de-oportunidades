const educationPages=['epct','ifpb','universidades'];
const educationLabels={validado:'Fato confirmado',preliminar:'Preliminar',divergente:'Divergente',indisponivel:'Indisponível'};
const educationOrder=['ploa_executivo','ajustes_preliminares','acrescimos_parlamentares','cancelamentos_setoriais','relatorio_setorial'];
const educationTabs=[['chart','Gráfico'],['table','Tabela'],['sources','Fontes e Metodologia'],['export','Exportar CSV/JSON']];
const educationMetrics=[['dotacao_propria','Dotação própria'],['orcamento_por_estudante','Orçamento por estudante'],['orcamento_por_matricula_equivalente','Orçamento por matrícula equivalente']];
const educationTracking='https://www.congressonacional.leg.br/web/orcamento/acompanhe/orcamento-anual/-/loa/2027';
let educationProvenance=[];

function educationUrl(key, changes={}){
  const query=new URLSearchParams(key===page?location.search:'');
  for(const [name,value] of Object.entries(changes)){
    if(value)query.set(name,value);else query.delete(name);
  }
  return '/'+(query.size?'?'+query:'')+pageRoutes[key];
}

async function educationGet(path, filters={}){
  const query=new URLSearchParams(Object.entries(filters).filter(([,v])=>v!==''&&v!=null));
  const response=await fetch('/api/v1/educacao/'+path+'?'+query);
  if(!response.ok)throw Error('A base educacional está indisponível no momento.');
  return (await response.json()).dados;
}

function educationShell(){
  const title=sections[page][1];
  return heading(title,{epct:'Compare a dotação própria e os indicadores da Rede Federal.',
    ifpb:'Instituto Federal da Paraíba · UO 26417',universidades:'Universidade Federal da Paraíba · UO 26240'}[page])+
    '<nav class="tools edu-nav" aria-label="Visões de Educação">'+educationPages.map((key,index)=>
      '<a href="'+esc(educationUrl(key))+'" '+(page===key?'aria-current="page"':'')+'>'+
      ['Ranking EPCT','IFPB · UO 26417','UFPB · UO 26240'][index]+'</a>').join('')+'</nav>'+
    '<div id="education-data" aria-live="polite"><p>Carregando registros oficiais…</p></div>';
}

const eduMoney=value=>value==null?'Indisponível':money(Number(value));
const eduStatus=state=>'<span class="tag edu-status edu-'+esc(state)+'">'+esc(educationLabels[state]??'Indisponível')+'</span>';
const eduLink=(url,label)=>validUrl(url)?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>':'';
function eduEvidence(row, label='Proveniência'){
  const index=educationProvenance.push(row)-1;
  return eduLink(row.url_origem,'Fonte oficial ↗')+' '+btn(label,'edu-evidence',index);
}

function eduTable(headers, rows, sort){
  return '<div class="table edu-table" tabindex="0" role="region" aria-label="Tabela com rolagem horizontal"><table><thead><tr>'+
    headers.map((h,i)=>'<th scope="col"'+(sort&&i===2?' aria-sort="'+sort+'"':'')+'>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>
      '<tr>'+r.map((c,i)=>i===0?'<th scope="row">'+c+'</th>':'<td>'+c+'</td>').join('')+'</tr>').join('')+
    '</tbody></table></div>';
}

const eduValue=(value, fallback='Indisponível')=>'<span class="edu-value">'+(value==null?fallback:eduMoney(value))+'</span>';
function eduBudget(rows){
  return eduTable(['Registro','Valor','Validação','Origem'],rows.map(r=>[
    esc(r.acao&&!r.titulo.startsWith(r.acao)?r.acao+' · '+r.titulo:r.titulo),
    eduValue(r.valor),eduStatus(r.estado_validacao)+(r.nota?'<p class="muted">'+(r.estagio==='ajustes_preliminares'?eduStatus('preliminar')+' ':'')+esc(r.nota)+'</p>':''),eduEvidence(r)
  ]));
}

function eduAmendments(rows){
  return eduTable(['Emenda','Classificação','Valor','Validação','Origem'],rows.map(r=>[
    '<span id="emenda-'+esc(r.numero_emenda)+'" tabindex="-1">'+esc(r.numero_emenda)+'</span>'+(r.autor?'<br>'+esc(r.autor):''),esc(r.classificacao)+'<br>'+
      esc(`${r.esfera} · GND ${r.gnd} · RP ${r.rp} · MA ${r.ma} · IDU ${r.idu} · FTE ${r.fonte}`),
    eduValue(r.valor),eduStatus(r.estado_validacao)+' '+esc(r.parecer),eduEvidence(r)+
      (r.url_adicional?' · '+eduLink(r.url_adicional,'Informativo do Senado'):'')
  ]));
}

function eduVisualization(title, contents, rows, download){
  return '<section class="panel edu-visual"><h2>'+esc(title)+'</h2>'+
    '<div class="tools edu-tabs" role="tablist" aria-label="'+esc(title)+'">'+educationTabs.map(([key,label],i)=>
      '<button type="button" role="tab" id="edu-tab-'+key+'" aria-selected="'+(i===0)+'" aria-controls="edu-panel-'+key+
      '" tabindex="'+(i===0?0:-1)+'" data-act="edu-tab" data-id="'+key+'">'+label+'</button>').join('')+'</div>'+
    [contents.chart,contents.table,contents.sources,
      '<div class="tools">'+eduDownload(rows,'csv',download)+eduDownload(rows,'json',download)+'</div>'].map((html,i)=>
      '<div role="tabpanel" tabindex="0" id="edu-panel-'+educationTabs[i][0]+'" aria-labelledby="edu-tab-'+educationTabs[i][0]+'" '+
      (i===0?'':'hidden')+'>'+html+'</div>').join('')+'</section>';
}

function eduDownload(rows, format, name){
  const keys=[...new Set(rows.flatMap(Object.keys))];
  const cell=value=>'"'+String(value??'').replaceAll('"','""')+'"';
  const body=format==='json'?JSON.stringify(rows,null,2):
    '\ufeff'+[keys.map(cell).join(','),...rows.map(row=>keys.map(key=>cell(row[key])).join(','))].join('\r\n');
  return '<a class="edu-download" download="'+esc(name+'.'+format)+'" href="data:'+
    (format==='json'?'application/json':'text/csv')+';charset=utf-8,'+encodeURIComponent(body)+'">Baixar '+format.toUpperCase()+'</a>';
}

function eduWaterfall(rows){
  const visible=rows.filter(r=>r.estagio!=='cancelamentos_setoriais');
  if(visible.length!==4||visible.some(r=>r.valor==null))return '<p>Conciliação indisponível neste exercício.</p>';
  const labels=['PLOA 2027','Ajustes','Emendas','Relatório setorial'];
  const [base,adjust,amend,total]=visible.map(r=>Number(r.valor));
  const floor=Math.floor((base+Math.min(0,adjust))/5000000)*5000000;
  const ceiling=Math.ceil(Math.max(base,total)/5000000)*5000000;
  const y=value=>185-(value-floor)/(ceiling-floor)*135;
  const bars=[[floor,base],[base,base+adjust],[base+adjust,base+adjust+amend],[floor,total]];
  const compact=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2});
  const marker=(value, scale, suffix)=>compact.format(value/scale)+' '+suffix;
  return '<div class="edu-chart-scroll"><svg viewBox="0 0 720 250" role="img" aria-label="Gráfico em cascata do PLOA 2027 ao relatório setorial do IFPB">'+
    '<line x1="54" x2="705" y1="185" y2="185" class="edu-axis"/><text x="10" y="202" class="edu-axis-label">'+esc(marker(floor,1000000,'mi'))+'</text>'+
    bars.map(([start,end],i)=>{
      const x=76+i*156, top=Math.min(y(start),y(end));
      const value=Number(visible[i].valor);
      return '<g><rect x="'+x+'" y="'+top+'" width="98" height="'+Math.abs(y(start)-y(end))+'" class="edu-bar-'+i+'"/>'+
        (i<3?'<line class="edu-axis" x1="'+(x+98)+'" x2="'+(x+156)+'" y1="'+y(end)+'" y2="'+y(end)+'"/>':'')+
        '<text x="'+(x+49)+'" y="'+(top-10)+'" text-anchor="middle" class="edu-chart-amount">'+
        esc((i===2?'+':'')+'R$ '+marker(value,i===1?1000:1000000,i===1?'mil':'mi'))+'</text>'+
        '<text x="'+(x+49)+'" y="222" text-anchor="middle">'+labels[i]+'</text></g>';
    }).join('')+'</svg></div><p class="muted">Eixo começa em '+esc(marker(floor,1000000,'mi'))+
    '. Valores integrais na tabela. '+eduStatus('validado')+'</p><div class="tools">'+
    visible.map((row,i)=>eduEvidence(row,labels[i])).join(' ')+'</div>';
}

function eduIfpb(rows, amendments, ted, year, indicator){
  const totals=rows.filter(r=>r.recorte==='total_uo').sort((a,b)=>educationOrder.indexOf(a.estagio)-educationOrder.indexOf(b.estagio));
  const actions=rows.filter(r=>r.recorte!=='total_uo');
  const form='<form class="panel tools" id="edu-filters">'+textField('exercicio',year,{label:'Exercício',options:[2027,2026],required:true})+
    '<button class="primary">Aplicar exercício</button>'+btn('Abrir IFPB no Conect','edu-conect')+'</form>';
  const chart=totals.length?eduVisualization('Conciliação do PLOA 2027',{
    chart:eduWaterfall(totals),table:eduBudget(totals),
    sources:'<p>Proposta mais ajustes, acréscimos e cancelamentos setoriais. A série termina no relatório setorial e conserva cada estágio em sua própria linha.</p>'+
      '<p>Na posição de 5 de dezembro de 2026, Relatório-Geral, Plenário e Sanção ainda aguardavam início. '+
      eduLink(educationTracking,'Consultar tramitação atual')+'</p><p>'+eduLink(totals[0].url_origem,'Relatório Setorial da Área III')+'</p>'
  },totals,'ifpb-conciliacao-2027'):'';
  const references='<section class="panel"><h2>'+(year===2026?'Referências da LOA 2026':'Programa 5112 · ações e subtotal')+'</h2>'+
    (actions.length?eduBudget(actions):'<p>Sem registros neste exercício.</p>')+
    (year===2027?'<p>'+'<a href="'+esc(educationUrl('ifpb',{exercicio:'2026'}))+'">Consultar LOA 2026</a>'+'</p>':'')+'</section>';
  const decentral='<section class="panel"><h2>Recursos Descentralizados (TED)</h2>'+
    '<p>O valor pactuado do TED é exibido separadamente e fica fora da dotação própria e do cálculo por estudante.</p>'+
    (ted.length?eduTable(['Instrumento','Objeto','Pactuado','Executado','Origem'],ted.map(r=>[
      'TED '+esc(r.numero_ted)+' · '+esc(r.orgao_descentralizador)+' → IFPB<br>'+esc(date(r.assinado_em)),
      esc(r.objeto),eduValue(r.valor_pactuado),eduValue(r.valor_executado),eduStatus(r.estado_validacao)+' '+eduEvidence(r)
    ])):'<p>Sem TED documentado no recorte.</p>')+'</section>';
  const indicators=year===2027&&indicator?'<section class="panel"><h2>Indicadores do IFPB</h2>'+
    '<div class="metrics"><div class="card"><span>Proposta própria de 2027</span>'+eduValue(indicator.dotacao_propria)+
    eduStatus(indicator.estado_validacao)+' '+eduEvidence(indicator)+'</div><div class="card"><span>Orçamento por estudante</span>'+
    eduValue(indicator.orcamento_por_estudante,indicator.matriculas_totais==null?'Indisponível (aguardando PNP)':'Indisponível')+
    (indicator.url_pnp?eduLink(indicator.url_pnp,'Matrículas PNP'):'')+'</div></div></section>':'';
  return form+indicators+chart+references+(amendments.length?'<section class="panel"><h2>Emendas parlamentares</h2>'+eduAmendments(amendments)+'</section>':'')+decentral;
}

function eduRanking(rows, filters, ufs){
  const metric=filters.metrica;
  const title=educationMetrics.find(([id])=>id===metric)[1];
  const waiting='Indisponível (aguardando PNP)';
  const varValue=r=>eduValue(r[metric],metric!=='dotacao_propria'&&
    (metric==='orcamento_por_estudante'?r.matriculas_totais==null:r.matriculas_equivalentes==null)?waiting:'Indisponível');
  const ranked=rows.filter(r=>r[metric]!=null);
  const max=ranked.reduce((n,row)=>Math.max(n,Number(row[metric])),1);
  const chart=ranked.length?'<ol class="edu-bars">'+ranked.map(r=>'<li><span>'+esc(r.sigla)+'</span><meter aria-label="'+
    esc(r.sigla+' · '+title)+'" min="0" max="'+max+'" value="'+Number(r[metric])+'"></meter>'+varValue(r)+' '+
    eduStatus(r.estado_validacao)+' '+eduEvidence(r)+(r.url_pnp&&metric!=='dotacao_propria'?' · '+eduLink(r.url_pnp,'Matrículas PNP'):'')+'</li>').join('')+'</ol>':
    '<p>'+esc(rows.length&&metric!=='dotacao_propria'&&rows.every(r=>
      (metric==='orcamento_por_estudante'?r.matriculas_totais:r.matriculas_equivalentes)==null)?waiting:'Indisponível no recorte')+
      '. Consulte a tabela para ver a cobertura institucional.</p>';
  const sortLabel=btn(esc(title)+(filters.ordem==='asc'?' ↑':' ↓'),'edu-sort',filters.ordem==='asc'?'desc':'asc');
  const table=eduTable(['Instituição','UF',sortLabel,'Mat. PNP','Estado','Origem'],rows.map(r=>[
    esc(r.sigla+' · UO '+r.uo_codigo),esc(r.uf),varValue(r),esc(r.matriculas_totais??'Indisponível'),
    eduStatus(r.estado_metrica),eduEvidence(r)+(r.url_pnp?' · '+eduLink(r.url_pnp,'Matrículas PNP'):'')
  ]),filters.ordem==='asc'?'ascending':'descending');
  const form='<form class="panel" id="edu-filters"><div class="fields filters">'+
    textField('regiao',filters.regiao,{label:'Região',options:['Norte','Nordeste','Centro-Oeste','Sudeste','Sul'],empty:'Todas'})+
    textField('uf',filters.uf,{label:'UF',options:ufs,empty:'Todas'})+
    textField('metrica',metric,{label:'Indicador',options:educationMetrics,required:true})+
    textField('estagio',filters.estagio,{label:'Estágio',options:[['ploa_executivo','PLOA Executivo'],['relatorio_setorial','Relatório setorial']],required:true})+
    textField('ordem',filters.ordem,{label:'Ordenar indicador',options:[['desc','Maior valor'],['asc','Menor valor']],required:true})+
    '</div><button class="primary">Aplicar filtros</button> <a href="'+pageRoutes.epct+'">Limpar filtros</a>'+
    '<p class="muted">'+rows.length+' instituições no recorte · '+ranked.length+' com indicador disponível</p></form>';
  return form+eduVisualization('Comparação da Rede Federal EPCT',{chart,table,
    sources:'<p>Orçamento de 2027 e denominadores oficiais PNP de 2025. A divisão exige total oficial da instituição, um denominador positivo e dotação validada no mesmo estágio para todas as instituições. A coluna de valores ausentes mantém as instituições no recorte.</p>'+
      '<p>Inclui IFs, CEFETs e Colégio Pedro II. Recursos recebidos via TED e universidades federais ficam fora do ranking.</p>'+
      '<p>'+eduLink(rows.find(r=>r.url_origem)?.url_origem,'Relatório Setorial da Área III')+'</p>'
  },rows,'ranking-epct');
}

async function educationLoad(){
  const target=$('#education-data');
  if(!target)return;
  const current=page;
  const params=new URLSearchParams(location.search);
  try{
    let render;
    if(current==='ifpb'){
      const year=params.get('exercicio')==='2026'?2026:2027;
      const [budget, amendments, ted, indicators]=await Promise.all(['orcamento','emendas','ted','indicadores'].map(key=>
        educationGet('epct/'+key,{uo:'26417',exercicio:key==='ted'?2026:year,limite:100})));
      render=()=>eduIfpb(budget,amendments,ted,year,indicators[0]);
    }else if(current==='universidades'){
      const [row]=await educationGet('universidades',{uo:'26240'});
      render=()=>'<section class="panel"><h2>Programa 5113 · Ensino Superior</h2>'+
        '<p>O orçamento de uma universidade federal corresponde a um modelo institucional distinto. Esta ficha é uma referência separada do ranking da Rede EPCT, cujo programa finalístico de referência é o 5112.</p>'+
        (row?eduBudget(row.acoes)+'<h2>Emenda de bancada</h2>'+eduAmendments(row.emendas):'<p>Registros indisponíveis.</p>')+'</section>';
    }else{
      const filters={regiao:params.get('regiao')||'',uf:params.get('uf')||'',
        metrica:educationMetrics.some(([id])=>id===params.get('metrica'))?params.get('metrica'):'dotacao_propria',
        ordem:params.get('ordem')==='asc'?'asc':'desc',
        estagio:params.get('estagio')==='relatorio_setorial'?'relatorio_setorial':'ploa_executivo'};
      const [rows,institutions]=await Promise.all([educationGet('epct/ranking',{...filters,limite:100}),
        educationGet('epct/instituicoes',{limite:100})]);
      render=()=>eduRanking(rows,filters,[...new Set(institutions.map(r=>r.uf))].sort());
    }
    if(!target.isConnected)return;
    educationProvenance=[];
    target.innerHTML=render();
    renderFilterChips();
    const amendment=params.get('emenda');
    if(current==='ifpb'&&amendment){
      const match=document.getElementById('emenda-'+amendment);
      match?.scrollIntoView({block:'center'});
      match?.focus({preventScroll:true});
    }
  }catch(error){
    if(target.isConnected)target.innerHTML='<p role="alert">'+esc(error.message)+'</p>'+btn('Tentar novamente','edu-retry');
  }
}

function educationSelectTab(key){
  const active=$('#edu-tab-'+key);
  if(!active)return;
  for(const [id] of educationTabs){
    $('#edu-tab-'+id).setAttribute('aria-selected',String(id===key));
    $('#edu-tab-'+id).tabIndex=id===key?0:-1;
    $('#edu-panel-'+id).hidden=id!==key;
  }
  active.focus();
}

function educationDrawer(index){
  const row=educationProvenance[Number(index)];
  if(!row)return;
  const title=row.titulo||row.numero_emenda||row.numero_ted||row.sigla;
  const reference=[row.uo_codigo,row.exercicio,row.estagio,row.recorte,row.numero_emenda,row.numero_ted].filter(Boolean).join(' · ');
  const value=row.valor??row.valor_pactuado??row.dotacao_propria;
  const dialog=$('#epct-drawer');
  dialog.innerHTML='<div class="modal"><div class="heading"><h2 id="epct-drawer-title">Proveniência</h2>'+
    btn('Fechar','edu-close')+'</div><h3>'+esc(title)+'</h3><p>'+eduValue(value)+' '+eduStatus(row.estado_validacao)+'</p>'+
    '<dl><dt>Recorte e estágio</dt><dd>'+esc(reference||'Instituição')+'</dd><dt>Fonte primária</dt><dd>'+
    esc(row.fonte_primaria||'Indisponível')+' '+eduLink(row.url_origem,'Abrir documento oficial ↗')+'</dd>'+
    '<dt>Data de referência documental</dt><dd>'+esc(date(row.data_referencia))+'</dd><dt>Metodologia</dt><dd>'+
    esc(row.nota||'Registro documental associado à unidade e ao estágio de origem.')+'</dd></dl>'+
    btn('Enviar para Revisão Humana','edu-review',index,'primary')+'</div>';
  dialog.showModal();
}

async function educationReview(index){
  const row=educationProvenance[Number(index)];
  if(!row)return;
  const title=row.titulo||row.numero_emenda||row.numero_ted||row.sigla;
  const key=[row.uo_codigo,row.exercicio,row.estagio,row.recorte,row.numero_emenda,row.numero_ted,row.url_origem].join('|');
  try{
    if(!data.i.some(item=>item.epctReviewKey===key)){
      const next=structuredClone(data);
      const source=validUrl(row.url_origem)?crypto.randomUUID():undefined;
      if(source)next.f.unshift({id:source,title:row.fonte_primaria,kind:'Fonte oficial',url:row.url_origem,
        evidence:'Pendência',reference:title,history:[]});
      next.i.unshift({id:crypto.randomUUID(),kind:'Decisão proposta',title:'Conferir · '+title,evidence:'Pendência',
        source,strategy:[row.uo_codigo,row.exercicio,row.estagio,eduMoney(row.valor??row.valor_pactuado??row.dotacao_propria)].filter(Boolean).join(' · '),
        criteria:row.nota||'Conferir o documento primário e a classificação.',epctReviewKey:key,review:null,history:[]});
      await persist(next);
    }
    $('#epct-drawer').close();
    openPage('review');
    notice('Registro encaminhado à Revisão humana.');
  }catch(error){notice(error.message);}
}

function educationAction(action,id){
  if(action==='edu-tab')educationSelectTab(id);
  if(action==='edu-evidence')educationDrawer(id);
  if(action==='edu-close')$('#epct-drawer').close();
  if(action==='edu-review')educationReview(id);
  if(action==='edu-retry')educationLoad();
  if(action==='edu-sort'){
    history.pushState(null,'',educationUrl(page,{ordem:id}));
    educationLoad().then(()=>educationSelectTab('table'));
  }
  if(action==='edu-conect'){openPage('conect');integraOpen('IFPB');}
}
