# Deploy rápido · Atlas IHP

O pipeline publica o Worker somente no subdomínio `atlas.horizontepublico.org`. O domínio raiz conserva sua configuração. O repositório precisa estar no GitHub com a versão a publicar na branch `main`.

## Configuração inicial

1. No Render, crie um **Blueprint** a partir de `render.yaml` na branch `main`. O Blueprint cria o serviço Docker e um PostgreSQL 17, injeta a conexão interna e desativa o deploy automático do serviço. O start executa a migração e a carga antes de começar a aceitar conexões.
2. Na Cloudflare, confirme que a conta contém a zona `horizontepublico.org` e o D1 alvo. Preserve a tabela `atlas` e a política Cloudflare Access do Atlas privado. Caso a instância atual esteja vinculada a outra conta, migre e confira a cópia do D1 antes de executar o pipeline. Para o smoke autenticado, cadastre um service token do Cloudflare Access com política **Service Auth** para o Atlas.
3. No GitHub, crie o ambiente **production** em **Settings → Environments** e cadastre os Secrets abaixo. Depois abra **Actions → Deploy Atlas produção → Run workflow**, usando `main`. Um push em `main` também dispara a publicação. O pipeline instala dependências, testa, compila, aplica as migrações D1, publica o Worker, dispara o hook do Render quando configurado e roda o smoke.

### Secrets no GitHub

| Nome | Uso |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Token da conta com permissões de edição de Workers e D1 e acesso à zona de destino para Custom Domain. |
| `CLOUDFLARE_ACCOUNT_ID` | ID da conta Cloudflare. |
| `D1_DATABASE_NAME` | Nome do D1 que contém os registros existentes. |
| `D1_DATABASE_ID` | UUID desse mesmo D1. |
| `INTEGRA_API_ORIGIN` | Origem HTTPS do FastAPI, por exemplo `https://atlas-ihp-api.onrender.com`. Sem caminho ou query. |
| `SERVICE_TOKEN` | Secret do Worker. Use o mesmo valor de `INTEGRA_API_TOKEN` no backend. |
| `RENDER_DEPLOY_HOOK_URL` | Opcional. URL de Deploy Hook do serviço Render, copiada das configurações do serviço. Sem hook, publique o backend antes de rodar o pipeline. |
| `CF_ACCESS_CLIENT_ID` | ID de um service token para o smoke, exigido quando o domínio estiver protegido pelo Cloudflare Access. |
| `CF_ACCESS_CLIENT_SECRET` | Secret correspondente do Cloudflare Access. |

Os dois Secrets de Access são usados em conjunto. O pipeline gera um TOML ignorado pelo Git e fornece `SERVICE_TOKEN` ao Wrangler em arquivo temporário de permissões restritas. O token não entra no TOML nem no build do cliente.

### Secret no Render

Cadastre **`INTEGRA_API_TOKEN`** no serviço web do Blueprint, com o mesmo valor de `SERVICE_TOKEN`. O Blueprint vincula **`INTEGRA_DATABASE_URL`** ao banco PostgreSQL e define **`INTEGRA_METABASE_ENABLED=false`**. A plataforma fornece `PORT`.

No Railway, use o mesmo Dockerfile, provisione PostgreSQL 17 e defina `INTEGRA_DATABASE_URL` como referência à conexão privada do serviço de banco, `INTEGRA_API_TOKEN` como Secret e `INTEGRA_METABASE_ENABLED=false`. Configure `/api/v1/health` como health check. O hook opcional do workflow é exclusivo do Render e pode ficar ausente no Railway.

## Smoke local ou no CI

```bash
scripts/smoke_prod.sh
```

Para testar outro ambiente, defina `ATLAS_SMOKE_ORIGIN`. Para ambiente privado, injete as duas credenciais de Access no ambiente do shell. Injetar `SERVICE_TOKEN` permite conferir também o valor do Secret no bundle baixado, além de seu nome. O smoke espera HTTP 200, headers de segurança e dados efetivamente servidos pelo backend. Durante indisponibilidade do FastAPI, IFPB, ranking e UFPB continuam lendo a base documental do seed, identificada por `X-Atlas-Data-Mode: referencia-documental`. A busca local e os módulos do D1 continuam operacionais. A consulta ao vivo do Integra informa indisponibilidade no próprio diálogo. O smoke rejeita o modo de referência e tenta novamente até o prazo configurado.

`ATLAS_SMOKE_ATTEMPTS` e `ATLAS_SMOKE_DELAY` ajustam o número de tentativas e o intervalo em segundos. Para backup, restauração e publicação manual, consulte [Publicação do Atlas](PUBLICACAO_ATLAS.md).

## Verificação realizada

O build Docker iniciou como usuário sem privilégios, migrou um PostgreSQL 17 limpo e respondeu HTTP 200 em saúde e ranking. Passaram 12 testes Python, 13 cenários Chromium e o smoke local através do Worker compilado com FastAPI real. O cenário sem backend verificou a leitura de referência e o retorno 503 na saúde. A reaplicação da migração inicial D1 preservou a revisão e os registros. O `actionlint`, a leitura do Blueprint Render e o `wrangler deploy --dry-run` com um Secret descartável também passaram. No ambiente de teste, o build usou a CA do proxy como segredo temporário de compilação, sem incorporá-la à imagem.
