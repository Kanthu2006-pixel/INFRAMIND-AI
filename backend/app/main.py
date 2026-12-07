from contextlib import asynccontextmanager
from datetime import datetime
from uuid import uuid4

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from .agents.coordinator import AgentCoordinator
from .auth import authenticate, create_user, get_current_user, require_roles, token_for
from .config import get_settings
from .db import SessionLocal, get_db, initialize_database
from .models import Approval, AuditLog, Computer, Diagnostic, DetectionRun, EmailDeliveryLog, ImportHistory, Issue, IssueHistory, Laboratory, MonitoringEvent, Notification, PhysicalInspection, SettingsRecord, Telemetry, User, Verification, utcnow
from .schemas import AssignmentRequest, ComputerCreate, ComputerImport, DecisionRequest, FacultyLoginRequest, InspectionRequest, IssueCreate, LoginRequest, RegisterRequest, SimulationRequest, StatusRequest, TelemetryInput, UserCreateRequest, VerificationRequest
from .security import verify_password
from .seed import DEFAULT_SETTINGS, seed_database
from .serializers import computer_record, issue_record, lab_record, user_record, workspace_dataset
from .services import audit, coordinate_issue, history, notify, verify_issue


@asynccontextmanager
async def lifespan(_app: FastAPI):
    initialize_database()
    if get_settings().seed_demo_data:
        with SessionLocal() as db:
            seed_database(db)
    yield


settings = get_settings()
app = FastAPI(title="INFRAMIND AI API", version="1.0.0", description="Competition prototype API. Monitoring is simulated and repairs are never executed.", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=[settings.frontend_origin, "http://127.0.0.1:5173"], allow_credentials=True, allow_methods=["*"], allow_headers=["Authorization", "Content-Type"])
coordinator = AgentCoordinator()


def visible_lab_ids(user: User) -> set[str] | None:
    return {user.assigned_lab_id} if user.role == "Lab Technician" else None


def ensure_lab_access(user: User, lab_id: str) -> None:
    if user.role == "Lab Technician" and user.assigned_lab_id != lab_id:
        raise HTTPException(403, "Resource is outside the technician's assigned laboratory")


def find_issue(db: Session, issue_id: str, user: User) -> Issue:
    issue = db.scalar(select(Issue).options(joinedload(Issue.computer).joinedload(Computer.laboratory), joinedload(Issue.reported_by_user), joinedload(Issue.diagnostic), joinedload(Issue.approval), joinedload(Issue.inspection), joinedload(Issue.history)).where(Issue.id == issue_id))
    if not issue:
        raise HTTPException(404, "Issue not found")
    ensure_lab_access(user, issue.lab_id)
    return issue


def refresh_issue(db: Session, issue_id: str) -> Issue:
    return db.scalar(select(Issue).options(joinedload(Issue.computer).joinedload(Computer.laboratory), joinedload(Issue.reported_by_user), joinedload(Issue.diagnostic), joinedload(Issue.approval), joinedload(Issue.inspection), joinedload(Issue.history)).where(Issue.id == issue_id))


@app.get("/api/v1/health")
def health(db: Session = Depends(get_db)):
    db.execute(select(1))
    return {"status": "ok", "database": "ok", "telemetryMode": "simulated"}


@app.post("/api/v1/auth/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    from .schemas import TokenOut
    if payload.assignedLabId and not db.get(Laboratory, payload.assignedLabId):
        raise HTTPException(422, "Assigned laboratory does not exist")
    admin_count = db.scalar(select(User.id).where(User.role == "Super Admin").limit(1))
    if payload.role == "Super Admin" and admin_count:
        if payload.setupCode != get_settings().super_admin_setup_code:
            raise HTTPException(403, "A valid Super Admin setup code is required")
    user = create_user(db, name=payload.name, email=payload.email, username=payload.username, role=payload.role, password=payload.password, department=payload.department, assigned_lab_id=payload.assignedLabId)
    audit(db, user, "user_created", "user", user.id, f"Registered {user.role} account.")
    db.commit()
    return token_for(user)


@app.post("/api/v1/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = authenticate(db, payload.identifier, payload.password, payload.role)
    if not user:
        raise HTTPException(401, "Invalid username/email, password, or selected role")
    return token_for(user)


@app.post("/api/v1/auth/faculty-login")
def faculty_login(payload: FacultyLoginRequest, db: Session = Depends(get_db)):
    cfg = get_settings()
    user = db.scalar(select(User).where(User.role == "Faculty", User.username == cfg.faculty_demo_username))
    if payload.username != cfg.faculty_demo_username or not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(401, "Faculty demo account is unavailable")
    return token_for(user)


@app.get("/api/v1/auth/me")
def me(user: User = Depends(get_current_user)):
    return user_record(user)


@app.get("/api/v1/workspace")
def get_workspace(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return workspace_dataset(db, user)


@app.get("/api/v1/labs")
def get_labs(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    labs = db.scalars(select(Laboratory).order_by(Laboratory.code)).all()
    return [lab_record(lab) for lab in labs if user.role != "Lab Technician" or lab.id == user.assigned_lab_id]


@app.get("/api/v1/computers")
def get_computers(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = select(Computer).options(joinedload(Computer.laboratory), joinedload(Computer.telemetry)).order_by(Computer.id)
    if user.role == "Lab Technician": query = query.where(Computer.lab_id == user.assigned_lab_id)
    return [computer_record(item) for item in db.scalars(query).unique().all()]


@app.get("/api/v1/issues")
def get_issues(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return workspace_dataset(db, user)["issues"]


@app.get("/api/v1/audit-logs")
def get_audit(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return workspace_dataset(db, user)["auditLogs"]


@app.post("/api/v1/monitoring/cycles")
def monitoring_cycle(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return coordinator.run_cycle(db, user, visible_lab_ids(user), "manual_scan")


@app.post("/api/v1/telemetry/{computer_id}")
def ingest_telemetry(computer_id: str, payload: TelemetryInput, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role == "Faculty": raise HTTPException(403, "Faculty cannot submit telemetry")
    computer = db.get(Computer, computer_id)
    if not computer: raise HTTPException(404, "Computer not found")
    ensure_lab_access(user, computer.lab_id)
    values = payload.model_dump()
    values.update(lastHeartbeatLabel="API sample received (Simulated)", isSimulated=True)
    db.add(Telemetry(computer_id=computer.id, values=values, is_simulated=True))
    db.add(MonitoringEvent(id=f"MON-{uuid4().hex[:12]}", computer_id=computer.id, event_type="simulated_telemetry_ingested", evidence=values, is_simulated=True))
    audit(db, user, "monitoring_cycle_run", "monitoring", computer.id, "Received an explicitly simulated telemetry sample.")
    db.commit()
    return {"computerId": computer.id, "telemetry": values}


@app.post("/api/v1/monitoring/simulate/{preset}")
def simulate(preset: str, payload: SimulationRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if preset not in {"software_fault", "hardware_fault", "common_software_outbreak"}:
        raise HTTPException(422, "Unknown simulation preset")
    target_lab = payload.targetLabId or (user.assigned_lab_id if user.role == "Lab Technician" else None)
    if target_lab: ensure_lab_access(user, target_lab)
    try:
        return coordinator.run_fault_simulation(db, user, preset, target_lab)
    except ValueError as exc:
        raise HTTPException(404, str(exc)) from exc


@app.post("/api/v1/issues")
def create_issue(payload: IssueCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    computer = db.get(Computer, payload.computerId)
    if not computer: raise HTTPException(404, "Computer not found")
    ensure_lab_access(user, computer.lab_id)
    issue_id = f"ISS-{uuid4().hex[:10]}"
    issue = Issue(id=issue_id, computer_id=computer.id, lab_id=computer.lab_id, source="USER_REPORTED", title=payload.title.strip(), description=payload.description.strip(), category=payload.category, priority=payload.priority, status="open", reported_by_user_id=user.id, reported_by_name=user.name)
    db.add(issue); db.flush()
    history(db, issue, user, "Issue Reported", payload.description)
    audit(db, user, "issue_reported", "issue", issue.id, f"{user.role} reported an issue on {computer.hostname}.")
    coordinate_issue(db, issue, user)
    db.commit()
    return issue_record(refresh_issue(db, issue.id))


@app.patch("/api/v1/issues/{issue_id}/status")
def update_issue_status(issue_id: str, payload: StatusRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    issue = find_issue(db, issue_id, user)
    if payload.status == "resolved": raise HTTPException(409, "Resolution requires the verification or physical inspection workflow")
    issue.status = payload.status; issue.updated_at = utcnow()
    history(db, issue, user, "Issue Status Updated", f"Status set to {payload.status}.")
    audit(db, user, "issue_status_updated", "issue", issue.id, f"Issue status updated to {payload.status}.")
    db.commit()
    return issue_record(refresh_issue(db, issue.id))


@app.patch("/api/v1/issues/{issue_id}/assignment")
def assign_issue(issue_id: str, payload: AssignmentRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role == "Faculty": raise HTTPException(403, "Faculty cannot assign issues")
    issue = find_issue(db, issue_id, user)
    technician = db.scalar(select(User).where(User.name == payload.assigneeName, User.role == "Lab Technician", User.assigned_lab_id == issue.lab_id, User.is_active.is_(True)))
    if not technician: raise HTTPException(422, "Assignee must be an active technician assigned to this lab")
    issue.assigned_to_name = technician.name
    if issue.status == "open": issue.status = "assigned"
    history(db, issue, user, "Technician Assigned", f"Assigned to {technician.name}.")
    audit(db, user, "issue_assigned", "issue", issue.id, f"Assigned issue to {technician.name}.")
    db.commit()
    return issue_record(refresh_issue(db, issue.id))


@app.post("/api/v1/issues/{issue_id}/diagnose")
def diagnose_issue(issue_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    issue = find_issue(db, issue_id, user)
    coordinate_issue(db, issue, user); db.commit()
    return issue_record(refresh_issue(db, issue.id))


@app.patch("/api/v1/issues/{issue_id}/diagnostic-state")
def diagnostic_state(issue_id: str, payload: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    issue = find_issue(db, issue_id, user)
    next_state = payload.get("nextState")
    if next_state not in {"Queued", "Running", "Completed", "Failed", "Unavailable"}:
        raise HTTPException(422, "Invalid diagnostic state; verification uses the separate verify endpoint")
    if issue.diagnostic is None:
        coordinate_issue(db, issue, user)
    report = dict(issue.diagnostic.report)
    report.update(processingState=next_state, evaluatedAt=datetime.now().strftime("%Y-%m-%d %H:%M"))
    issue.diagnostic.report = report
    history(db, issue, user, f"Diagnostic State: {next_state}", "Diagnostic state updated; no repair action was executed.")
    audit(db, user, "diagnostic_state_updated", "issue", issue.id, f"Diagnostic state changed to {next_state}.")
    db.commit()
    return issue_record(refresh_issue(db, issue.id))


@app.post("/api/v1/issues/{issue_id}/software-decision")
def software_decision(issue_id: str, payload: DecisionRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    issue = find_issue(db, issue_id, user)
    if issue.category != "software": raise HTTPException(409, "Hardware issues use physical inspection, not software approval")
    if issue.approval and issue.approval.status != "pending": raise HTTPException(409, "A single approval decision has already been recorded")
    if issue.approval is None: issue.approval = Approval(status="pending")
    issue.approval.status = payload.decision; issue.approval.decided_by_user_id = user.id; issue.approval.decided_at = utcnow(); issue.approval.note = payload.decisionNote
    issue.status = "in_progress"; issue.updated_at = utcnow()
    event = "software_approved" if payload.decision == "approved" else "software_rejected"
    history(db, issue, user, f"Software {payload.decision.title()}", payload.decisionNote or "Decision recorded. Approval does not execute repairs.")
    audit(db, user, event, "issue", issue.id, f"{user.role} {payload.decision} software recommendation.")
    notify(db, issue, "software_approval_decision", event, ["Super Admin", "Lab Technician", "Faculty"])
    db.commit()
    return issue_record(refresh_issue(db, issue.id))


@app.patch("/api/v1/issues/{issue_id}/physical-inspection")
def physical_inspection(issue_id: str, payload: InspectionRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    issue = find_issue(db, issue_id, user)
    if issue.category != "hardware": raise HTTPException(409, "Physical inspection applies only to hardware issues")
    if user.role == "Faculty": raise HTTPException(403, "Faculty cannot record physical inspection")
    if issue.inspection and issue.inspection.inspected_by_user_id:
        raise HTTPException(409, "Physical inspection has already been saved for this issue")
    if payload.inspectionStatus in {"Physical Fault Confirmed", "Hardware Verified Physically"} and not payload.findings.strip():
        raise HTTPException(422, "Physical inspection findings are required for confirmation")
    if issue.inspection is None: issue.inspection = PhysicalInspection(suspected_fault=issue.title)
    issue.inspection.status = payload.inspectionStatus; issue.inspection.findings = payload.findings; issue.inspection.inspected_by_user_id = user.id; issue.inspection.updated_at = utcnow()
    if payload.inspectionStatus == "Physical Fault Confirmed" and not payload.findings.strip(): raise HTTPException(422, "Physical confirmation requires recorded findings")
    if payload.inspectionStatus == "Hardware Verified Physically" and payload.findings.strip(): issue.status = "resolved"
    else: issue.status = "in_progress" if issue.status in {"open", "assigned"} else issue.status
    issue.updated_at = utcnow()
    history(db, issue, user, f"Physical Inspection: {payload.inspectionStatus}", payload.findings)
    audit(db, user, "physical_inspection_updated", "issue", issue.id, f"Inspection status updated to {payload.inspectionStatus}.")
    notify(db, issue, "hardware_inspection_updated", "inspection", ["Super Admin"], targeted_techs=True)
    db.commit()
    return issue_record(refresh_issue(db, issue.id))


@app.post("/api/v1/issues/{issue_id}/verify")
def verify(issue_id: str, payload: VerificationRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    issue = find_issue(db, issue_id, user)
    if issue.category == "hardware": raise HTTPException(409, "Hardware issues resolve through recorded physical inspection")
    try:
        result = verify_issue(db, issue, user, payload.outcome, payload.evidence)
    except ValueError as exc:
        raise HTTPException(409, str(exc)) from exc
    return {"outcome": result["outcome"], "summary": result["summary"], "issue": issue_record(refresh_issue(db, issue.id))}


@app.post("/api/v1/computers")
def register_computer(payload: ComputerCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role == "Faculty": raise HTTPException(403, "Faculty cannot register computers")
    lab_id = user.assigned_lab_id if user.role == "Lab Technician" else payload.labId
    ensure_lab_access(user, lab_id)
    if user.role == "Lab Technician" and payload.labId != lab_id: raise HTTPException(403, "Cross-laboratory registration is not allowed")
    if db.get(Computer, payload.id) or db.scalar(select(Computer.id).where(Computer.hostname == payload.hostname)): raise HTTPException(409, "Computer ID or hostname already exists")
    computer = Computer(id=payload.id, hostname=payload.hostname, lab_id=lab_id, seat_label=payload.seatLabel, os_name=payload.osName, os_version=payload.osVersion, processor=payload.processor, ram=payload.ram, storage=payload.storage, additional_specs=payload.additionalSpecs, ip_address=payload.ipAddress, status=payload.status, registration_source="manual", registered_by_name=user.name)
    db.add(computer); db.flush()
    db.add(Telemetry(computer_id=computer.id, values={"cpuUsagePercent": None, "memoryUsagePercent": None, "diskUsagePercent": None, "networkStatus": "connected", "serviceStatus": "healthy", "applicationFailureCount": 0, "hardwareSensorWarning": None, "errorEventSummary": None, "lastHeartbeatLabel": "Registered (Simulated)", "isSimulated": True}, is_simulated=True))
    audit(db, user, "computer_registered", "computer", computer.id, "Registered simulated workstation.")
    db.commit()
    return computer_record(db.scalar(select(Computer).options(joinedload(Computer.laboratory), joinedload(Computer.telemetry)).where(Computer.id == computer.id)))


@app.post("/api/v1/computers/import")
def import_computers(payload: ComputerImport, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role == "Faculty": raise HTTPException(403, "Faculty cannot import computers")
    lab_id = user.assigned_lab_id if user.role == "Lab Technician" else payload.labId
    ensure_lab_access(user, lab_id)
    if payload.labId != lab_id: raise HTTPException(403, "Import must target the authenticated technician's assigned laboratory")
    ids, hosts = set(), set()
    for row in payload.computers:
        if row.labId != lab_id: raise HTTPException(422, "Imported row laboratory does not match selected lab")
        if row.id in ids or row.hostname.lower() in hosts or db.get(Computer, row.id) or db.scalar(select(Computer.id).where(Computer.hostname == row.hostname)):
            raise HTTPException(409, f"Duplicate computer ID or hostname: {row.id} / {row.hostname}")
        ids.add(row.id); hosts.add(row.hostname.lower())
    for row in payload.computers:
        db.add(Computer(id=row.id, hostname=row.hostname, lab_id=lab_id, seat_label=row.seatLabel, os_name=row.osName, os_version=row.osVersion, processor=row.processor, ram=row.ram, storage=row.storage, additional_specs=row.additionalSpecs, ip_address=row.ipAddress, status=row.status, registration_source="xlsx", registered_by_name=user.name))
    db.add(ImportHistory(id=f"IMP-{uuid4().hex[:10]}", lab_id=lab_id, file_name=payload.fileName, imported_by_name=user.name, total_rows=payload.totalRows or len(payload.computers), success_count=len(payload.computers), failed_count=payload.failedCount, notes="Imported parsed XLSX rows; telemetry is simulated."))
    audit(db, user, "computers_bulk_imported", "computer", lab_id, f"Imported {len(payload.computers)} computer rows.")
    db.commit()
    return workspace_dataset(db, user)


@app.patch("/api/v1/computers/{computer_id}")
def update_computer(computer_id: str, payload: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role == "Faculty": raise HTTPException(403, "Faculty cannot update computer status")
    computer = db.get(Computer, computer_id)
    if not computer: raise HTTPException(404, "Computer not found")
    ensure_lab_access(user, computer.lab_id)
    status = payload.get("status")
    if status not in {"online", "offline", "maintenance"}: raise HTTPException(422, "Invalid computer status")
    computer.status = status
    audit(db, user, "computer_status_updated", "computer", computer.id, f"Updated simulated status to {status}.")
    db.commit()
    return workspace_dataset(db, user)["computers"]


@app.get("/api/v1/notifications")
def get_notifications(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return workspace_dataset(db, user)["notifications"]


@app.get("/api/v1/email-deliveries")
def get_email_deliveries(admin: User = Depends(require_roles("Super Admin")), db: Session = Depends(get_db)):
    rows = db.scalars(select(EmailDeliveryLog).order_by(EmailDeliveryLog.attempted_at.desc()).limit(500)).all()
    return [{"id": row.id, "notificationId": row.notification_id, "recipientEmail": row.recipient_email, "status": row.status, "detail": row.detail, "attemptedAt": row.attempted_at.isoformat()} for row in rows]


@app.post("/api/v1/notifications/{notification_id}/read")
def read_notification(notification_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    note = db.get(Notification, notification_id)
    if not note: raise HTTPException(404, "Notification not found")
    if user.role == "Lab Technician": ensure_lab_access(user, note.lab_id)
    if note.recipient_role != user.role and note.recipient_name not in {"All", user.name}: raise HTTPException(403, "Notification is not addressed to this user")
    note.is_read = True; db.commit()
    return {"ok": True}


@app.post("/api/v1/notifications/read-all")
def read_all_notifications(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = select(Notification).where(Notification.recipient_role == user.role)
    if user.role == "Lab Technician": query = query.where(Notification.lab_id == user.assigned_lab_id)
    if user.role != "Lab Technician": query = query.where(Notification.recipient_name == "All")
    for item in db.scalars(query): item.is_read = True
    db.commit(); return {"ok": True}


@app.post("/api/v1/users")
def add_user(payload: UserCreateRequest, admin: User = Depends(require_roles("Super Admin")), db: Session = Depends(get_db)):
    if payload.assignedLabId and not db.get(Laboratory, payload.assignedLabId): raise HTTPException(422, "Laboratory not found")
    if payload.role == "Lab Technician" and not payload.assignedLabId: raise HTTPException(422, "Technician requires one assigned laboratory")
    if payload.role != "Lab Technician" and payload.assignedLabId: raise HTTPException(422, "Only technicians may have an assigned lab")
    user = create_user(db, name=payload.name, email=payload.email, username=payload.email.split("@")[0], role=payload.role, password=__import__("secrets").token_urlsafe(24), department=payload.department, assigned_lab_id=payload.assignedLabId)
    audit(db, admin, "user_created", "user", user.id, f"Created {user.role} account."); db.commit()
    return user_record(user)


@app.patch("/api/v1/users/{user_id}")
def update_user(user_id: str, payload: dict, admin: User = Depends(require_roles("Super Admin")), db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user: raise HTTPException(404, "User not found")
    if "isActive" in payload: user.is_active = bool(payload["isActive"])
    if "assignedLabId" in payload:
        if user.role != "Lab Technician" or not db.get(Laboratory, payload["assignedLabId"]): raise HTTPException(422, "Only technicians can be assigned to one existing lab")
        user.assigned_lab_id = payload["assignedLabId"]
    if "role" in payload:
        if payload["role"] not in {"Super Admin", "Lab Technician", "Faculty"}: raise HTTPException(422, "Invalid role")
        if payload["role"] == "Lab Technician" and not (payload.get("assignedLabId") or user.assigned_lab_id): raise HTTPException(422, "Technician role requires exactly one lab")
        user.role = payload["role"]
        if user.role != "Lab Technician": user.assigned_lab_id = None
    audit(db, admin, "user_updated", "user", user.id, "Updated staff account."); db.commit()
    return user_record(user)


@app.patch("/api/v1/settings")
def update_settings(payload: dict, admin: User = Depends(require_roles("Super Admin")), db: Session = Depends(get_db)):
    record = db.get(SettingsRecord, 1)
    values = dict(record.values if record else DEFAULT_SETTINGS)
    if "detectionThresholds" in payload: values["detectionThresholds"].update(payload["detectionThresholds"])
    for key in {"simulatedPollingIntervalSeconds", "offlineAlertThresholdCount", "highSeverityBannerEnabled", "commonIssueGroupWindowMinutes", "compactTablesByDefault"}:
        if key in payload: values[key] = payload[key]
    if record is None: record = SettingsRecord(id=1, values=values); db.add(record)
    else: record.values = values; record.updated_at = utcnow()
    audit(db, admin, "settings_updated", "settings", "workspace-settings", "Updated prototype settings."); db.commit()
    return workspace_dataset(db, admin)["settings"]


@app.post("/api/v1/workspace/reset-demo")
def reset_demo(admin: User = Depends(require_roles("Super Admin")), db: Session = Depends(get_db)):
    # Reset is intentionally non-destructive to persistent issues, decisions and audit history.
    audit(db, admin, "monitoring_cycle_run", "settings", "workspace-settings", "Demo refresh requested. Existing records were preserved.")
    db.commit()
    return workspace_dataset(db, admin)
