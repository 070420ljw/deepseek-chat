from typing import Literal

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    session_id: str
    message: str = Field(min_length=1, max_length=8000)
    model: Literal["deepseek-flash", "deepseek-v4-pro"] = "deepseek-flash"
    enable_thinking: bool = False
    enable_web_search: bool = False