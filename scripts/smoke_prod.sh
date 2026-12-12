#!/usr/bin/env bash
set -euo pipefail

origin="${ATLAS_SMOKE_ORIGIN:-https://atlas.horizontepublico.org}"
origin="${origin%/}"
attempts="${ATLAS_SMOKE_ATTEMPTS:-30}"
delay="${ATLAS_SMOKE_DELAY:-10}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
chmod 700 "$work"
headers=()
if [[ -n "${CF_ACCESS_CLIENT_ID:-}" || -n "${CF_ACCESS_CLIENT_SECRET:-}" ]]; then
  : "${CF_ACCESS_CLIENT_ID:?Cloudflare Access exige o ID e o Secret}"
  : "${CF_ACCESS_CLIENT_SECRET:?Cloudflare Access exige o ID e o Secret}"
  umask 077
  printf 'CF-Access-Client-Id: %s\nCF-Access-Client-Secret: %s\n' "$CF_ACCESS_CLIENT_ID" "$CF_ACCESS_CLIENT_SECRET" >"$work/access"
  headers+=(--header "@$work/access")
fi

fetch(){
  local path="$1" file="$2" status
  status="$(curl --silent --show-error --connect-timeout 5 --max-time 15 "${headers[@]}" \
    --dump-header "$work/$file.headers" --output "$work/$file" --write-out '%{http_code}' "$origin$path")" || return 1
  [[ "$status" == 200 ]] || { printf '%s respondeu HTTP %s\n' "$path" "$status" >&2; return 1; }
}

check(){
  fetch / index && fetch /atlas.js client && fetch /api/v1/health health &&
    fetch '/api/v1/educacao/epct/ranking?limite=5&ordem=desc&uo=26417' ranking || return 1
  python3 - "$work" <<'PY'
import json
import os
import sys
from pathlib import Path

root = Path(sys.argv[1])
for name in ("index", "client", "health", "ranking"):
    headers = {}
    for line in (root / (name + ".headers")).read_text().splitlines():
        key, separator, value = line.partition(":")
        if separator:
            headers[key.lower()] = value.strip()
    expected = {"x-content-type-options": "nosniff",
                "referrer-policy": "strict-origin-when-cross-origin",
                "x-frame-options": "DENY"}
    for key, value in expected.items():
        if headers.get(key, "").lower() != value.lower():
            raise SystemExit(f"{name}: header {key} ausente ou inválido")
    if name == "ranking" and "x-atlas-data-mode" in headers:
        raise SystemExit("Ranking ainda em modo de referência documental")

client = (root / "client").read_bytes()
secret = os.getenv("SERVICE_TOKEN", "")
if b"SERVICE_TOKEN" in client or (secret and secret.encode() in client):
    raise SystemExit("Identificador ou valor do Secret presente no cliente")
if b"Atlas" not in (root / "index").read_bytes() or b"fontes" not in client:
    raise SystemExit("O domínio não serviu os arquivos esperados do Atlas")
health = json.loads((root / "health").read_text())
if health.get("status") != "ok" or health.get("postgresql") != "disponivel":
    raise SystemExit("PostgreSQL indisponível")
ranking = json.loads((root / "ranking").read_text())
uos = {item.get("uo_codigo") for item in ranking.get("dados", [])}
if "26417" not in uos or "26240" in uos:
    raise SystemExit("Ranking sem IFPB ou com UFPB misturada à EPCT")
PY
}

for ((i=1; i<=attempts; i++)); do
  if check; then
    printf 'Smoke aprovado em %s\n' "$origin"
    exit 0
  fi
  if ((i < attempts)); then sleep "$delay"; fi
done
printf 'Smoke falhou em %s após %s tentativas\n' "$origin" "$attempts" >&2
exit 1
