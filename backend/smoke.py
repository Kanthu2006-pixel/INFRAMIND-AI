from fastapi.testclient import TestClient

from app.main import app

with TestClient(app) as client:
    print("health", client.get("/api/v1/health").status_code, client.get("/api/v1/health").json())
    login = client.post("/api/v1/auth/faculty-login", json={"username": "faculty-demo", "password": "FacultyDemo123!"})
    print("faculty-login", login.status_code, login.text[:160])
    if login.is_success:
        headers = {"Authorization": f"Bearer {login.json()['accessToken']}"}
        snapshot = client.get("/api/v1/workspace", headers=headers)
        print("workspace", snapshot.status_code, snapshot.text[:300])
        print("issues", len(snapshot.json().get("issues", [])))
