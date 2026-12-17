from datetime import date
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class TaskResponse(BaseModel):
    id: int
    title: str
    description: str | None
    created: date
    completed: bool

    model_config = ConfigDict(from_attributes=True)


class TaskRequest(BaseModel):
    title: str = Field(min_length=1, max_length=50)
    description: Optional[str] = Field(None, max_length=255)  # noqa
    completed: bool = Field(default=False)
