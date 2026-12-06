from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
from pwdlib import PasswordHash

from .config import get_settings

ALGORITHM = "HS256"
password_hash = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, encoded: str) -> bool:
    return password_hash.verify(password, encoded)


def create_access_token(subject: str) -> tuple[str, int]:
    settings = get_settings()
    minutes = settings.access_token_minutes
    expires = datetime.now(timezone.utc) + timedelta(minutes=minutes)
    token = jwt.encode({"sub": subject, "exp": expires}, settings.jwt_secret, algorithm=ALGORITHM)
    return token, minutes * 60


def decode_access_token(token: str) -> str:
    try:
        subject = jwt.decode(token, get_settings().jwt_secret, algorithms=[ALGORITHM]).get("sub")
    except JWTError as exc:
        raise ValueError("Invalid or expired access token") from exc
    if not isinstance(subject, str) or not subject:
        raise ValueError("Invalid access token subject")
    return subject
