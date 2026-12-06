from datetime import datetime

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from .db import get_db
from .models import User, utcnow
from .security import create_access_token, decode_access_token, hash_password, verify_password

bearer = HTTPBearer(auto_error=False)


def get_current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> User:
    if not credentials:
        raise HTTPException(401, "Authentication required", headers={"WWW-Authenticate": "Bearer"})
    try:
        user_id = decode_access_token(credentials.credentials)
    except ValueError as exc:
        raise HTTPException(401, str(exc)) from exc
    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(401, "Account is unavailable")
    return user


def require_roles(*roles: str):
    def dependency(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(403, "Role is not authorized for this operation")
        return user
    return dependency


def create_user(db: Session, *, name: str, email: str, username: str, role: str, password: str, department: str, assigned_lab_id: str | None = None) -> User:
    if role == "Lab Technician" and not assigned_lab_id:
        raise HTTPException(422, "Lab Technician must be assigned to exactly one laboratory")
    if role != "Lab Technician" and assigned_lab_id:
        raise HTTPException(422, "Only Lab Technicians may have an assigned laboratory")
    if db.scalar(select(User.id).where((User.email == email.lower()) | (User.username == username)).limit(1)):
        raise HTTPException(409, "Email or username already exists")
    user = User(id=f"USR-{int(datetime.now().timestamp() * 1000)}", name=name.strip(), email=email.strip().lower(), username=username.strip(), role=role, department=department.strip(), assigned_lab_id=assigned_lab_id, password_hash=hash_password(password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate(db: Session, identifier: str, password: str, role: str | None = None) -> User | None:
    key = identifier.strip().lower()
    query = select(User).where((User.email == key) | (User.username == key), User.is_active.is_(True))
    if role:
        query = query.where(User.role == role)
    user = db.scalar(query)
    return user if user and verify_password(password, user.password_hash) else None


def token_for(user: User) -> dict:
    token, seconds = create_access_token(user.id)
    from .schemas import TokenOut
    from .serializers import user_record
    return TokenOut(accessToken=token, expiresIn=seconds, user=user_record(user)).model_dump()
