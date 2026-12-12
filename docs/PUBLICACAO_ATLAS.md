# Publicação do Atlas IHP

Destino de produção: `https://atlas.horizontepublico.org`. O Atlas usa um Worker JavaScript, o D1 privado vinculado como `DB` e um FastAPI HTTPS que atende Integra e Educação/EPCT com PostgreSQL. O Cloudflare Access deve proteger o domínio e todos os caminhos, incluindo `/api/atlas`. O cabeçalho “Acesso privado” na interface é informativo. O modelo Wrangler desativa os endereços públicos alternativos do Worker.

## Pré-requisitos

- Identifique a conta Cloudflare e o D1 que contém os registros existentes. Se o D1 gerenciado pelo Sites estiver em outra conta, exporte e restaure o banco em uma instância autorizada e confirme a revisão e as coleções antes de mudar o tráfego. Use o banco já existente se ele estiver acessível na conta de destino.
- Valide a zona `horizontepublico.org`, a disponibilidade do hostname e a política do Cloudflare Access. Libere apenas o público autorizado. Confirme com uma sessão sem autenticação que o domínio não entrega `/api/atlas`.
- Disponibilize o FastAPI em HTTPS com o PostgreSQL e execute `python -m epct.seed` com o banco alvo. Use [o manual do Integra](PORTAL_INTEGRA.md) e [o relatório EPCT](FASE_4_EPCT.md) para a carga e conferência.
- Faça uma cópia restrita do D1 antes de publicar. Use `npx wrangler d1 export DB --remote --config wrangler.production.toml --output /caminho/privado/atlas-antes-do-deploy.sql` depois de preencher a configuração. A migração SQL inicial só se aplica a um banco vazio. Para um D1 populado, preserve a tabela e o histórico de migração existentes.

## Configuração

| Local | Nome | Valor |
|---|---|---|
| Worker · variável | `ALLOWED_ORIGINS` | `https://atlas.horizontepublico.org`. Separe origens adicionais por vírgula. |
| Worker · variável | `INTEGRA_API_ORIGIN` | Origem HTTPS do FastAPI, sem caminho ou query. |
| Worker · Secret | `SERVICE_TOKEN` | O mesmo segredo de autenticação do FastAPI. Inserir interativamente no Wrangler ou pelo gerenciador de secrets. |
| Worker · vínculo D1 | `DB` | UUID e nome do banco que contém a tabela `atlas`. |
| Servidor FastAPI · segredo | `INTEGRA_API_TOKEN` | Mesmo valor de `SERVICE_TOKEN`. |
| Servidor FastAPI · segredo | `INTEGRA_DATABASE_URL` | Conexão ao PostgreSQL. |
| Servidor Integra · variável | `INTEGRA_METABASE_ENABLED` | `false`. O modo público permanece operacional. |

Em desenvolvimento, adicione a origem HTTPS exata do preview à lista. Para HTTP de loopback, use `INTEGRA_ALLOW_LOOPBACK=1` e adicione a origem exata com a porta, por exemplo `http://localhost:3000`. Preserve ambos fora das configurações de produção, exceto a origem HTTPS de homologação explicitamente autorizada. Escritas de registros e matches continuam restritas à mesma origem, mesmo quando consultas entre origens estão habilitadas.

## Comandos do Worker

Execute na raiz do repositório. Substitua no arquivo de configuração o nome e UUID do D1 e a origem real do FastAPI. Mantenha o arquivo local fora de Git.

```bash
cp wrangler.production.example.toml wrangler.production.toml
${EDITOR:-vi} wrangler.production.toml
npm run build
npx --yes wrangler@4 login
npx --yes wrangler@4 deploy --dry-run --config wrangler.production.toml
npx --yes wrangler@4 secret put SERVICE_TOKEN --config wrangler.production.toml
npx --yes wrangler@4 deploy --config wrangler.production.toml
curl -sSI https://atlas.horizontepublico.org/
```

Caso o Wrangler solicite a criação do Worker ao cadastrar o Secret pela primeira vez, use o nome previsto no arquivo. Preserve a política de acesso durante a configuração. Após a publicação, valide uma sessão autorizada, os headers `X-Content-Type-Options`, `Referrer-Policy` e `X-Frame-Options`, a revisão atual do D1, um ativo do Integra e as páginas do IFPB e da UFPB. O Worker recusa embedding por iframe. Abra o preview diretamente.

Use `npx --yes wrangler@4 deployments list --config wrangler.production.toml` para identificar o histórico e `npx --yes wrangler@4 rollback ID_DA_VERSAO --config wrangler.production.toml` para restaurar o código quando houver uma versão anterior no mesmo Worker. A restauração de D1 é uma operação separada.

## Resultado de homologação local

Passaram 10 testes Python, incluindo as verificações com PostgreSQL, e 12 testes Chromium, incluindo a regressão das 11 telas originais, Conect/Integra e EPCT. As verificações novas exercitaram busca por ação, emenda e ativo, seletor de contexto, janelas de prazo, chips, CORS, headers e ausência do Secret no JavaScript servido. O Wrangler validou o pacote com `deploy --dry-run` e valores de exemplo para D1 e FastAPI. O teste de empacotamento não configura domínio, banco ou segredos de produção.
