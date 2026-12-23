from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class SessionCreate(BaseModel):
    title: str | None = Field(default=None, max_length=100)
    model: Literal["deepseek-flash", "deepseek-v4-pro"] = "deepseek-flash"


class SessionRename(BaseModel):
    title: str = Field(min_length=1, max_length=100)


class SessionOut(BaseModel):
    id: str
    title: str
    model: str
    created_at: datetime
    updated_at: datetime
    message_count: int = 0

    model_config = {"from_attributes": True}


class MessageOut(BaseModel):
    id: str
    role: str
    content: str
    thinking_content: str | None = None
    web_references: list | None = None
    token_usage: dict | None = None
    created_at: datetime

    model_config = {"from_attributes": True}