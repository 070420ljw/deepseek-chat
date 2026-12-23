"""注册 / 登录 / 锁定逻辑。"""
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from app.security import create_access_token, create_refresh_token, hash_password, verify_password

MAX_FAIL = 5
LOCK_MINUTES = 15


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def register(db: Session, req: RegisterRequest) -> TokenResponse:
    exists = db.scalar(select(User).where(User.username == req.username))
    if exists:
        raise HTTPException(status_code=409, detail="用户名已被注册")
    user = User(username=req.username, password_hash=hash_password(req.password), email=req.email)
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenResponse(access_token=create_access_token(user.id), refresh_token=create_refresh_token(user.id))


def login(db: Session, req: LoginRequest) -> TokenResponse:
    user = db.scalar(select(User).where(User.username == req.username))
    if user is None:
        raise HTTPException(status_code=401, detail="用户名或密码错误")
    now = _utcnow()
    if user.locked_until and user.locked_until > now:
        remain = int((user.locked_until - now).total_seconds() // 60) + 1
        raise HTTPException(status_code=423, detail=f"失败次数过多，账户已锁定，请 {remain} 分钟后重试")
    if not verify_password(req.password, user.password_hash):
        user.login_fail_count = (user.login_fail_count or 0) + 1
        if user.login_fail_count >= MAX_FAIL:
            user.locked_until = now + timedelta(minutes=LOCK_MINUTES)
            user.login_fail_count = 0
        db.commit()
        raise HTTPException(status_code=401, detail="用户名或密码错误")
    user.login_fail_count = 0
    user.locked_until = None
    user.last_login_at = now
    db.commit()
    return TokenResponse(access_token=create_access_token(user.id), refresh_token=create_refresh_token(user.id))