from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.auth import LoginRequest, RefreshRequest, RegisterRequest, UserOut
from app.security import create_access_token, create_refresh_token, decode_token, get_current_user
from app.services import auth_service

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def ok(data):
    return {"code": 200, "message": "success", "data": data}


@router.post("/register")
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    tokens = auth_service.register(db, req)
    return ok(tokens.model_dump())


@router.post("/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    tokens = auth_service.login(db, req)
    return ok(tokens.model_dump())


@router.post("/refresh")
def refresh(req: RefreshRequest):
    user_id = decode_token(req.refresh_token, "refresh")
    return ok({
        "access_token": create_access_token(user_id),
        "refresh_token": create_refresh_token(user_id),
        "token_type": "bearer",
    })


@router.get("/me")
def me(user: User = Depends(get_current_user)):
    return ok(UserOut.model_validate(user).model_dump(mode="json"))