from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from .config import get_settings
from .models import Approval, AuditLog, Computer, DetectionRun, EmailDeliveryLog, ImportHistory, Issue, Laboratory, Notification, PhysicalInspection, SettingsRecord, User


def stamp(value: datetime | None) -> str:
    return value.strftime("%Y-%m-%d %H:%M") if value else ""


def user_record(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "username": user.username,
        "role": user.role,
        "department": user.department,
        "assignedLabId": user.assigned_lab_id,
        "isActive": user.is_active,
        "createdAt": stamp(user.created_at)[:10],
    }


def lab_record(lab: Laboratory) -> dict:
    return {"id": lab.id, "name": lab.name, "code": lab.code, "location": lab.location, "capacity": lab.capacity}


def computer_record(computer: Computer) -> dict:
    latest = max(computer.telemetry, key=lambda row: row.observed_at, default=None)
    telemetry = latest.values if latest else {
        "cpuUsagePercent": None, "memoryUsagePercent": None, "diskUsagePercent": None,
        "networkStatus": "connected", "serviceStatus": "healthy", "applicationFailureCount": 0,
        "hardwareSensorWarning": None, "errorEventSummary": None,
        "lastHeartbeatLabel": "No sample (Simulated)", "isSimulated": True,
    }
    return {
        "id": computer.id, "hostname": computer.hostname, "labId": computer.lab_id,
        "labName": computer.laboratory.name, "seatLabel": computer.seat_label,
        "osName": computer.os_name, "osVersion": computer.os_version,
        "processor": computer.processor, "ram": computer.ram, "storage": computer.storage,
        "additionalSpecs": computer.additional_specs, "ipAddress": computer.ip_address,
        "status": computer.status, "registeredAt": stamp(computer.registered_at),
        "registeredByName": computer.registered_by_name,
        "registrationSource": computer.registration_source, "telemetry": telemetry,
    }


def issue_record(issue: Issue) -> dict:
    lab = issue.computer.laboratory
    diagnostic = issue.diagnostic.report if issue.diagnostic else None
    approval = issue.approval
    inspection = issue.inspection
    if issue.category == "software":
        approval_record = {
            "status": approval.status if approval else "pending",
            "decidedByRole": approval.decided_by.role if approval and approval.decided_by else None,
            "decidedByName": approval.decided_by.name if approval and approval.decided_by else None,
            "decidedAt": stamp(approval.decided_at) or None if approval else None,
            "decisionNote": approval.note if approval else None,
            "nextActionLabel": "Authorized for remediation, pending verification" if approval and approval.status == "approved" else "Decision recorded" if approval and approval.status != "pending" else "Awaiting one authorized decision",
        }
        inspection_record = None
    else:
        approval_record = None
        inspection_record = {
            "status": inspection.status if inspection else "Not Started",
            "suspectedFault": inspection.suspected_fault if inspection else (diagnostic or {}).get("suspectedFault", "Suspected hardware fault — inspection required"),
            "findings": inspection.findings if inspection else "",
            "inspectedByRole": inspection.inspected_by.role if inspection and inspection.inspected_by else None,
            "inspectedByName": inspection.inspected_by.name if inspection and inspection.inspected_by else None,
            "updatedAt": stamp(inspection.updated_at) if inspection else "",
            "isSaved": bool(inspection and inspection.inspected_by_user_id),
        }
    verification = max(issue.verifications, key=lambda row: row.created_at, default=None)
    verification_record = {
        "outcome": verification.outcome,
        "summary": verification.summary or "Previous verification result recorded.",
        "evidence": verification.evidence,
        "verifiedByRole": verification.actor.role if verification.actor else "Super Admin",
        "verifiedByName": verification.actor.name if verification.actor else "Legacy Record",
        "verifiedAt": stamp(verification.created_at),
    } if verification else None
    return {
        "id": issue.id, "source": issue.source, "detectionRuleId": issue.detection_rule_id,
        "observedCondition": issue.observed_condition, "detectedAt": stamp(issue.detected_at),
        "computerId": issue.computer_id, "labId": issue.lab_id, "labName": lab.name,
        "title": issue.title, "description": issue.description, "category": issue.category,
        "priority": issue.priority, "status": issue.status,
        "reportedByRole": issue.reported_by_user.role if issue.reported_by_user else "Monitoring Agent",
        "reportedByName": issue.reported_by_name, "assignedToName": issue.assigned_to_name,
        "reportedAt": stamp(issue.reported_at), "updatedAt": stamp(issue.updated_at),
        "diagnostic": diagnostic, "softwareApproval": approval_record,
        "physicalInspection": inspection_record,
        "verification": verification_record,
        "history": [{"id": row.id, "timestamp": stamp(row.created_at), "actorRole": row.actor_role, "actorName": row.actor_name, "action": row.action, "details": row.details} for row in issue.history],
    }


def workspace_dataset(db: Session, viewer: User | None = None) -> dict:
    labs = db.scalars(select(Laboratory).order_by(Laboratory.code)).all()
    visible_labs = {viewer.assigned_lab_id} if viewer and viewer.role == "Lab Technician" else {lab.id for lab in labs}
    computers = db.scalars(
        select(Computer).options(joinedload(Computer.laboratory), joinedload(Computer.telemetry))
        .where(Computer.lab_id.in_(visible_labs)).order_by(Computer.id)
    ).unique().all()
    issues = db.scalars(
        select(Issue).options(
            joinedload(Issue.computer).joinedload(Computer.laboratory),
            joinedload(Issue.reported_by_user), joinedload(Issue.diagnostic),
            joinedload(Issue.approval).joinedload(Approval.decided_by),
            joinedload(Issue.inspection).joinedload(PhysicalInspection.inspected_by),
            joinedload(Issue.history),
        ).where(Issue.lab_id.in_(visible_labs)).order_by(Issue.reported_at.desc())
    ).unique().all()
    users = db.scalars(select(User).where((User.role != "Lab Technician") | (User.assigned_lab_id.in_(visible_labs)))).all()
    notifications = db.scalars(select(Notification).where(Notification.lab_id.in_(visible_labs)).order_by(Notification.created_at.desc())).all()
    audits = db.scalars(select(AuditLog).order_by(AuditLog.timestamp.desc()).limit(500)).all()
    if viewer and viewer.role == "Lab Technician":
        targets = {issue.id for issue in issues} | {computer.id for computer in computers}
        audits = [row for row in audits if row.target_type not in {"issue", "computer"} or row.target_id in targets]
    runs = db.scalars(select(DetectionRun).order_by(DetectionRun.run_at.desc())).all()
    imports = db.scalars(select(ImportHistory).where(ImportHistory.lab_id.in_(visible_labs)).order_by(ImportHistory.imported_at.desc())).all()
    settings_row = db.get(SettingsRecord, 1)
    settings_json = dict(settings_row.values if settings_row else {})
    mail_settings = get_settings()
    mail_status = "configured" if mail_settings.smtp_ready else "disabled_not_configured"
    settings_json.update({"gmailIntegrationStatus": mail_status, "updatedAt": stamp(settings_row.updated_at) if settings_row else ""})
    lab_names = {lab.id: lab.name for lab in labs}
    email_rows = db.scalars(select(EmailDeliveryLog).where(EmailDeliveryLog.notification_id.in_([row.id for row in notifications]))).all() if notifications else []
    email_status_by_notification: dict[str, set[str]] = {}
    for email_row in email_rows:
        email_status_by_notification.setdefault(email_row.notification_id, set()).add(email_row.status)

    def email_status(notification_id: str) -> str:
        outcomes = email_status_by_notification.get(notification_id, set())
        if not outcomes or outcomes == {"disabled"}:
            return "disabled_not_configured"
        if outcomes == {"sent"}:
            return "sent"
        if "failed" in outcomes:
            return "failed"
        return "disabled_not_configured"

    return {
        "labs": [lab_record(lab) for lab in labs if lab.id in visible_labs],
        "computers": [computer_record(row) for row in computers],
        "importHistory": [{"id": row.id, "labId": row.lab_id, "labName": lab_names[row.lab_id], "source": row.source, "fileName": row.file_name, "importedByName": row.imported_by_name, "importedAt": stamp(row.imported_at), "totalRows": row.total_rows, "successCount": row.success_count, "failedCount": row.failed_count, "notes": row.notes} for row in imports],
        "detectionHistory": [{"id": row.id, "runAt": stamp(row.run_at), "triggerSource": row.trigger_source, "actorName": row.actor_name, "computersScanned": row.computers_scanned, "abnormalitiesFound": row.abnormalities_found, "newIssuesCreated": row.new_issues_created, "duplicatesSkipped": row.duplicates_skipped, "status": row.status, "summary": row.summary} for row in runs],
        "issues": [issue_record(row) for row in issues],
        "users": [user_record(row) for row in users],
        "auditLogs": [{"id": row.id, "timestamp": stamp(row.timestamp), "eventType": row.event_type, "actorRole": row.actor_role, "actorName": row.actor_name, "targetType": row.target_type, "targetId": row.target_id, "summary": row.summary} for row in audits],
        "notifications": [{**row.payload, "id": row.id, "eventKey": row.event_key, "recipientRole": row.recipient_role, "recipientName": row.recipient_name, "labId": row.lab_id, "labName": lab_names[row.lab_id], "createdAt": stamp(row.created_at), "isRead": row.is_read, "emailDeliveryStatus": email_status(row.id)} for row in notifications],
        "settings": settings_json,
    }
