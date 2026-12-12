const focusPages={ifpb:'IFPB · UO 26417',universidades:'UFPB · UO 26240',epct:'Rede Federal EPCT'};
const focusUos={ifpb:'26417',universidades:'26240'};
const chipFields={q:'Busca',group:'Tipo',status:'Situação',prazo:'Prazo',category:'Categoria',kind:'Tipo de projeto',fundingStatus:'Financiamento',uo:'UO',regiao:'Região',uf:'UF',metrica:'Indicador',estagio:'Estágio',ordem:'Ordem',opp:'Registro',from:'Exercício base',to:'Exercício comparado'};
const filterStates={
  filters:()=>filters,'action-filters':()=>actionFilters,'official-filters':()=>officialFilters,
  'funding-filters':()=>fundingFilters,'conect-filters':()=>conectFilters,'radar-filters':()=>radarFilters,
  comparison:()=>selected,'edu-filters':()=>Object.fromEntries(new URLSearchParams(location.search))
};

function syncInstitutionFocus(){
  const select=$('#institution-focus');
  if(Object.hasOwn(focusPages,page)){
    select.value=page;
    try{localStorage.setItem('atlas-institution-focus',page);}catch{}
  }
}

function renderFilterChips(){
  for(const [id,getState] of Object.entries(filterStates)){
    const form=document.getElementById(id);
    if(!form)continue;
    form.querySelector('.filter-chips')?.remove();
    const entries=Object.entries(getState()).filter(([key,value])=>value&&
      (form.elements.namedItem(key)||((key==='uo'||key==='prazo')&&Object.hasOwn(chipFields,key))));
    if(!entries.length)continue;
    const chips=document.createElement('div');
    chips.className='tools filter-chips';
    chips.setAttribute('aria-label','Filtros ativos');
    for(const [key,value] of entries){
      const field=form.elements.namedItem(key);
      const text=field?.selectedOptions?.[0]?.textContent||(key==='prazo'?radarWindows[value]:value);
      const chip=document.createElement('button');
      chip.type='button';
      chip.dataset.act='remove-chip';
      chip.dataset.id=id+':'+key;
      chip.textContent=(chipFields[key]||labels[key]||key)+': '+text+' ×';
      chips.append(chip);
    }
    form.append(chips);
  }
}

function removeFilterChip(id){
  const [formId,key]=id.split(':');
  const state=filterStates[formId]?.();
  if(!state)return;
  if(formId==='edu-filters'){
    history.pushState(null,'',educationUrl(page,{[key]:''}));
    educationLoad();
  }else{
    delete state[key];
    if(key==='functionCode')delete state.subfunctionCode;
    if(key==='opp'){delete state.from;delete state.to;}
    draw();
  }
}

const searchAmendments={'71160007':'20RG · Bancada da Paraíba','12710009':'20RL'};
const globalSearchDialog=$('#global-search-dialog');
const globalQuery=$('#global-query');
const globalResults=$('#global-results');
let globalMatches=[],globalSearchRevision=0,globalSearchTimer;

function openGlobalSearch(){
  if(!globalSearchDialog.open)globalSearchDialog.showModal();
  globalQuery.focus();
  globalQuery.select();
  runGlobalSearch();
}

function localSearchRecords(){
  return [
    ...Object.entries(focusPages).map(([key,label])=>({label,text:'Instituição',key,kind:'page'})),
    ...Object.entries(searchAmendments).map(([key,title])=>({label:key+' · '+title,text:'Emenda do IFPB',kind:'emenda',key})),
    ...officialActions.map(x=>({label:x.code+' · '+x.title,text:x.unit,kind:'acao',key:x.id})),
    ...fundingDirectory.map(x=>({label:x.short+' · '+x.title,text:'Fundo ou financiador',kind:'funding',key:x.id})),
    ...radarCalls.concat(radarTeds).map(x=>({label:x.title,text:'Radar',kind:'radar',key:x.id})),
    ...data.o.map(x=>({label:x.title,text:'Oportunidade cadastrada',kind:'o',key:x.id})),
  ];
}

function displayGlobalMatches(rows,message){
  globalMatches=rows;
  globalResults.innerHTML=rows.length?'<ul>'+rows.map((row,i)=>'<li>'+
    btn(esc(row.label)+'<small>'+esc(row.text)+'</small>','search-result',i)+'</li>').join('')+'</ul>':'<p>'+esc(message)+'</p>';
}

async function runGlobalSearch(){
  clearTimeout(globalSearchTimer);
  const sequence=++globalSearchRevision;
  const query=globalQuery.value.trim();
  if(!query){displayGlobalMatches(localSearchRecords().slice(0,3),'');return;}
  const tokens=norm(query).split(/\s+/);
  const rows=localSearchRecords().filter(row=>tokens.every(token=>norm(row.label+' '+row.text).includes(token))).slice(0,15);
  if(rows.length&&/^(?:[0-9]{5,8}|[0-9A-Z]{4})$/i.test(query)&&/\d/.test(query)){displayGlobalMatches(rows,'');return;}
  displayGlobalMatches(rows,'Buscando resultados…');
  try{
    const institutions=await integraRequest('instituicoes');
    if(sequence!==globalSearchRevision||!globalSearchDialog.open)return;
    const uo=focusUos[$('#institution-focus').value];
    const scoped=institutions.filter(x=>x.uo_codigo===uo);
    const targets=(scoped.length?scoped:institutions).slice(0,5);
    const results=await Promise.allSettled(targets.map(({sigla})=>
      integraRequest('ativos?'+new URLSearchParams({sigla,busca:query,limite:'8'}))));
    if(sequence!==globalSearchRevision||!globalSearchDialog.open)return;
    const assets=results.flatMap(result=>result.status==='fulfilled'?result.value:[]);
    displayGlobalMatches(rows.concat(assets.map(x=>({label:x.titulo,text:'Portal Integra · '+x.sigla,
      kind:'asset',key:x.id,asset:x}))), 'Nenhum resultado para esta busca.');
  }catch{
    if(sequence===globalSearchRevision&&globalSearchDialog.open)displayGlobalMatches(rows,'Nenhum resultado nos catálogos do Atlas.');
  }
}

function goSearchResult(index){
  const row=globalMatches[Number(index)];
  if(!row)return;
  globalSearchDialog.close();
  if(row.kind==='page'){openPage(row.key);return;}
  if(row.kind==='emenda'){
    history.pushState(null,'',educationUrl('ifpb',{exercicio:'2027',emenda:row.key}));
    openPage('ifpb',{updateHistory:false});return;
  }
  if(row.kind==='acao'){
    const action=officialActions.find(x=>x.id===row.key);
    officialFilters={q:action.code,uo:action.unit.slice(0,5)};
    openPage('official');
    $('#official-action-list').scrollIntoView();
    $('#official-action-list').focus({preventScroll:true});
  }
  if(row.kind==='funding'){
    fundingFilters={q:fundingDirectory.find(x=>x.id===row.key).short};
    openPage('funding');
    $('#funding-filters').scrollIntoView();
  }
  if(row.kind==='radar'){
    radarFilters={q:radarCalls.concat(radarTeds).find(x=>x.id===row.key).title};
    openPage('o');$('.radar').scrollIntoView();
  }
  if(row.kind==='o'){openPage('o');edit('o',row.key);}
  if(row.kind==='asset'){openPage('conect');integraOpen(row.asset.sigla,row.asset);}
}

globalQuery.addEventListener('input',()=>{
  ++globalSearchRevision;
  clearTimeout(globalSearchTimer);
  globalSearchTimer=setTimeout(runGlobalSearch,220);
});
globalSearchDialog.addEventListener('close',()=>$('#global-search-open').focus());
document.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'&&!$('#dialog').open&&!$('#epct-drawer').open){
    event.preventDefault();
    openGlobalSearch();
  }
});
$('#institution-focus').addEventListener('change',event=>{
  const key=event.target.value;
  if(focusUos[key])officialFilters.uo=focusUos[key];
  else delete officialFilters.uo;
  openPage(key);
});
try{
  const stored=localStorage.getItem('atlas-institution-focus');
  if(Object.hasOwn(focusPages,stored)){
    $('#institution-focus').value=stored;
    if(focusUos[stored])officialFilters.uo=focusUos[stored];
  }
}catch{}
