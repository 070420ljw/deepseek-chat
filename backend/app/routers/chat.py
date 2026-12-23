from fastapi import APIRouter, Depends
from sse_starlette.sse import EventSourceResponse

from app.models.user import User
from app.schemas.chat import ChatRequest
from app.security import get_current_user
from app.services.chat_service import chat_stream

router = APIRouter(prefix="/api/v1", tags=["chat"])


@router.post("/chat")
async def chat(req: ChatRequest, user: User = Depends(get_current_user)):
    return EventSourceResponse(chat_stream(req, user.id), media_type="text/event-stream")