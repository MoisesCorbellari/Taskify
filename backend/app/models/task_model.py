from sqlalchemy import Boolean, Column, Date, Integer, String, Text

from shared.database import Base
from shared.timezone import data_atual_sao_paulo as date


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, autoincrement=True)

    title = Column(String(255), nullable=False)

    description = Column(Text, nullable=True)

    created = Column(Date, nullable=False, default=date)

    completed = Column(Boolean, nullable=False, default=False)
