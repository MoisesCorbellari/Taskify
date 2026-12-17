import os

from dotenv import load_dotenv
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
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

engine = create_async_engine(url, pool_pre_ping=True)
AsyncSessionLocal = async_sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()
