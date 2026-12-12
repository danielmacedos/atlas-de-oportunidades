// A carga embarcada contém somente referências documentais públicas do seed EPCT.
function educationFallback(url){
  const params=url.searchParams;
  const route=url.pathname.split('/').at(-1);
  const uo=params.get('uo');
  const year=Number(params.get('exercicio')||2027);
  const stage=params.get('estagio');
  const pnpYear=Number(params.get('exercicio_pnp')||2025);
  const tedYear=Number(params.get('exercicio_ted')||2026);
  const limit=Number(params.get('limite')||50);
  const offset=Number(params.get('inicio')||0);
  const direction=params.get('ordem')||'asc';
  const metric=params.get('metrica')||'dotacao_propria';
  const allowedMetrics=['dotacao_propria','orcamento_por_estudante','orcamento_por_matricula_equivalente'];
  if((uo&&!/^\d{5}$/.test(uo))||![year,pnpYear,tedYear].every(n=>Number.isInteger(n)&&n>=2000&&n<=2100)
    ||!Number.isInteger(limit)||limit<1||limit>100||!Number.isSafeInteger(offset)||offset<0
    ||!['asc','desc'].includes(direction)||!allowedMetrics.includes(metric))
    return Response.json({detail:'Filtros inválidos'},{status:422});
  const matchesUo=row=>!uo||(row.uo_codigo??row.uo_beneficiaria)===uo;
  const validated=row=>({...row,estado_validacao:'validado'});
  const byAmendment=row=>({...validated(row),exercicio:2027,esfera:'F',idu:8,fonte:'1000',parecer:'Pela Aprovação'});
  const byTed=row=>({...validated(row),uo_codigo:row.uo_beneficiaria,valor_executado:null,vigencia:null,acao_orcamentaria:null});
  const institutions=educationSnapshot.institutions.filter(row=>row.modelo==='epct'&&matchesUo(row)
    &&(!params.get('uf')||row.uf===params.get('uf'))&&(!params.get('regiao')||row.regiao===params.get('regiao')));
  const budget=educationSnapshot.budget.filter(row=>row.modelo==='epct'&&matchesUo(row)&&row.exercicio===year);
  const teds=educationSnapshot.teds.filter(matchesUo).map(byTed);
  const amendments=educationSnapshot.amendments.filter(matchesUo).map(byAmendment);
  let rows,order='uo_codigo';
  switch(route){
    case 'instituicoes':
      rows=institutions.map(row=>({...validated(row),num_campi:null}));order='sigla';break;
    case 'orcamento':
      rows=budget.filter(row=>(!stage||row.estagio===stage)&&(!params.get('acao')||row.acao===params.get('acao')));
      order='recorte';break;
    case 'emendas':
      rows=amendments.filter(row=>row.modelo==='epct'&&row.exercicio===year);order='numero_emenda';break;
    case 'ted':
      rows=teds.filter(row=>!params.has('exercicio')||Number(row.assinado_em.slice(0,4))===year);
      order='numero_ted';break;
    case 'universidades':
      rows=educationSnapshot.institutions.filter(row=>row.modelo==='universidade'&&matchesUo(row)).map(row=>({
        ...validated(row),num_campi:null,
        acoes:educationSnapshot.budget.filter(item=>item.modelo==='universidade'&&item.uo_codigo===row.uo_codigo&&item.exercicio===year),
        emendas:amendments.filter(item=>item.modelo==='universidade'&&item.uo_codigo===row.uo_codigo&&item.exercicio===year)
      }));order='sigla';break;
    case 'ranking':
    case 'indicadores':
      rows=institutions.map(row=>{
        const estagio=stage||'ploa_executivo';
        const entry=budget.find(item=>item.uo_codigo===row.uo_codigo&&item.recorte==='total_uo'&&
          item.estagio===estagio&&item.estado_validacao==='validado');
        const credits=teds.filter(item=>item.uo_codigo===row.uo_codigo&&Number(item.assinado_em.slice(0,4))===tedYear);
        return {uo_codigo:row.uo_codigo,sigla:row.sigla,uf:row.uf,regiao:row.regiao,nome_formal:row.nome_formal,
          dotacao_propria:entry?.valor??null,orcamento_por_estudante:null,orcamento_por_matricula_equivalente:null,
          matriculas_totais:null,matriculas_equivalentes:null,url_pnp:null,referencia_pnp:null,
          fonte_primaria:entry?.fonte_primaria??null,url_origem:entry?.url_origem??null,data_referencia:entry?.data_referencia??null,
          estado_validacao:entry?'validado':'indisponivel',estado_metrica:entry&&metric==='dotacao_propria'?'validado':'indisponivel',
          exercicio_orcamento:year,exercicio_pnp:pnpYear,estagio,
          ...(route==='indicadores'?{recursos_descentralizados_ted:credits.length?credits.reduce((total,item)=>total+item.valor_pactuado,0):null,
            ted_valor_executado:null,exercicio_ted:tedYear}:{})};
      });order=metric;break;
    default:
      return null;
  }
  rows.sort((a,b)=>{
    const left=a[order],right=b[order];
    if(left==null||right==null)return (left==null)-(right==null)||a.uo_codigo.localeCompare(b.uo_codigo);
    const byValue=typeof left==='number'?left-right:String(left).localeCompare(right,'pt-BR');
    return (direction==='desc'?-byValue:byValue)||a.uo_codigo.localeCompare(b.uo_codigo);
  });
  return Response.json({dados:rows.slice(offset,offset+limit),total:rows.length,limite:limit,inicio:offset,
    modo:'referencia_documental'}, {headers:{'X-Atlas-Data-Mode':'referencia-documental'}});
}
