from datetime import datetime, timezone

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, JSON, String, Text, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"
    __table_args__ = (CheckConstraint("(role = 'Lab Technician' AND assigned_lab_id IS NOT NULL) OR (role != 'Lab Technician' AND assigned_lab_id IS NULL)", name="ck_user_role_lab_assignment"),)
    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    username: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    role: Mapped[str] = mapped_column(String, nullable=False)
    department: Mapped[str] = mapped_column(String, default="Campus Laboratory Operations")
    assigned_lab_id: Mapped[str | None] = mapped_column(ForeignKey("laboratories.id"), nullable=True)
    password_hash: Mapped[str] = mapped_column(String, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    laboratory: Mapped["Laboratory | None"] = relationship(back_populates="technicians")
    reported_issues: Mapped[list["Issue"]] = relationship(back_populates="reported_by_user", foreign_keys="Issue.reported_by_user_id")


class Laboratory(Base):
    __tablename__ = "laboratories"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    code: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    location: Mapped[str] = mapped_column(String, nullable=False)
    capacity: Mapped[int] = mapped_column(Integer, default=0)
    computers: Mapped[list["Computer"]] = relationship(back_populates="laboratory")
    technicians: Mapped[list[User]] = relationship(back_populates="laboratory")


class Computer(Base):
    __tablename__ = "computers"
    __table_args__ = (UniqueConstraint("id", "lab_id", name="uq_computer_id_lab"),)
    id: Mapped[str] = mapped_column(String, primary_key=True)
    hostname: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    lab_id: Mapped[str] = mapped_column(ForeignKey("laboratories.id"), nullable=False, index=True)
    seat_label: Mapped[str] = mapped_column(String, default="Workstation Bay")
    os_name: Mapped[str] = mapped_column(String, default="Windows")
    os_version: Mapped[str] = mapped_column(String, default="11")
    processor: Mapped[str] = mapped_column(String, default="Campus CPU")
    ram: Mapped[str] = mapped_column(String, default="16 GB")
    storage: Mapped[str] = mapped_column(String, default="512 GB SSD")
    additional_specs: Mapped[str] = mapped_column(Text, default="")
    ip_address: Mapped[str] = mapped_column(String, default="0.0.0.0")
    status: Mapped[str] = mapped_column(String, default="online")
    registration_source: Mapped[str] = mapped_column(String, default="seed")
    registered_by_name: Mapped[str] = mapped_column(String, default="System Seed")
    registered_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    laboratory: Mapped[Laboratory] = relationship(back_populates="computers")
    telemetry: Mapped[list["Telemetry"]] = relationship(back_populates="computer", cascade="all, delete-orphan")
    issues: Mapped[list["Issue"]] = relationship(back_populates="computer")


class Telemetry(Base):
    __tablename__ = "telemetry"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    computer_id: Mapped[str] = mapped_column(ForeignKey("computers.id"), index=True)
    observed_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, index=True)
    values: Mapped[dict] = mapped_column(JSON, nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    computer: Mapped[Computer] = relationship(back_populates="telemetry")


class MonitoringEvent(Base):
    __tablename__ = "monitoring_events"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    computer_id: Mapped[str] = mapped_column(ForeignKey("computers.id"), index=True)
    observed_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    event_type: Mapped[str] = mapped_column(String)
    evidence: Mapped[dict] = mapped_column(JSON, nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True)


class Issue(Base):
    __tablename__ = "issues"
    __table_args__ = (Index("uq_active_detection_rule", "computer_id", "detection_rule_id", unique=True, sqlite_where=text("detection_rule_id IS NOT NULL AND status != 'resolved'")),)
    id: Mapped[str] = mapped_column(String, primary_key=True)
    computer_id: Mapped[str] = mapped_column(ForeignKey("computers.id"), index=True)
    lab_id: Mapped[str] = mapped_column(ForeignKey("laboratories.id"), index=True)
    source: Mapped[str] = mapped_column(String, nullable=False)
    detection_rule_id: Mapped[str | None] = mapped_column(String, nullable=True)
    observed_condition: Mapped[str | None] = mapped_column(Text, nullable=True)
    detected_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String, nullable=False)
    priority: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="open", index=True)
    reported_by_user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    reported_by_name: Mapped[str] = mapped_column(String, nullable=False)
    assigned_to_name: Mapped[str | None] = mapped_column(String, nullable=True)
    reported_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    computer: Mapped[Computer] = relationship(back_populates="issues")
    reported_by_user: Mapped[User | None] = relationship(back_populates="reported_issues", foreign_keys=[reported_by_user_id])
    diagnostic: Mapped["Diagnostic | None"] = relationship(back_populates="issue", uselist=False, cascade="all, delete-orphan")
    approval: Mapped["Approval | None"] = relationship(back_populates="issue", uselist=False, cascade="all, delete-orphan")
    inspection: Mapped["PhysicalInspection | None"] = relationship(back_populates="issue", uselist=False, cascade="all, delete-orphan")
    history: Mapped[list["IssueHistory"]] = relationship(back_populates="issue", cascade="all, delete-orphan", order_by="IssueHistory.created_at")
    verifications: Mapped[list["Verification"]] = relationship(back_populates="issue", cascade="all, delete-orphan", order_by="Verification.created_at")


class Diagnostic(Base):
    __tablename__ = "diagnostics"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    issue_id: Mapped[str] = mapped_column(ForeignKey("issues.id"), unique=True)
    evaluated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    report: Mapped[dict] = mapped_column(JSON, nullable=False)
    issue: Mapped[Issue] = relationship(back_populates="diagnostic")


class SuggestedSolution(Base):
    __tablename__ = "suggested_solutions"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    issue_id: Mapped[str] = mapped_column(ForeignKey("issues.id"), index=True)
    step_order: Mapped[int] = mapped_column(Integer)
    description: Mapped[str] = mapped_column(Text)
    requires_approval: Mapped[bool] = mapped_column(Boolean, default=False)
    is_advisory: Mapped[bool] = mapped_column(Boolean, default=True)


class Approval(Base):
    __tablename__ = "approvals"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    issue_id: Mapped[str] = mapped_column(ForeignKey("issues.id"), unique=True)
    status: Mapped[str] = mapped_column(String, default="pending")
    decided_by_user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    decided_at: Mapped[datetime | None] = mapped_column(DateTime)
    note: Mapped[str] = mapped_column(Text, default="")
    issue: Mapped[Issue] = relationship(back_populates="approval")
    decided_by: Mapped[User | None] = relationship(foreign_keys=[decided_by_user_id])


class PhysicalInspection(Base):
    __tablename__ = "physical_inspections"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    issue_id: Mapped[str] = mapped_column(ForeignKey("issues.id"), unique=True)
    status: Mapped[str] = mapped_column(String, default="Not Started")
    suspected_fault: Mapped[str] = mapped_column(Text, default="")
    findings: Mapped[str] = mapped_column(Text, default="")
    inspected_by_user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    issue: Mapped[Issue] = relationship(back_populates="inspection")
    inspected_by: Mapped[User | None] = relationship(foreign_keys=[inspected_by_user_id])


class IssueHistory(Base):
    __tablename__ = "issue_history"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    issue_id: Mapped[str] = mapped_column(ForeignKey("issues.id"), index=True)
    actor_role: Mapped[str] = mapped_column(String, nullable=False)
    actor_name: Mapped[str] = mapped_column(String, nullable=False)
    action: Mapped[str] = mapped_column(String, nullable=False)
    details: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, index=True)
    issue: Mapped[Issue] = relationship(back_populates="history")


class DetectionRun(Base):
    __tablename__ = "detection_runs"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    run_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    trigger_source: Mapped[str] = mapped_column(String)
    actor_name: Mapped[str] = mapped_column(String)
    computers_scanned: Mapped[int] = mapped_column(Integer, default=0)
    abnormalities_found: Mapped[int] = mapped_column(Integer, default=0)
    new_issues_created: Mapped[int] = mapped_column(Integer, default=0)
    duplicates_skipped: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String, default="Completed")
    summary: Mapped[str] = mapped_column(Text, default="")


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (UniqueConstraint("event_key", "recipient_role", "recipient_name"),)
    id: Mapped[str] = mapped_column(String, primary_key=True)
    event_key: Mapped[str] = mapped_column(String, index=True)
    recipient_role: Mapped[str] = mapped_column(String)
    recipient_name: Mapped[str] = mapped_column(String)
    lab_id: Mapped[str] = mapped_column(ForeignKey("laboratories.id"))
    issue_id: Mapped[str] = mapped_column(ForeignKey("issues.id"), index=True)
    kind: Mapped[str] = mapped_column(String)
    payload: Mapped[dict] = mapped_column(JSON, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class EmailDeliveryLog(Base):
    __tablename__ = "email_delivery_logs"
    __table_args__ = (UniqueConstraint("notification_id", "recipient_email", name="uq_email_delivery_notification_recipient"),)
    id: Mapped[str] = mapped_column(String, primary_key=True)
    notification_id: Mapped[str] = mapped_column(ForeignKey("notifications.id"), index=True)
    recipient_email: Mapped[str] = mapped_column(String, default="")
    status: Mapped[str] = mapped_column(String, nullable=False)
    detail: Mapped[str] = mapped_column(Text, default="")
    attempted_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=utcnow, index=True)
    event_type: Mapped[str] = mapped_column(String, index=True)
    actor_role: Mapped[str] = mapped_column(String)
    actor_name: Mapped[str] = mapped_column(String)
    target_type: Mapped[str] = mapped_column(String)
    target_id: Mapped[str] = mapped_column(String, index=True)
    summary: Mapped[str] = mapped_column(Text)


class ImportHistory(Base):
    __tablename__ = "import_history"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    lab_id: Mapped[str] = mapped_column(ForeignKey("laboratories.id"))
    source: Mapped[str] = mapped_column(String, default="xlsx")
    file_name: Mapped[str] = mapped_column(String, default="")
    imported_by_name: Mapped[str] = mapped_column(String)
    imported_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    total_rows: Mapped[int] = mapped_column(Integer)
    success_count: Mapped[int] = mapped_column(Integer)
    failed_count: Mapped[int] = mapped_column(Integer)
    notes: Mapped[str] = mapped_column(Text, default="")


class SettingsRecord(Base):
    __tablename__ = "settings"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    values: Mapped[dict] = mapped_column(JSON, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class Verification(Base):
    __tablename__ = "verifications"
    __table_args__ = (Index("uq_verification_issue", "issue_id", unique=True),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    issue_id: Mapped[str] = mapped_column(ForeignKey("issues.id"), index=True)
    actor_user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    outcome: Mapped[str] = mapped_column(String)
    evidence: Mapped[str] = mapped_column(Text)
    summary: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    issue: Mapped[Issue] = relationship(back_populates="verifications")
    actor: Mapped[User | None] = relationship(foreign_keys=[actor_user_id])
