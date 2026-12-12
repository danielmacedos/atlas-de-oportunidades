"""Persistência e migrações do serviço Integra."""
import os
from pathlib import Path

import psycopg
from psycopg.rows import dict_row


def connect(**kwargs):
    return psycopg.connect(os.environ["INTEGRA_DATABASE_URL"], row_factory=dict_row, **kwargs)


def migrate():
    with connect() as db:
        db.execute("SELECT pg_advisory_xact_lock(26417001)")
        db.execute("CREATE TABLE IF NOT EXISTS integra_migrations (arquivo text PRIMARY KEY)")
        for migration in sorted(Path(__file__).with_name("migrations").glob("*.sql")):
            if db.execute("SELECT 1 FROM integra_migrations WHERE arquivo=%s", (migration.name,)).fetchone():
                continue
            db.execute(migration.read_text())
            db.execute("INSERT INTO integra_migrations VALUES (%s)", (migration.name,))
        db.execute("""
            INSERT INTO integra_instituicoes (sigla,uo_codigo,uf,regiao,base_url,modo_coleta)
            VALUES ('IFPB','26417','PB','Nordeste','https://integra.ifpb.edu.br','publico')
            ON CONFLICT (uo_codigo) DO NOTHING
        """)


if __name__ == "__main__":
    from dotenv import load_dotenv

    load_dotenv()
    migrate()
