from collections.abc import Generator

from sqlalchemy import create_engine, event, inspect, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import get_settings


class Base(DeclarativeBase):
    pass


def make_engine(url: str | None = None):
    database_url = url or get_settings().database_url
    options = {"check_same_thread": False} if database_url.startswith("sqlite") else {}
    engine = create_engine(database_url, connect_args=options, future=True)
    if database_url.startswith("sqlite"):
        @event.listens_for(engine, "connect")
        def enable_foreign_keys(connection, _record):
            cursor = connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()
    return engine


engine = make_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    with SessionLocal() as session:
        yield session


def initialize_database() -> None:
    from . import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    # SQLite create_all does not add columns to an existing prototype database.
    columns = {column["name"] for column in inspect(engine).get_columns("verifications")}
    if "actor_user_id" not in columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE verifications ADD COLUMN actor_user_id VARCHAR REFERENCES users(id)"))
    if "summary" not in columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE verifications ADD COLUMN summary TEXT NOT NULL DEFAULT ''"))
    with engine.begin() as connection:
        connection.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS uq_verification_issue ON verifications(issue_id)"))
