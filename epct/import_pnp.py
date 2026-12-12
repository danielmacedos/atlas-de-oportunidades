"""Importa recortes normalizados do extrato oficial PNP, por códigos de UO e campus."""
import argparse
import csv
from datetime import date
from decimal import Decimal
from typing import Annotated

from dotenv import load_dotenv
from pydantic import BaseModel, Field, HttpUrl, StringConstraints, field_validator

from integra.db import connect

Code = Annotated[str, StringConstraints(pattern=r"^[0-9]{5}$")]


class Enrollment(BaseModel):
    uo_codigo: Code
    exercicio: int = Field(ge=2000, le=2100)
    nivel_modalidade: str = Field(min_length=1, max_length=120)
    matriculas_totais: int | None = Field(default=None, ge=0)
    matriculas_equivalentes: Decimal | None = Field(default=None, ge=0, max_digits=16, decimal_places=4)

    @field_validator("matriculas_totais", "matriculas_equivalentes", mode="before")
    @classmethod
    def nullable(cls, value):
        return None if value == "" else value


class Campus(BaseModel):
    uo_codigo: Code
    codigo_campus: str = Field(min_length=1, max_length=100)
    nome: str = Field(min_length=1, max_length=200)


def import_records(db, mode, records, source, reference):
    seen = set()
    for record in records:
        key = tuple(record.model_dump().values())[:3 if mode == "matriculas" else 2]
        if key in seen:
            raise ValueError(f"Chave repetida no extrato: {key}")
        seen.add(key)
        params = (*record.model_dump().values(), source, reference)
        if mode == "matriculas":
            db.execute("""INSERT INTO epct_matriculas_pnp
                (uo_codigo,exercicio,nivel_modalidade,matriculas_totais,matriculas_equivalentes,
                 fonte_primaria,url_origem,data_referencia,estado_validacao)
                VALUES (%s,%s,%s,%s,%s,'MEC · Plataforma Nilo Peçanha',%s,%s,'validado')
                ON CONFLICT (uo_codigo,exercicio,nivel_modalidade) DO UPDATE SET
                matriculas_totais=EXCLUDED.matriculas_totais,matriculas_equivalentes=EXCLUDED.matriculas_equivalentes,
                url_origem=EXCLUDED.url_origem,data_referencia=EXCLUDED.data_referencia,estado_validacao='validado'""", params)
        else:
            db.execute("""INSERT INTO epct_campi
                (uo_codigo,codigo_campus,nome,fonte_primaria,url_origem,data_referencia,estado_validacao)
                VALUES (%s,%s,%s,'MEC · Plataforma Nilo Peçanha',%s,%s,'validado')
                ON CONFLICT (uo_codigo,codigo_campus) DO UPDATE SET nome=EXCLUDED.nome,
                url_origem=EXCLUDED.url_origem,data_referencia=EXCLUDED.data_referencia,estado_validacao='validado'""", params)
    return len(seen)


if __name__ == "__main__":
    load_dotenv()
    parser = argparse.ArgumentParser()
    parser.add_argument("modo", choices=["matriculas", "campi"])
    parser.add_argument("arquivo")
    parser.add_argument("--fonte", required=True, type=HttpUrl)
    parser.add_argument("--data-referencia", required=True, type=date.fromisoformat)
    args = parser.parse_args()
    if args.fonte.scheme != "https" or not (args.fonte.host in {"gov.br","mec.gov.br"}
                                              or args.fonte.host.endswith((".gov.br",".mec.gov.br"))):
        parser.error("Informe a URL HTTPS oficial do extrato")
    schema = Enrollment if args.modo == "matriculas" else Campus
    with open(args.arquivo, newline="", encoding="utf-8-sig") as stream, connect() as db:
        count = import_records(db, args.modo, (schema.model_validate(row) for row in csv.DictReader(stream)),
                               str(args.fonte), args.data_referencia)
    print(f"{count} registros importados")
