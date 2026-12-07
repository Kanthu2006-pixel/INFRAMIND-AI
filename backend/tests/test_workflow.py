from fastapi.testclient import TestClient

from .conftest import login


def test_health_and_workspace_contract(client: TestClient):
    assert client.get("/api/v1/health").json()["telemetryMode"] == "simulated"
    headers = login(client)
    dataset = client.get("/api/v1/workspace", headers=headers).json()
    assert {"labs", "computers", "issues", "users", "notifications", "auditLogs", "settings"} <= dataset.keys()
    assert len(dataset["computers"]) >= 4
    assert all(row["telemetry"]["isSimulated"] for row in dataset["computers"])


def test_manual_issue_diagnostic_approval_verification_and_audit(client: TestClient):
    headers = login(client)
    created = client.post("/api/v1/issues", headers=headers, json={"computerId": "SE302-PC-01", "title": "IDE performance issue", "description": "IDE reports memory pressure", "category": "software", "priority": "high", "reportedByRole": "Super Admin", "reportedByName": "Spoofed"})
    assert created.status_code == 200, created.text
    issue = created.json()
    assert issue["source"] == "USER_REPORTED"
    assert issue["reportedByName"] == "Faculty Member"
    assert issue["diagnostic"]["confidence"] == "high"
    assert issue["diagnostic"]["isAdvisoryOnly"] is True
    decision = client.post(f"/api/v1/issues/{issue['id']}/software-decision", headers=headers, json={"decision": "approved", "decisionNote": "Proceed with supervised steps"})
    assert decision.status_code == 200, decision.text
    assert decision.json()["status"] == "in_progress"
    assert decision.json()["softwareApproval"]["decidedByRole"] == "Faculty"
    assert client.patch(f"/api/v1/issues/{issue['id']}/status", headers=headers, json={"status": "resolved"}).status_code == 409
    verified = client.post(f"/api/v1/issues/{issue['id']}/verify", headers=headers, json={"outcome": "verified", "evidence": "Simulated follow-up memory returned to 61 percent"})
    assert verified.status_code == 200, verified.text
    updated = client.get("/api/v1/workspace", headers=headers).json()
    saved = next(row for row in updated["issues"] if row["id"] == issue["id"])
    assert saved["status"] == "resolved"
    assert any(row["eventType"] == "software_approved" for row in updated["auditLogs"])
    assert len(saved["history"]) >= 3


def test_monitoring_creates_unique_issues_and_hardware_routes_notifications(client: TestClient):
    headers = login(client, "Super Admin")
    first = client.post("/api/v1/monitoring/cycles", headers=headers).json()
    second = client.post("/api/v1/monitoring/cycles", headers=headers).json()
    assert first["newIssuesCreated"] >= 1
    assert second["newIssuesCreated"] == 0
    assert second["duplicatesSkipped"] >= 1
    dataset = client.get("/api/v1/workspace", headers=headers).json()
    hardware = [item for item in dataset["issues"] if item["category"] == "hardware"]
    assert hardware
    assert all(item["physicalInspection"] is not None and item["softwareApproval"] is None for item in hardware)
    hw_ids = {item["id"] for item in hardware}
    hardware_notifications = [n for n in dataset["notifications"] if n["issueId"] in hw_ids]
    assert any(n["recipientRole"] == "Super Admin" for n in hardware_notifications)
    assert all(n["labName"] and n["isRead"] is False for n in hardware_notifications)


def test_technician_is_scoped_to_one_lab_and_import(client: TestClient):
    admin = login(client, "Super Admin")
    register = client.post("/api/v1/auth/register", json={"name": "Lab Tech", "email": "tech@example.local", "username": "tech-one", "password": "Technician123!", "role": "Lab Technician", "department": "Lab", "assignedLabId": "lab-se-302"})
    assert register.status_code == 200, register.text
    tech = {"Authorization": f"Bearer {register.json()['accessToken']}"}
    dataset = client.get("/api/v1/workspace", headers=tech).json()
    assert {lab["id"] for lab in dataset["labs"]} == {"lab-se-302"}
    blocked = client.post("/api/v1/issues", headers=tech, json={"computerId": "HW108-PC-03", "title": "Foreign lab issue", "description": "Testing lab boundaries", "category": "software", "priority": "low"})
    assert blocked.status_code == 403
    imported = client.post("/api/v1/computers/import", headers=tech, json={"labId": "lab-se-302", "fileName": "demo.xlsx", "totalRows": 1, "computers": [{"id": "SE302-NEW-01", "hostname": "SE302-NEW-01", "labId": "lab-se-302", "ipAddress": "10.1.0.99"}]})
    assert imported.status_code == 200, imported.text
    duplicate = client.post("/api/v1/computers/import", headers=tech, json={"labId": "lab-se-302", "computers": [{"id": "SE302-NEW-01", "hostname": "SE302-NEW-01", "labId": "lab-se-302"}]})
    assert duplicate.status_code == 409
    assert client.post("/api/v1/computers/import", headers=admin, json={"labId": "lab-se-302", "computers": [{"id": "CROSS-1", "hostname": "CROSS-1", "labId": "lab-hw-108"}]}).status_code == 422


def test_hardware_never_uses_software_approval_and_inspection_verifies(client: TestClient):
    headers = login(client)
    created = client.post("/api/v1/issues", headers=headers, json={"computerId": "HW108-PC-03", "title": "Fan warning", "description": "Sample sensor warning observed", "category": "hardware", "priority": "high"}).json()
    assert client.post(f"/api/v1/issues/{created['id']}/software-decision", headers=headers, json={"decision": "approved"}).status_code == 409
    assert client.patch(f"/api/v1/issues/{created['id']}/physical-inspection", headers=headers, json={"inspectionStatus": "Hardware Verified Physically", "findings": "Technician inspected fan and confirmed stable operation"}).status_code == 403
    admin = login(client, "Super Admin")
    result = client.patch(f"/api/v1/issues/{created['id']}/physical-inspection", headers=admin, json={"inspectionStatus": "Hardware Verified Physically", "findings": "Physical inspection completed and findings recorded"})
    assert result.status_code == 200, result.text
    assert result.json()["status"] == "resolved"
    assert result.json()["physicalInspection"]["isSaved"] is True
    refreshed = client.get("/api/v1/workspace", headers=admin).json()
    saved_issue = next(row for row in refreshed["issues"] if row["id"] == created["id"])
    assert saved_issue["physicalInspection"]["findings"] == "Physical inspection completed and findings recorded"
    assert saved_issue["physicalInspection"]["isSaved"] is True
    duplicate = client.patch(f"/api/v1/issues/{created['id']}/physical-inspection", headers=admin, json={"inspectionStatus": "In Progress", "findings": "Duplicate inspection should be blocked"})
    assert duplicate.status_code == 409


def test_approved_software_verification_succeeds_for_all_roles_and_prevents_duplicates(client: TestClient):
    for role in ("Super Admin", "Lab Technician", "Faculty"):
        headers = login(client, role)
        created = client.post("/api/v1/issues", headers=headers, json={"computerId": "SE302-PC-01", "title": f"{role} verification flow", "description": "Simulated post repair verification", "category": "software", "priority": "medium"})
        assert created.status_code == 200, created.text
        issue_id = created.json()["id"]
        approved = client.post(f"/api/v1/issues/{issue_id}/software-decision", headers=headers, json={"decision": "approved"})
        assert approved.status_code == 200, approved.text
        assert approved.json()["status"] != "resolved", "Approval alone must not resolve an issue"
        response = client.post(f"/api/v1/issues/{issue_id}/verify", headers=headers, json={"outcome": "verified", "evidence": "Simulated post-remediation check passed."})
        assert response.status_code == 200, response.text
        assert response.json()["outcome"] == "verified"
        saved = response.json()["issue"]
        assert saved["status"] == "resolved"
        assert saved["verification"]["verifiedByRole"] == role
        assert saved["verification"]["verifiedAt"]
        persisted = client.get("/api/v1/workspace", headers=headers).json()
        record = next(row for row in persisted["issues"] if row["id"] == issue_id)
        assert record["status"] == "resolved" and record["verification"]["outcome"] == "verified"
        assert any(row["eventType"] == "issue_verified" and row["targetId"] == issue_id and row["actorRole"] == role for row in persisted["auditLogs"])
        duplicate = client.post(f"/api/v1/issues/{issue_id}/verify", headers=headers, json={"outcome": "verified", "evidence": "Repeat should not be accepted."})
        assert duplicate.status_code == 409


def test_failed_verification_is_recorded_without_resolving(client: TestClient):
    headers = login(client, "Lab Technician")
    issue = client.post("/api/v1/issues", headers=headers, json={"computerId": "SE302-PC-01", "title": "Failed simulated verification", "description": "Sample follow-up remains abnormal", "category": "software", "priority": "high"}).json()
    issue_id = issue["id"]
    assert client.post(f"/api/v1/issues/{issue_id}/software-decision", headers=headers, json={"decision": "approved"}).status_code == 200
    result = client.post(f"/api/v1/issues/{issue_id}/verify", headers=headers, json={"outcome": "failed", "evidence": "Simulated check still reports the original fault."})
    assert result.status_code == 200, result.text
    assert result.json()["outcome"] == "failed"
    assert result.json()["issue"]["status"] == "in_progress"
    assert result.json()["issue"]["verification"]["outcome"] == "failed"
    assert "Simulated check still reports the original fault" in result.json()["summary"]
    assert result.json()["issue"]["verification"]["verifiedByRole"] == "Lab Technician"
    dataset = client.get("/api/v1/workspace", headers=headers).json()
    assert any(row["eventType"] == "issue_verification_failed" and row["targetId"] == issue_id for row in dataset["auditLogs"])
    assert client.post(f"/api/v1/issues/{issue_id}/verify", headers=headers, json={"outcome": "verified", "evidence": "Duplicate attempt"}).status_code == 409


def test_telemetry_is_marked_simulated_and_role_restrictions_are_enforced(client: TestClient):
    faculty = login(client)
    assert client.post("/api/v1/telemetry/SE302-PC-01", headers=faculty, json={"memoryUsagePercent": 93}).status_code == 403
    admin = login(client, "Super Admin")
    response = client.post("/api/v1/telemetry/SE302-PC-01", headers=admin, json={"memoryUsagePercent": 93})
    assert response.status_code == 200, response.text
    assert response.json()["telemetry"]["isSimulated"] is True
    assert client.post("/api/v1/issues", json={"computerId": "SE302-PC-01", "title": "Unauthenticated", "description": "This request should be blocked", "category": "software", "priority": "low"}).status_code == 401


def test_rejected_software_recommendation_remains_unresolved(client: TestClient):
    headers = login(client)
    created = client.post("/api/v1/issues", headers=headers, json={"computerId": "SE302-PC-01", "title": "Cache behavior review", "description": "Application cache behavior requires investigation", "category": "software", "priority": "medium"}).json()
    response = client.post(f"/api/v1/issues/{created['id']}/software-decision", headers=headers, json={"decision": "rejected", "decisionNote": "Need more evidence"})
    assert response.status_code == 200, response.text
    assert response.json()["status"] == "in_progress"
    assert response.json()["softwareApproval"]["status"] == "rejected"


def test_all_roles_persist_single_software_decisions_with_audit_and_notifications(client: TestClient):
    actors = [(role, login(client, role)) for role in ("Super Admin", "Lab Technician", "Faculty")]
    creator = actors[0][1]
    outcomes = []
    decisions = ("approved", "rejected")

    for role, headers in actors:
        for decision in decisions:
            created = client.post("/api/v1/issues", headers=creator, json={
                "computerId": "SE302-PC-01",
                "title": f"{role} {decision} regression case",
                "description": "Test persisted approval handling",
                "category": "software",
                "priority": "medium",
            })
            assert created.status_code == 200, created.text
            issue_id = created.json()["id"]

            response = client.post(
                f"/api/v1/issues/{issue_id}/software-decision",
                headers=headers,
                json={"decision": decision, "decisionNote": "Regression test", "actorRole": "Super Admin", "decidedByName": "Spoofed actor"},
            )
            assert response.status_code == 200, response.text
            body = response.json()
            assert body["softwareApproval"]["status"] == decision
            assert body["softwareApproval"]["decidedByRole"] == role
            assert body["softwareApproval"]["decidedByName"] != "Spoofed actor"
            assert body["status"] != "resolved"

            # A decision is immutable once recorded, and retrying does not duplicate alerts.
            before = client.get("/api/v1/workspace", headers=headers).json()
            issue_notifications_before = [n for n in before["notifications"] if n["issueId"] == issue_id]
            duplicate = client.post(
                f"/api/v1/issues/{issue_id}/software-decision",
                headers=headers,
                json={"decision": "rejected" if decision == "approved" else "approved"},
            )
            assert duplicate.status_code == 409
            after = client.get("/api/v1/workspace", headers=headers).json()
            saved = next(item for item in after["issues"] if item["id"] == issue_id)
            assert saved["softwareApproval"]["status"] == decision
            issue_notifications_after = [n for n in after["notifications"] if n["issueId"] == issue_id]
            assert len(issue_notifications_after) == len(issue_notifications_before)
            assert len({item["eventKey"] for item in issue_notifications_after}) == len(issue_notifications_after)

            event_name = "software_approved" if decision == "approved" else "software_rejected"
            assert any(item["eventType"] == event_name and item["targetId"] == issue_id and item["actorRole"] == role for item in after["auditLogs"])
            outcomes.append((role, decision))

    assert len(outcomes) == 6


def test_authentication_for_all_roles_and_rejects_missing_or_invalid_tokens(client: TestClient):
    credentials = (
        ("Super Admin", {"identifier": "superadmin", "password": "InfraAdmin#2026", "role": "Super Admin"}),
        ("Lab Technician", {"identifier": "technician", "password": "InfraTech#2026", "role": "Lab Technician"}),
        ("Faculty", {"username": "faculty.demo", "password": "InfraFaculty#2026"}),
    )
    for role, payload in credentials:
        endpoint = "/api/v1/auth/faculty-login" if role == "Faculty" else "/api/v1/auth/login"
        response = client.post(endpoint, json=payload)
        assert response.status_code == 200, response.text
        token = response.json()["accessToken"]
        assert response.json()["user"]["role"] == role
        assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 200
    assert client.get("/api/v1/workspace").status_code == 401
    assert client.get("/api/v1/workspace", headers={"Authorization": "Bearer invalid.token.value"}).status_code == 401


def test_email_adapter_stays_disabled_but_in_app_notifications_and_delivery_logs_work(client: TestClient):
    admin = login(client, "Super Admin")
    issue = client.post("/api/v1/issues", headers=admin, json={
        "computerId": "SE302-PC-01",
        "title": "SMTP disabled path",
        "description": "Verify notification still persists without mail credentials",
        "category": "software",
        "priority": "low",
    })
    assert issue.status_code == 200, issue.text
    body = client.get("/api/v1/workspace", headers=admin).json()
    assert body["settings"]["gmailIntegrationStatus"] == "disabled_not_configured"
    assert any(row["issueId"] == issue.json()["id"] for row in body["notifications"])
    deliveries = client.get("/api/v1/email-deliveries", headers=admin)
    assert deliveries.status_code == 200
    related = [row for row in deliveries.json() if row["notificationId"] in {n["id"] for n in body["notifications"] if n["issueId"] == issue.json()["id"]}]
    assert related and all(row["status"] == "disabled" for row in related)
    assert client.get("/api/v1/email-deliveries", headers=login(client, "Faculty")).status_code == 403
