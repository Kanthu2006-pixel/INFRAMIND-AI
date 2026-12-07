from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .agents.detection import detect, matched_rules
from .agents.diagnosis import diagnose
from .agents.monitoring import sample_cycle
from .agents.resolution import recommend
from .agents.verification import evaluate
from .models import Approval, AuditLog, Computer, Diagnostic, DetectionRun, EmailDeliveryLog, Issue, IssueHistory, Notification, PhysicalInspection, SettingsRecord, SuggestedSolution, User, Verification, utcnow
from .email_transport import send_notification_email


def now_text() -> str:
    return datetime.now(timezone.utc).astimezone().strftime("%Y-%m-%d %H:%M")


def audit(db: Session, actor: User | None, event: str, target_type: str, target_id: str, summary: str) -> None:
    db.add(AuditLog(id=f"AUD-{uuid4().hex[:12]}", event_type=event, actor_role=actor.role if actor else "Monitoring Agent", actor_name=actor.name if actor else "Monitoring Agent", target_type=target_type, target_id=target_id, summary=summary))


def history(db: Session, issue: Issue, actor: User | None, action: str, details: str) -> None:
    db.add(IssueHistory(id=f"HIS-{uuid4().hex[:12]}", issue_id=issue.id, actor_role=actor.role if actor else "Monitoring Agent", actor_name=actor.name if actor else "Monitoring Agent", action=action, details=details))


def notify(db: Session, issue: Issue, kind: str, event_suffix: str, roles: list[str], targeted_techs: bool = False) -> None:
    if targeted_techs:
        recipients = db.scalars(select(User).where(User.role == "Lab Technician", User.assigned_lab_id == issue.lab_id, User.is_active.is_(True))).all()
        audience = [(u.role, u.name) for u in recipients]
    else:
        audience = [(role, "All") for role in roles]
    computer = issue.computer
    for role, name in audience:
        key = f"{issue.id}:{event_suffix}:{role}:{name}"
        if db.scalar(select(Notification.id).where(Notification.event_key == key).limit(1)):
            continue
        payload = {"kind": kind, "issueId": issue.id, "issueSource": issue.source, "computerId": computer.id, "computerHostname": computer.hostname, "issueCategory": issue.category, "problemSummary": issue.title, "priority": issue.priority, "reporterName": issue.reported_by_name, "reporterRole": issue.reported_by_user.role if issue.reported_by_user else "Monitoring Agent", "reportedAt": now_text(), "diagnosticResult": issue.diagnostic.report.get("summary") if issue.diagnostic else None, "suggestedCause": issue.diagnostic.report.get("suggestedCause") if issue.diagnostic else None, "suggestedSolution": (issue.diagnostic.report.get("suggestedSteps") or [None])[0] if issue.diagnostic else None, "workflowSummary": issue.diagnostic.report.get("workflowSummary") if issue.diagnostic else None, "softwareApprovalStatus": issue.approval.status if issue.approval else None, "physicalInspectionStatus": issue.inspection.status if issue.inspection else None}
        notification = Notification(id=f"NTF-{uuid4().hex[:12]}", event_key=key, recipient_role=role, recipient_name=name, lab_id=issue.lab_id, issue_id=issue.id, kind=kind, payload=payload)
        db.add(notification)
        db.flush()
        recipient_query = select(User).where(User.role == role, User.is_active.is_(True))
        if name != "All":
            recipient_query = recipient_query.where(User.name == name, User.assigned_lab_id == issue.lab_id)
        mapped_users = db.scalars(recipient_query).all()
        email_recipients = [(user.email, user.name) for user in mapped_users] or [("", name)]
        for email_address, recipient_name in email_recipients:
            status, detail = send_notification_email(
                email_address,
                f"INFRAMIND AI: {kind.replace('_', ' ').title()} — {computer.hostname}",
                f"{payload['problemSummary']}\nLaboratory: {issue.lab_id}\nComputer: {computer.hostname}\nRecipient: {recipient_name}\n\nThis message reports an advisory workflow event. No repair was executed.",
            ) if email_address else ("failed", "No active user email is mapped to this notification recipient.")
            db.add(EmailDeliveryLog(id=f"EML-{uuid4().hex[:12]}", notification_id=notification.id, recipient_email=email_address or f"unmapped:{role}:{name}", status=status, detail=detail))


def coordinate_issue(db: Session, issue: Issue, actor: User | None = None) -> None:
    telemetry = max(issue.computer.telemetry, key=lambda item: item.observed_at, default=None)
    evidence = [f"Issue source: {issue.source}.", f"Computer status: {issue.computer.status}."]
    if telemetry:
        evidence.extend(f"{key}: {value}" for key, value in telemetry.values.items() if key != "isSimulated")
    report = diagnose({"category": issue.category, "title": issue.title, "evidence": evidence}, telemetry.values if telemetry else None)
    report["evaluatedAt"] = now_text()
    report["workflowSummary"] = "Hardware issue: physical inspection required; no software approval." if issue.category == "hardware" else "Software issue: one authorized role must approve the advisory recommendation."
    report["resolutionRecommendation"] = recommend(issue.category, report)
    db.query(SuggestedSolution).filter(SuggestedSolution.issue_id == issue.id).delete()
    for order, step in enumerate(report.get("suggestedSteps", []), start=1):
        db.add(SuggestedSolution(issue_id=issue.id, step_order=order, description=step, requires_approval=issue.category == "software", is_advisory=True))
    if issue.diagnostic is None:
        issue.diagnostic = Diagnostic(report=report)
    else:
        issue.diagnostic.report = report
        issue.diagnostic.evaluated_at = utcnow()
    if issue.category == "software" and issue.approval is None:
        issue.approval = Approval(status="pending", note="")
        notify(db, issue, "issue_reported", "reported", ["Super Admin", "Lab Technician", "Faculty"])
    if issue.category == "hardware" and issue.inspection is None:
        issue.inspection = PhysicalInspection(status="Not Started", suspected_fault=report.get("suspectedFault", issue.title), findings="")
        notify(db, issue, "ai_fault_detected" if issue.source == "AI_DETECTED" else "issue_reported", "hardware", ["Super Admin"], targeted_techs=True)
        notify(db, issue, "ai_fault_detected" if issue.source == "AI_DETECTED" else "issue_reported", "hardware", ["Super Admin"])
    history(db, issue, actor, "Diagnostic Evaluated", report["summary"])
    audit(db, actor, "diagnostic_evaluated", "issue", issue.id, f"Diagnostic evaluated with {report['confidence']} confidence (advisory).")


def run_monitoring(db: Session, actor: User | None, lab_ids: set[str] | None = None, trigger: str = "manual_scan") -> dict:
    observations = sample_cycle(db, lab_ids)
    created = duplicates = abnormalities = 0
    run_id = f"RUN-{uuid4().hex[:10]}"
    for computer, values in observations:
        for fault in detect(computer, values, db):
            abnormalities += 1
            issue_id = f"ISS-{uuid4().hex[:10]}"
            tech = db.scalar(select(User).where(User.role == "Lab Technician", User.assigned_lab_id == computer.lab_id, User.is_active.is_(True)).limit(1))
            issue = Issue(id=issue_id, computer_id=computer.id, lab_id=computer.lab_id, source="AI_DETECTED", detection_rule_id=fault["ruleId"], observed_condition=fault["description"], detected_at=utcnow(), title=fault["title"], description=fault["description"], category=fault["category"], priority=fault["priority"], status="assigned" if tech else "open", assigned_to_name=tech.name if tech else None, reported_by_name="Monitoring Agent")
            db.add(issue)
            db.flush()
            history(db, issue, None, "AI Issue Detected", fault["description"])
            audit(db, None, "ai_issue_detected", "issue", issue.id, f"Detected {fault['ruleId']} using simulated evidence.")
            coordinate_issue(db, issue)
            notify(db, issue, "ai_fault_detected", "detected", ["Super Admin", "Lab Technician", "Faculty"] if issue.category == "software" else ["Super Admin"], targeted_techs=issue.category == "hardware")
            if issue.category == "hardware":
                notify(db, issue, "ai_fault_detected", "detected-super-admin", ["Super Admin"])
            created += 1
        # Existing non-resolved rule matches were excluded by the agent and count as skipped when abnormalities remain present.
        from .agents.detection import matched_rules
        settings = db.get(SettingsRecord, 1)
        limits = settings.values.get("detectionThresholds") if settings else None
        duplicates += len(matched_rules(computer, values, limits)) - len(detect(computer, values, db))
    run = DetectionRun(id=run_id, trigger_source=trigger, actor_name=actor.name if actor else "Monitoring Agent", computers_scanned=len(observations), abnormalities_found=abnormalities + duplicates, new_issues_created=created, duplicates_skipped=duplicates, status="Completed" if created else "No New Faults", summary=f"Simulated monitoring scanned {len(observations)} computers and created {created} new issues.")
    db.add(run)
    audit(db, actor, "monitoring_cycle_run", "monitoring", run_id, run.summary)
    db.commit()
    return {"id": run_id, "computersScanned": len(observations), "abnormalitiesFound": abnormalities + duplicates, "newIssuesCreated": created, "duplicatesSkipped": duplicates}


def verify_issue(db: Session, issue: Issue, actor: User, outcome: str, evidence: str) -> dict:
    result = evaluate(outcome, evidence)
    if issue.category == "software" and (not issue.approval or issue.approval.status != "approved"):
        raise ValueError("Software remediation must be approved before verification")
    if issue.verifications:
        raise ValueError("A verification result has already been recorded for this issue")
    verification = Verification(issue=issue, actor=actor, outcome=result["outcome"], evidence=evidence, summary=result["summary"])
    db.add(verification)
    if issue.category == "software" and result["outcome"] == "verified":
        issue.status = "resolved"
        if issue.diagnostic:
            report = dict(issue.diagnostic.report)
            report["processingState"] = "Verified"
            issue.diagnostic.report = report
    elif issue.status in {"open", "assigned"}:
        issue.status = "in_progress"
    issue.updated_at = utcnow()
    history(db, issue, actor, f"Verification {result['outcome']}", result["summary"] + " " + evidence)
    audit_event = "issue_verified" if result["outcome"] == "verified" and issue.category == "software" else "issue_verification_failed"
    audit(db, actor, audit_event, "issue", issue.id, result["summary"])
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ValueError("A verification result has already been recorded for this issue") from exc
    return {**result, "issue": issue}
