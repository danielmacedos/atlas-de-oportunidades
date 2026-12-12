// Os candidatos vêm somente dos catálogos públicos já distribuídos pelo Atlas.
function integraSources(){
  return [
    ...fundingDirectory.map(x=>({id:x.id,tipo:'fundo',titulo:x.title,descricao:[x.theme,x.route].join(' '),url:x.url})),
    ...radarCalls.map(x=>({id:x.id,tipo:'edital',titulo:x.title,descricao:[x.theme,x.purpose,x.requirements].join(' '),url:x.url,prazo:x.deadline})),
    ...radarTeds.map(x=>({id:x.id,tipo:'ted',titulo:x.title,descricao:[x.theme,x.purpose].join(' '),url:x.url,situacao:'precedente'})),
    ...officialActions.map(x=>{
      const unit=/^([0-9]{5})\s/.exec(x.unit)?.[1];
      return {id:x.id,tipo:'acao_ploa',titulo:x.code+' · '+x.title,descricao:x.title,url:x.url,
        uo:unit,acao:x.code,situacao:'proposta_orcamentaria'};
    })
  ];
}

async function integraRequest(path, body){
  const response=await fetch('/api/v1/integra/'+path,body?{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  }:undefined);
  if(!response.ok)throw Error(response.status===503?'Sincronização ao vivo temporariamente indisponível.':'Falha ao consultar o Portal Integra.');
  return response.json();
}

const integraCriterion={tematico:['Tema',35],elegibilidade:['Elegibilidade',25],trl:['TRL',20],infraestrutura:['Infraestrutura',10],janela:['Prazo',10]};
const integraWindow={encerrado:'Prazo encerrado',prazo_hoje:'Prazo hoje',aberto:'Edital aberto',
  fluxo_continuo:'Fluxo contínuo',a_confirmar:'Janela a confirmar',proposta_orcamentaria:'Proposta orçamentária',precedente:'TED firmado'};
const integraLink=(url,label)=>validUrl(url)?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>':'';

function integraPanel(){
  return '<section class="panel" aria-labelledby="integra-title"><div class="heading"><div><h2 id="integra-title">Portal Integra e financiamento</h2>'+
    '<p>Consulte ativos públicos e compare critérios de aderência antes de preparar um projeto.</p></div>'+
    btn('Consultar ativos e fontes','integra-open','','primary')+'</div></section>';
}

async function integraOpen(focusSigla,asset){
  modal('Portal Integra','<p role="status">Carregando instituições…</p>',()=>{});
  try{
    const institutions=await integraRequest('instituicoes');
    if(!institutions.length)throw Error('Nenhuma instituição cadastrada.');
    const sources=integraSources();
    const form=textField('sigla',institutions.find(x=>x.sigla===focusSigla)?.sigla??institutions[0].sigla,{label:'Instituição',options:institutions.map(x=>[x.sigla,x.sigla]),required:true})+
      textField('tipo','',{label:'Tipo de ativo',options:[['pesquisador','Pesquisadores'],['laboratorio','Laboratórios'],['tecnologia','Tecnologias'],['projeto','Projetos e parcerias']],empty:'Todos'})+
      textField('proponente','ict_federal',{label:'Proponente em análise',options:[
        ['ict_federal','ICT federal'],['fundacao_apoio','Fundação de apoio'],['parceiro_privado','Parceiro privado']
      ],required:true})+
      textField('busca',asset?.titulo?.slice(0,120)??'',{label:'Buscar ativo por nome ou campus',attr:'maxlength="120"'})+
      textField('fonte','',{label:'Fonte para buscar ativos compatíveis',options:sources.map((x,i)=>[i,x.titulo]),empty:'Selecione para buscar por fonte'})+
      '<div class="full tools">'+btn('Buscar ativos','integra-search')+btn('Buscar por fonte','integra-by-source')+'</div>'+
      '<div class="full" id="integra-results" aria-live="polite"></div>';
    modal('Portal Integra',form,()=>{});
    $('#editor > .tools').hidden=true;
    if(asset)$('#integra-results').innerHTML=integraAsset(asset);
    else await integraSearch();
  }catch(error){
    modal('Portal Integra','<p class="muted" role="status">'+esc(error.message)+'</p>',()=>{});
    $('#editor > .tools').hidden=true;
  }
}

function integraAsset(x){
  return '<article class="item"><h3>'+esc(x.titulo)+'</h3><p>'+
    esc([x.tipo,x.campus,'Coleta '+formatTime(x.coletado_em)].filter(Boolean).join(' · '))+'</p><div class="tools">'+
    integraLink(x.url_origem,'Portal Integra')+btn('Comparar fontes','integra-by-asset',x.tipo+':'+x.id)+'</div></article>';
}

async function integraSearch(action='integra-search', identifier=''){
  const result=$('#integra-results');
  if(!result)return;
  const query=new FormData($('#editor'));
  const sigla=query.get('sigla');
  const params=new URLSearchParams({sigla,limite:'30',busca:query.get('busca')});
  if(query.get('tipo'))params.set('tipo',query.get('tipo'));
  result.textContent='Consultando…';
  try{
    if(action==='integra-search'){
      const rows=await integraRequest('ativos?'+params);
      result.innerHTML=rows.length?rows.map(integraAsset).join(''):
        '<p>Nenhum ativo no recorte.</p>';
      return;
    }
    const sources=integraSources();
    const byAsset=action==='integra-by-asset';
    const selected=query.get('fonte');
    const source=selected===''?null:sources[Number(selected)];
    if(!byAsset&&!source)throw Error('Selecione uma fonte para comparar.');
    const [tipo,id]=identifier.split(':');
    const rows=await integraRequest('matches',{sigla,direcao:byAsset?'ativo_para_fonte':'oportunidade_para_ict',
      fontes:byAsset?sources:[source],proponente:query.get('proponente'),...(byAsset?{ativo_tipo:tipo,ativo_id:Number(id)}:{})});
    result.innerHTML=rows.length?rows.map(integraMatchCard).join(''):'<p>Nenhum match calculado.</p>';
  }catch(error){result.textContent=error.message;}
}

function integraMatchCard(row){
  const {ativo,fonte,criterios}=row.explicacao_json;
  const state=criterios.janela.situacao;
  return '<article class="item"><h3>'+esc(ativo.titulo)+' · '+esc(fonte.titulo)+'</h3><p>'+
    tag(integraWindow[state]||state)+' '+tag('Estimativa')+' <strong>'+esc(row.score_total)+'/100</strong></p>'+
    '<p>'+Object.entries(integraCriterion).map(([key,[label,weight]])=>esc(label)+' '+esc(row['score_'+key])+'/'+weight).join(' · ')+'</p>'+
    '<details><summary>Critérios e evidências</summary><p>Termos em comum: '+esc(criterios.tematico.termos_comuns.join(', ')||'indisponíveis')+
    '</p><p>TRL: '+esc(criterios.trl.trl_documentado??'indisponível')+'</p>'+
    '<ul>'+row.lacunas_json.map(gap=>'<li>'+esc(gap)+'</li>').join('')+'</ul>'+
    (row.consorcio_sugerido_json.length?'<p>Possíveis parceiros intercampi:</p><ul>'+row.consorcio_sugerido_json.map(lab=>
      '<li>'+integraLink(lab.url_origem,lab.titulo+' · '+lab.campus)+' — '+esc(lab.termos.join(', '))+'</li>').join('')+'</ul>':'')+
    '</details><div class="tools">'+integraLink(ativo.url_origem,'Ativo oficial')+' '+integraLink(fonte.url,'Fonte oficial')+
    (state!=='encerrado'?btn('Preparar rascunho','integra-draft',row.id):'')+'</div></article>';
}

async function integraDraft(id){
  try{
    const row=await integraRequest('matches/'+encodeURIComponent(id));
    const {ativo,fonte,criterios}=row.explicacao_json;
    if(criterios.janela.situacao==='encerrado'||(fonte.tipo==='edital'&&fonte.prazo&&fonte.prazo<radarDate()))throw Error('O prazo deste edital foi encerrado.');
    const prior=data.p.find(x=>x.matchIntegra?.id===id);
    if(prior){openPage('workshop');conectEditor('p',prior.id);return;}
    const title=ativo.titulo.slice(0,120)+' · '+fonte.titulo.slice(0,120);
    const fields=textField('title',title,{required:true})+
      textField('org',ativo.sigla,{label:'Instituição responsável pelo rascunho',required:true})+
      textField('territory',ativo.uf)+textField('demand',fonte.descricao,{area:true,required:true})+
      textField('solution',ativo.resumo||ativo.titulo,{area:true,required:true})+
      '<p class="info full">Ao salvar, o rascunho entra na Oficina de Projetos e na fila de Revisão humana como estimativa.</p>';
    modal('Rascunho de financiamento',fields,async values=>{
      if(!values.title||!values.org||!values.demand||!values.solution)throw Error('Complete os campos obrigatórios.');
      const next=structuredClone(data);
      const now=new Date().toISOString();
      const competence=next.c.find(x=>x.integraAtivo?.tipo===ativo.tipo&&x.integraAtivo?.id===ativo.id);
      const competenceId=competence?.id??crypto.randomUUID();
      if(!competence)next.c.unshift({id:competenceId,title:ativo.titulo,institution:ativo.sigla,
        skills:ativo.resumo||ativo.titulo,territory:ativo.uf,integraAtivo:{id:ativo.id,tipo:ativo.tipo,url:ativo.url_origem},
        history:[]});
      next.p.unshift({...values,id:crypto.randomUUID(),competence:competenceId,kind:projectTypes[0],
        fundingName:fonte.titulo,fundingLink:fundingDirectory.some(x=>x.id===fonte.id)&&fonte.tipo==='fundo'?'d:'+fonte.id:'',
        fundingStatus:'Em análise',evidence:'Estimativa',fit:row.lacunas_json.join('\n'),
        next:'Conferir a elegibilidade e os documentos na Revisão humana.',deadline:fonte.prazo||'',review:null,history:[],
        matchIntegra:{id,score:row.score_total,urlAtivo:ativo.url_origem,urlFonte:fonte.url,criadoEm:now}});
      await persist(next);
      openPage('workshop',{render:false});
    });
  }catch(error){notice(error.message);}
}
