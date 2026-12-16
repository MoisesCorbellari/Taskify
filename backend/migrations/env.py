import asyncio
import os
from logging.config import fileConfig

from alembic import context
from dotenv import load_dotenv
from sqlalchemy import pool
from sqlalchemy.engine import Connection, make_url
from sqlalchemy.ext.asyncio import async_engine_from_config

from app.models.task_model import (
    Task,  # noqa: F401 - necessário para a autogeração do Alembic
)
from shared.database import Base

# config de ambiente
load_dotenv()

database_url = os.getenv("DATABASE_URL")

if not database_url:
    raise ValueError("A variável de ambiente DATABASE_URL não foi definida!")

# config da url do db
url = make_url(database_url)

if url.drivername == "postgresql":
    url = url.set(drivername="postgresql+asyncpg")

# remove parâmetros incompatíveis com asyncpg.
query = dict(url.query)
query.pop("sslmode", None)
query.pop("channel_binding", None)

url = url.set(query=query)

# config do alembic
config = context.config
config.set_main_option(
    "sqlalchemy.url",
    url.render_as_string(hide_password=False).replace("%", "%%"),
)

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# metadados do modelo para geração automática
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    # executa migrações sem criar uma conexão com o banco de dados.

    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    # configura e executa migrações usando uma conexão síncrona.
    context.configure(connection=connection, target_metadata=target_metadata)

    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    # cria um mecanismo assíncrono e executa as migrações.

    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
        connect_args={
            "prepared_statement_cache_size": 0,
            "server_settings": {
                "timezone": "America/Sao_Paulo",
            },
        },
    )
    try:
        async with connectable.connect() as connection:
            await connection.run_sync(do_run_migrations)
    finally:
        await connectable.dispose()


def run_migrations_online() -> None:
    # executa migrações usando uma conexão de banco de dados assíncrona.

    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
