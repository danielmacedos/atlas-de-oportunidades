FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY integra/requirements.txt ./requirements.txt
RUN --mount=type=secret,id=atlas_pip_ca \
    if [ -f /run/secrets/atlas_pip_ca ]; then export PIP_CERT=/run/secrets/atlas_pip_ca; fi \
    && pip install --no-cache-dir -r requirements.txt \
    && groupadd --system atlas && useradd --system --gid atlas atlas
COPY --chown=atlas:atlas integra ./integra
COPY --chown=atlas:atlas epct ./epct
COPY --chown=atlas:atlas scripts/start_api.sh ./scripts/start_api.sh
USER atlas
EXPOSE 8000
CMD ["/bin/sh", "scripts/start_api.sh"]
