'use strict';
const functionalRows=[
  ["01","Legislativa","12,0","13,4","11,6",44],
  ["02","Judiciária","50,1","55,6","10,9",44],
  ["03","Essencial à Justiça","13,0","13,9","6,6",44],
  ["04","Administração","35,8","40,6","13,6",44],
  ["05","Defesa Nacional","103,0","109,2","6,1",44],
  ["06","Segurança Pública","17,1","19,1","11,5",44],
  ["07","Relações Exteriores","5,0","4,8","-2,6",44],
  ["08","Assistência Social","292,2","315,2","7,9",44],
  ["09","Previdência Social","1.201,0","1.289,8","7,4",44],
  ["10","Saúde","221,0","250,3","13,3",44],
  ["11","Trabalho","100,3","108,0","7,7",44],
  ["12","Educação","193,5","207,0","7,0",44],
  ["13","Cultura","1,6","2,0","20,0",44],
  ["14","Direitos da Cidadania","2,3","2,7","21,4",44],
  ["15","Urbanismo","2,8","4,5","62,3",44],
  ["16","Habitação","1,3","1,2","-7,9",44],
  ["17","Saneamento","1,4","1,3","-5,2",44],
  ["18","Gestão Ambiental","5,9","6,6","11,6",44],
  ["19","Ciência e Tecnologia","12,9","13,9","7,8",44],
  ["20","Agricultura","27,1","33,6","24,2",44],
  ["21","Organização Agrária","4,1","5,5","33,1",44],
  ["22","Indústria","2,6","3,3","25,2",44],
  ["23","Comércio e Serviços","2,1","2,3","10,9",44],
  ["24","Comunicações","1,5","1,7","13,9",44],
  ["25","Energia","1,7","2,1","28,1",45],
  ["26","Transporte","17,3","19,0","9,7",45],
  ["27","Desporto e Lazer","0,6","0,8","32,7",45],
  ["28","Encargos Especiais","807,3","826,9","2,4",45],
  ["99","Reserva de Contingência","59,1","64,0","8,2",45]
];
const functionNames=Object.fromEntries(functionalRows.map(([code,name])=>[code,name]));
const subfunctionNames={
  '127':'Ordenamento Territorial','244':'Assistência Comunitária','246':'Segurança de Renda',
  '301':'Atenção Básica','305':'Vigilância Epidemiológica','363':'Ensino Profissional',
  '364':'Ensino Superior','391':'Patrimônio Histórico, Artístico e Arqueológico',
  '451':'Infraestrutura Urbana','542':'Controle Ambiental','571':'Desenvolvimento Científico'
};
const officialFunctionalCodes={
  '20RL':['12','363'],'20RG':['12','363'],'21B3':['12','363'],'2994':['12','363'],'21IH':['12','363'],'21IV':['12','363'],
  '20RK':['12','364'],'4002':['12','364'],'20GK':['12','364'],'21D7':['12','364'],'21GS':['12','364'],'15R3':['12','364'],'8282':['12','364'],
  '219A':['10','301'],'20YJ':['10','305'],'20VA':['19','571'],'8442':['08','246'],'00US':['08','244'],
  '00T2':['15','451'],'00SW':['15','127'],'21A9':['18','542'],'20ZH':['13','391']
};
const functionalStudy='https://www25.senado.leg.br/documents/150599582/159576811/NTC_PLOA-2027%2B-%2BAtualizada.pdf/88e7b3ab-38a3-464e-8da1-029e9a906613';
const functionalMto='https://www1.siop.planejamento.gov.br/mto/lib/exe/fetch.php/mto2027%3Amto2027_1a_versao.pdf';
const pldoAnnexOne='https://www.congressonacional.leg.br/documents/150599582/156145089/AnexoI.pdf/e7b18d2f-8273-4dbd-a94e-5e323caeb6f8';
const codeLabel=(code,names)=>code?(names[code]?code+' · '+names[code]:code):'';
function summaryByFunction(){
  return '<section class="panel"><h2>Despesas primárias da União por função</h2><p class="muted">Valores arredondados em R$ bilhões. Comparação entre propostas do Executivo. Os totais abrangem a União e usam o recorte de despesas primárias da fonte.</p>'+
    '<details><summary>Consultar 29 classificações, incluindo a Reserva de Contingência</summary><div class="table"><table><thead><tr><th>Função</th><th>PLOA 2026</th><th>PLOA 2027</th><th>Variação nominal</th><th>Ações no Atlas</th></tr></thead><tbody>'+
    functionalRows.map(([code,name,base,current,change])=>{
      const total=officialActions.filter(x=>x.functionCode===code).length;
      return '<tr><td>'+esc(code+' · '+name)+'</td><td>'+base+'</td><td>'+current+'</td><td>'+change+'%</td><td>'+
        (total?btn('Ver '+total+(total===1?' ação':' ações'),'official-function',code):'—')+'</td></tr>';
    }).join('')+'</tbody></table></div></details><p><a href="'+functionalStudy+'" target="_blank" rel="noopener noreferrer">Nota Técnica Conjunta do PLOA 2027 · Tabela 6.3, pp. 44–45</a> · <a href="'+functionalMto+'" target="_blank" rel="noopener noreferrer">MTO 2027 · Classificação funcional</a></p></section>';
}
function mappedFunctional(record){
  const official=record?.officialId?officialActions.find(x=>x.id===record.officialId):undefined;
  return {functionCode:record?.functionCode??official?.functionCode??'',subfunctionCode:record?.subfunctionCode??official?.subfunctionCode??''};
}
