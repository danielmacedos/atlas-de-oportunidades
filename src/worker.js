const integraRoute=/^\/api\/v1\/integra\/(instituicoes|ativos|coletas|matches(?:\/[a-f0-9-]{36})?)$/;
const educationRoute=/^\/api\/v1\/educacao\/(universidades|epct\/(instituicoes|campi|matriculas|orcamento|emendas|ted|indicadores|ranking|comparativos))$/;
async function proxyIntegra(request, env, url){
  const health=url.pathname==='/api/v1/health';
  const education=educationRoute.test(url.pathname);
  const unavailable=()=> (education&&educationFallback(url))||
    Response.json({detail:'Sincronização ao vivo temporariamente indisponível'},{status:503});
  const post=request.method==='POST'&&url.pathname.endsWith('/matches');
  if(request.method!=='GET'&&!post)return Response.json({detail:'Método não permitido'},{status:405});
  if(post&&(request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.startsWith('application/json')))
    return Response.json({detail:'Origem ou formato inválido'},{status:403});
  if(!env.INTEGRA_API_ORIGIN||(!health&&!env.SERVICE_TOKEN))return unavailable();
  try{
    const origin=new URL(env.INTEGRA_API_ORIGIN);
    if(origin.protocol!=='https:'&&!(env.INTEGRA_ALLOW_LOOPBACK==='1'&&origin.protocol==='http:'&&origin.hostname==='127.0.0.1'))
      throw Error('Origem inválida');
    const body=post?await request.text():undefined;
    if(body&&body.length>160000)return Response.json({detail:'Consulta excede o limite'},{status:413});
    const upstream=await fetch(new URL(url.pathname+url.search,origin),{
      method:request.method,redirect:'error',signal:AbortSignal.timeout(education?2500:health?5000:25000),body,
      headers:{...(!health?{Authorization:'Bearer '+env.SERVICE_TOKEN}:{}),...(post?{'Content-Type':'application/json'}:{})}
    });
    if(education&&upstream.status>=500){
      await upstream.body?.cancel();
      return unavailable();
    }
    return new Response(upstream.body,{status:upstream.status,
      headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }catch{
    return unavailable();
  }
}
function allowedOrigin(origin, env, url){
  if(!origin)return false;
  if(origin===url.origin)return true;
  const configured=(env.ALLOWED_ORIGINS||'').split(',').map(value=>value.trim());
  try{
    const parsed=new URL(origin);
    if(parsed.origin!==origin)return false;
    if(parsed.protocol==='https:')return configured.includes(origin);
    return env.INTEGRA_ALLOW_LOOPBACK==='1'&&parsed.protocol==='http:'&&
      ['localhost','127.0.0.1','[::1]'].includes(parsed.hostname)&&configured.includes(origin);
  }catch{return false;}
}

function corsResponse(request, env, url){
  const origin=request.headers.get('Origin');
  const method=request.headers.get('Access-Control-Request-Method');
  const headers=(request.headers.get('Access-Control-Request-Headers')||'').toLowerCase().split(',').map(value=>value.trim()).filter(Boolean);
  if(!allowedOrigin(origin,env,url)||!['GET','POST','PUT'].includes(method)||
    (origin!==url.origin&&method!=='GET')||headers.some(name=>name!=='content-type'))
    return new Response(null,{status:403});
  return new Response(null,{status:204,headers:{
    'Access-Control-Allow-Methods':method,'Access-Control-Allow-Headers':'Content-Type',
    'Access-Control-Max-Age':'600','Vary':'Origin, Access-Control-Request-Method, Access-Control-Request-Headers'
  }});
}

async function serve(request, env, url){
    if (url.pathname==='/api/v1/health'||integraRoute.test(url.pathname)||educationRoute.test(url.pathname)) return proxyIntegra(request,env,url);
    if (url.pathname === '/api/atlas') {
      if (request.method === 'GET') {
        const row = await env.DB.prepare('SELECT revision, body FROM atlas WHERE id = 1').first();
        return Response.json({revision: row.revision, data: JSON.parse(row.body)}, {headers:{'Cache-Control':'no-store'}});
      }
      if (request.method === 'PUT') {
        if (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')) return new Response(null,{status:403});
        const raw = await request.text();
        if (raw.length > 1800000) return new Response(null,{status:413});
        let payload;
        try { payload = JSON.parse(raw); } catch { return new Response(null,{status:400}); }
        if (!Number.isInteger(payload?.revision) || !['o','f','i'].every(key=>Array.isArray(payload.data?.[key])) || ['a','c','p'].some(key => payload.data[key] !== undefined && !Array.isArray(payload.data[key]))) return new Response(null,{status:400});
        const result = await env.DB.prepare('UPDATE atlas SET body = json_patch(body, ?), revision = revision + 1 WHERE id = 1 AND revision = ?')
          .bind(JSON.stringify(payload.data),payload.revision).run();
        return result.meta.changes ? Response.json({revision:payload.revision+1}) : new Response(null,{status:409});
      }
      return new Response(null,{status:405});
    }
    const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const binaryType = Object.hasOwn(assets,name) && {'simbolo.webp':'image/webp','atlas-logo.webp':'image/webp','horizonte.webp':'image/webp','open-sans-condensed.woff':'font/woff','open-sans-license.txt':'text/plain'}[name];
    if (binaryType) return new Response(Uint8Array.from(atob(assets[name]), byte => byte.charCodeAt(0)),{headers:{'Content-Type':binaryType,'X-Content-Type-Options':'nosniff'}});
    const type = {'index.html':'text/html','atlas.js':'text/javascript','atlas.css':'text/css'}[name];
    if (!Object.hasOwn(assets,name) || !type) return new Response('Página inexistente',{status:404});
    return new Response(assets[name],{headers:{'Content-Type':type+'; charset=utf-8','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}});
}

export default {
  async fetch(request, env){
    const url=new URL(request.url);
    const api=url.pathname==='/api/atlas'||url.pathname==='/api/v1/health'||integraRoute.test(url.pathname)||educationRoute.test(url.pathname);
    const origin=request.headers.get('Origin');
    const allowed=api&&allowedOrigin(origin,env,url);
    let response;
    try{
      if(api&&request.method==='OPTIONS')response=corsResponse(request,env,url);
      else if(api&&origin&&!allowed)response=Response.json({detail:'Origem não autorizada'},{status:403});
      else response=await serve(request,env,url);
    }catch{
      response=Response.json({detail:'Serviço temporariamente indisponível'},{status:503});
    }
    const headers=new Headers(response.headers);
    headers.set('X-Content-Type-Options','nosniff');
    headers.set('Referrer-Policy','strict-origin-when-cross-origin');
    headers.set('X-Frame-Options','DENY');
    if(api){
      headers.set('Cache-Control','no-store');
      if(!headers.has('Vary'))headers.set('Vary','Origin');
      if(allowed&&response.status!==403){
        headers.set('Access-Control-Allow-Origin',origin);
        headers.set('Access-Control-Allow-Credentials','true');
      }
    }
    return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
  }
};
