"""Materializa a configuração de deploy sem gravar o token no TOML."""
import json
import os
import re
import tomllib
from pathlib import Path
from urllib.parse import urlsplit
from uuid import UUID

root = Path(__file__).resolve().parent.parent
database = os.environ["D1_DATABASE_NAME"]
if not re.fullmatch(r"[A-Za-z0-9_-]{1,128}", database):
    raise SystemExit("D1_DATABASE_NAME inválido")
identifier = str(UUID(os.environ["D1_DATABASE_ID"]))
origin = os.environ["INTEGRA_API_ORIGIN"].rstrip("/")
parsed = urlsplit(origin)
if (parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password
        or parsed.path or parsed.query or parsed.fragment or not re.fullmatch(r"https://[A-Za-z0-9.-]+(?::\d+)?", origin)):
    raise SystemExit("INTEGRA_API_ORIGIN deve ser uma origem HTTPS")
replacements = {
    '"SUBSTITUA_PELO_NOME_DO_D1"': json.dumps(database),
    '"SUBSTITUA_PELO_UUID_DO_D1"': json.dumps(identifier),
    '"https://SUBSTITUA_PELA_ORIGEM_FASTAPI"': json.dumps(origin),
}
config = (root / "wrangler.production.example.toml").read_text()
for placeholder, value in replacements.items():
    if config.count(placeholder) != 1:
        raise SystemExit(f"Marcador inválido: {placeholder}")
    config = config.replace(placeholder, value)
tomllib.loads(config)
(root / "wrangler.production.toml").write_text(config)
