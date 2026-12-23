"""会话 CRUD（软删除）。"""
from fastapi import HTTPException
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.models.message import Message
from app.models.session import ChatSession
from app.schemas.session import SessionCreate, SessionOut


def get_owned_session(db: Session, session_id: str, user_id: int) -> ChatSession:
    session = db.get(ChatSession, session_id)
    if session is None or session.is_deleted or session.user_id != user_id:
        raise HTTPException(status_code=404, detail="会话不存在")
    return session


def list_sessions(db: Session, user_id: int, limit: int = 20, offset: int = 0) -> list[SessionOut]:
    rows = db.scalars(
        select(ChatSession)
        .where(ChatSession.user_id == user_id, ChatSession.is_deleted == False)  # noqa: E712
        .order_by(ChatSession.updated_at.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    counts = dict(
        db.execute(
            select(Message.session_id, func.count(Message.id))
            .where(Message.session_id.in_([s.id for s in rows]), Message.is_deleted == False)  # noqa: E712
            .group_by(Message.session_id)
        ).all()
    ) if rows else {}
    result = []
    for s in rows:
        out = SessionOut.model_validate(s)
        out.message_count = counts.get(s.id, 0)
        result.append(out)
    return result


def create_session(db: Session, user_id: int, req: SessionCreate) -> ChatSession:
    session = ChatSession(user_id=user_id, title=req.title or "新会话", model=req.model)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def rename_session(db: Session, session_id: str, user_id: int, title: str) -> ChatSession:
    session = get_owned_session(db, session_id, user_id)
    session.title = title.strip()
    db.commit()
    db.refresh(session)
    return session


def delete_session(db: Session, session_id: str, user_id: int) -> None:
    session = get_owned_session(db, session_id, user_id)
    session.is_deleted = True
    db.execute(
        update(Message).where(Message.session_id == session_id).values(is_deleted=True)
    )
    db.commit()


def list_messages(db: Session, session_id: str, user_id: int) -> list[Message]:
    get_owned_session(db, session_id, user_id)
    return db.scalars(
        select(Message)
        .where(Message.session_id == session_id, Message.is_deleted == False)  # noqa: E712
        .order_by(Message.created_at.asc())
    ).all()