# Estágio de compilação (Builder)
FROM python:3.15-slim-trixie AS builder

# Otimizações do uv para cache do BuildKit e tempo de boot
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy

WORKDIR /app

# Instala o uv
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

# Dependências necessárias apenas para compilação
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
    gcc \
    python3-dev \
    libpq-dev && \
    rm -rf /var/lib/apt/lists/*

# Instala as dependências de produção sem precisar copiar lockfiles para a camada
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    --mount=type=bind,source=pyproject.toml,target=pyproject.toml \
    uv sync --no-dev --frozen --no-install-project

# Estágio final
FROM python:3.15-slim-trixie

ENV PYTHONUNBUFFERED=1 \
    PATH="/app/.venv/bin:$PATH"

WORKDIR /app

# Biblioteca necessária em runtime para PostgreSQL
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
    libpq5 && \
    rm -rf /var/lib/apt/lists/*

# Copia o ambiente virtual criado pelo uv
COPY --from=builder /app/.venv /app/.venv

# Copia código da aplicação
COPY . .

EXPOSE 8000

# Inicia a API
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]