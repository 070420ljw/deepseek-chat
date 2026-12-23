from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.session import MessageOut, SessionCreate, SessionOut, SessionRename
from app.security import get_current_user
from app.services import session_service

router = APIRouter(prefix="/api/v1/sessions", tags=["sessions"])


def ok(data):
    return {"code": 200, "message": "success", "data": data}


@router.get("")
def list_sessions(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = session_service.list_sessions(db, user.id, limit, offset)
    return ok([i.model_dump(mode="json") for i in items])


@router.post("")
def create_session(
    req: SessionCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = session_service.create_session(db, user.id, req)
    return ok(SessionOut.model_validate(session).model_dump(mode="json"))


@router.get("/{session_id}")
def get_session(
    session_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = session_service.get_owned_session(db, session_id, user.id)
    return ok(SessionOut.model_validate(session).model_dump(mode="json"))


@router.put("/{session_id}")
def rename_session(
    session_id: str,
    req: SessionRename,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = session_service.rename_session(db, session_id, user.id, req.title)
    return ok(SessionOut.model_validate(session).model_dump(mode="json"))


@router.delete("/{session_id}")
def delete_session(
    session_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session_service.delete_session(db, session_id, user.id)
    return ok(None)


@router.get("/{session_id}/messages")
def list_messages(
    session_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    messages = session_service.list_messages(db, session_id, user.id)
    return ok([MessageOut.model_validate(m).model_dump(mode="json") for m in messages])