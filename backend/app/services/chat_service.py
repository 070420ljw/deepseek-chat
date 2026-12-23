"""SSE 对话编排：持久化 → 联网搜索 → DeepSeek 流式 → 落库。"""
import asyncio
import json
from collections.abc import AsyncIterator
from datetime import datetime, timezone

from sqlalchemy import select

from app.config import settings
from app.database import SessionLocal
from app.models.message import Message
from app.models.session import ChatSession
from app.schemas.chat import ChatRequest
from app.services.deepseek_client import DeepSeekError, stream_chat
from app.services.web_search import tavily_search

SYSTEM_PROMPT = (
    "你是 DeepSeek 智能助手，请用简体中文回答（除非用户要求其他语言）。"
    "回答使用 Markdown 格式：代码块标注语言，适当使用标题、列表和表格。"
)


def _sse(event: str, data: dict) -> dict:
    return {"event": event, "data": json.dumps(data, ensure_ascii=False)}


def _utcnow() -> datetime:
    """统一 UTC naive 时间，与 MySQL 容器 CURRENT_TIMESTAMP 保持一致。"""
    return datetime.now(timezone.utc).replace(tzinfo=None)


async def chat_stream(req: ChatRequest, user_id: int) -> AsyncIterator[dict]:
    db = SessionLocal()
    try:
        session = db.get(ChatSession, req.session_id)
        if session is None or session.is_deleted or session.user_id != user_id:
            yield _sse("error", {"code": "NOT_FOUND", "message": "会话不存在"})
            return

        # 1. 持久化用户消息；首条消息自动生成标题
        user_msg = Message(session_id=session.id, role="user", content=req.message)
        db.add(user_msg)
        if session.title == "新会话":
            session.title = req.message.strip().replace("\n", " ")[:30] or "新会话"
        session.model = req.model
        session.updated_at = _utcnow()
        db.commit()

        # 2. 联网搜索（可选）
        refs: list[dict] = []
        if req.enable_web_search:
            yield _sse("message", {"type": "search_start"})
            try:
                refs = await tavily_search(req.message)
            except Exception as exc:
                yield _sse("message", {"type": "search_error", "message": f"联网搜索失败：{type(exc).__name__}"})
            yield _sse("message", {"type": "web_search", "results": refs})

        # 3. 组装上下文（最近 N 条）
        history = db.scalars(
            select(Message)
            .where(Message.session_id == session.id, Message.is_deleted == False)  # noqa: E712
            .order_by(Message.created_at.desc())
            .limit(settings.MAX_CONTEXT_MESSAGES)
        ).all()
        history = list(reversed(history))
        system = SYSTEM_PROMPT
        if refs:
            sources = "\n\n".join(
                f"[{i + 1}] {r['title']}\n链接：{r['url']}\n摘要：{r['text']}" for i, r in enumerate(refs)
            )
            system += (
                "\n\n以下是针对用户问题实时联网搜索得到的资料，请优先依据资料回答，"
                "并在引用处用 [1]、[2] 等标注来源编号：\n\n" + sources
            )
        messages = [{"role": "system", "content": system}] + [
            {"role": m.role, "content": m.content} for m in history if m.role in ("user", "assistant")
        ]

        # 4. 流式调用 DeepSeek
        thinking_parts: list[str] = []
        content_parts: list[str] = []
        usage: dict | None = None
        try:
            async for kind, text in stream_chat(messages, req.model, req.enable_thinking):
                if kind == "thinking":
                    thinking_parts.append(text)
                    yield _sse("message", {"type": "thinking", "content": text})
                elif kind == "token":
                    content_parts.append(text)
                    yield _sse("message", {"type": "token", "content": text})
                elif kind == "usage":
                    usage = json.loads(text)
        except asyncio.CancelledError:
            # 客户端断开/停止生成：保存已生成的部分再退出
            if content_parts:
                db.add(Message(
                    session_id=session.id, role="assistant",
                    content="".join(content_parts),
                    thinking_content="".join(thinking_parts) or None,
                    web_references=refs or None,
                ))
                session.updated_at = _utcnow()
                db.commit()
            raise
        except DeepSeekError as exc:
            # 出错也保存已生成的部分，避免内容丢失
            if content_parts:
                db.add(Message(
                    session_id=session.id, role="assistant",
                    content="".join(content_parts),
                    thinking_content="".join(thinking_parts) or None,
                    web_references=refs or None,
                ))
                db.commit()
            yield _sse("error", {"code": str(exc.status_code), "message": exc.message})
            return

        # 5. 持久化 AI 回复
        assistant_msg = Message(
            session_id=session.id,
            role="assistant",
            content="".join(content_parts),
            thinking_content="".join(thinking_parts) or None,
            web_references=refs or None,
            token_usage=usage,
        )
        db.add(assistant_msg)
        session.updated_at = _utcnow()
        db.commit()
        yield _sse("done", {"message_id": assistant_msg.id, "title": session.title, "usage": usage})
    finally:
        db.close()