import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from app.db import Base, make_engine, get_db
from app.main import app
from app.seed import seed_database


@pytest.fixture
def client(tmp_path: Path):
    engine = make_engine(f"sqlite:///{tmp_path / 'test.db'}")
    Base.metadata.create_all(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    with TestingSession() as session:
        seed_database(session)

    def override_db():
        with TestingSession() as session:
            yield session

    app.dependency_overrides[get_db] = override_db
    test_client = TestClient(app)
    yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(engine)
    engine.dispose()


def login(client: TestClient, role="Faculty") -> dict[str, str]:
    if role == "Faculty":
        response = client.post("/api/v1/auth/faculty-login", json={"username": "faculty.demo", "password": "InfraFaculty#2026"})
    else:
        identifier = "superadmin" if role == "Super Admin" else "technician"
        password = "InfraAdmin#2026" if role == "Super Admin" else "InfraTech#2026"
        response = client.post("/api/v1/auth/login", json={"identifier": identifier, "password": password, "role": role})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['accessToken']}"}
