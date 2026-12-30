import os

from dotenv import load_dotenv
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import (  # teste
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.ext.declarative import declarative_base

load_dotenv()

database_url = os.getenv("DATABASE_URL")
if not database_url:
    raise ValueError("A variável de ambiente DATABASE_URL não foi definida!")

url = make_url(database_url)
if url.drivername in {"postgres", "postgresql"}:
    url = url.set(drivername="postgresql+asyncpg")

query = dict(url.query)
query.pop("sslmode", None)
query.pop("channel_binding", None)
url = url.set(query=query)

engine = create_async_engine(
    url,
    # Tamanho base de conexões mantidas abertas por worker
    pool_size=5,
    # Conexões extras temporárias permitidas em picos de tráfego
    max_overflow=10,
    # Tempo máximo (segundos) esperando uma conexão livre antes de dar erro
    pool_timeout=30,
    # Recicla conexões a cada 30 min (evita corte silencioso de firewall/cloud)
    pool_recycle=1800,
    # Testa se a conexão está viva antes de entregar para a rota (essencial em Docker/Cloud)
    pool_pre_ping=True,
)
AsyncSessionLocal = async_sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)

Base = declarative_base()
