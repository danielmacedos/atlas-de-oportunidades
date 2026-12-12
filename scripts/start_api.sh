#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
: "${INTEGRA_DATABASE_URL:?Configure a conexão PostgreSQL}"
: "${INTEGRA_API_TOKEN:?Configure o token do serviço}"
export INTEGRA_METABASE_ENABLED=false
python -m epct.seed
exec uvicorn integra.api:app --host 0.0.0.0 --port "${PORT:-8000}"
