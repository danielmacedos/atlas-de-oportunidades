import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../dist/server/index.js';

const database = new DatabaseSync(':memory:');
database.exec(readFileSync(new URL('../drizzle/0000_atlas.sql', import.meta.url), 'utf8'));
const budget = {id:'base', year:'2026', amount:100, phase:'LOA', gnd:'3', rp:'2', mod:'90',
  fund:'1000', scope:'Teste', rate:'', evidence:'Estimativa', source:'fonte-teste'};
const fixture = {
  a:[{id:'acao-teste', action:'20RL', title:'Ação de teste', evidence:'Pendência',
    budget:[budget, {...budget,id:'comparado',year:'2027',amount:125},
      {...budget,id:'incomparavel',year:'2027',phase:'PLOA',amount:9000}]}],
  o:[{id:'oportunidade-teste',title:'Oportunidade de teste',evidence:'Hipótese',type:'TED',actionId:'acao-teste'}],
  f:[{id:'fonte-teste',title:'Fonte de teste',kind:'Fonte oficial',evidence:'Estimativa'}],
  i:[{id:'incidencia-teste',title:'Incidência de teste',kind:'Decisão proposta',evidence:'Pendência'}],
  c:[{id:'competencia-teste',title:'Competência de teste',institution:'Instituição de teste'}],
  p:[],
};
database.prepare('UPDATE atlas SET body = ? WHERE id = 1').run(JSON.stringify(fixture));
const DB = {
  prepare(sql) {
    const statement = database.prepare(sql);
    return {
      first: () => statement.get(),
      bind: (...params) => ({run: () => ({meta: statement.run(...params)})}),
    };
  },
};

const server = createServer(async (incoming, outgoing) => {
  try {
    const chunks = [];
    for await (const chunk of incoming) chunks.push(chunk);
    const request = new Request(new URL(incoming.url, 'http://' + incoming.headers.host), {
      method: incoming.method, headers: incoming.headers,
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    });
    const response = await worker.fetch(request, {
      DB,
      INTEGRA_API_ORIGIN: process.env.INTEGRA_TEST_ORIGIN,
      SERVICE_TOKEN: process.env.INTEGRA_API_TOKEN,
      ALLOWED_ORIGINS: 'https://atlas.horizontepublico.org,http://localhost:3000',
      INTEGRA_ALLOW_LOOPBACK: '1',
    });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    outgoing.writeHead(500).end();
  }
});
server.listen(0, '127.0.0.1', () => console.log('http://127.0.0.1:' + server.address().port));
