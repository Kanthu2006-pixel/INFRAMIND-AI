from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import get_settings
from .models import Computer, Laboratory, SettingsRecord, Telemetry, User
from .security import hash_password

DEFAULT_SETTINGS = {
    "simulatedPollingIntervalSeconds": 60,
    "offlineAlertThresholdCount": 2,
    "highSeverityBannerEnabled": True,
    "commonIssueGroupWindowMinutes": 30,
    "detectionThresholds": {"cpuHighThresholdPercent": 90, "ramCriticalThresholdPercent": 90, "diskCriticalThresholdPercent": 90, "appFailureCountThreshold": 3},
    "compactTablesByDefault": False,
    "gmailIntegrationStatus": "disabled_not_configured",
}


def seed_database(db: Session) -> None:
    labs = [
        Laboratory(id="lab-se-302", name="Software Engineering Lab", code="SE-302", location="Engineering Block · Floor 3", capacity=30),
        Laboratory(id="lab-cs-101", name="Computer Science Lab", code="CS-101", location="Science Block · Floor 1", capacity=30),
        Laboratory(id="lab-hw-108", name="Hardware Systems Lab", code="HW-108", location="Technology Block · Floor 1", capacity=24),
        Laboratory(id="lab-ai-204", name="AI Computing Lab", code="AI-204", location="Research Block · Floor 2", capacity=28),
    ]
    for lab in labs:
        if db.get(Laboratory, lab.id) is None:
            db.add(lab)
    db.flush()
    if db.scalar(select(Computer.id).limit(1)) is None:
        labs = ["lab-cs-101", "lab-hw-108", "lab-ai-204", "lab-se-302"]
        computers = [
            ("SE302-PC-01", labs[0], {"cpuUsagePercent": 48, "memoryUsagePercent": 96, "diskUsagePercent": 58, "networkStatus": "connected", "serviceStatus": "healthy", "applicationFailureCount": 1, "hardwareSensorWarning": None, "errorEventSummary": "Memory pressure during IDE sessions"}),
            ("HW108-PC-03", labs[1], {"cpuUsagePercent": 24, "memoryUsagePercent": 52, "diskUsagePercent": 72, "networkStatus": "connected", "serviceStatus": "healthy", "applicationFailureCount": 0, "hardwareSensorWarning": "CPU fan RPM below simulated baseline", "errorEventSummary": None}),
            ("AI204-PC-07", labs[2], {"cpuUsagePercent": 93, "memoryUsagePercent": 68, "diskUsagePercent": 96, "networkStatus": "degraded", "serviceStatus": "degraded", "applicationFailureCount": 4, "hardwareSensorWarning": None, "errorEventSummary": "Repeated model-runtime startup failure"}),
            ("SE302-PC-02", labs[0], {"cpuUsagePercent": 31, "memoryUsagePercent": 55, "diskUsagePercent": 40, "networkStatus": "disconnected", "serviceStatus": "healthy", "applicationFailureCount": 0, "hardwareSensorWarning": None, "errorEventSummary": None}),
        ]
        for hostname, lab_id, values in computers:
            computer = Computer(id=hostname, hostname=hostname, lab_id=lab_id, seat_label=hostname[-2:], ip_address="10.10.0.10", registration_source="seed", registered_by_name="System Seed")
            db.add(computer)
            db.flush()
            values.update({"lastHeartbeatLabel": "Seeded sample (Simulated)", "isSimulated": True})
            db.add(Telemetry(computer_id=hostname, values=values, is_simulated=True))
    if db.get(SettingsRecord, 1) is None:
        db.add(SettingsRecord(id=1, values=DEFAULT_SETTINGS))
    settings = get_settings()
    demo_users = [
        ("demo-super-admin", "A. Sharma", settings.super_admin_email, settings.super_admin_username, "Super Admin", None, settings.super_admin_password),
        ("demo-technician", "R. Nair", settings.technician_email, settings.technician_username, "Lab Technician", settings.technician_lab_id, settings.technician_password),
    ]
    for user_id, name, email, username, role, lab_id, password in demo_users:
        if db.get(User, user_id) is None:
            db.add(User(id=user_id, name=name, email=email, username=username, role=role, department="Campus Laboratory Operations", assigned_lab_id=lab_id, password_hash=hash_password(password)))
    faculty_demo = db.get(User, "faculty-demo")
    if faculty_demo is None:
        faculty_demo = User(id="faculty-demo", name="Faculty Member", email="faculty-demo@campus.local", username=settings.faculty_demo_username, role="Faculty", department="Faculty", password_hash=hash_password(settings.faculty_demo_password))
        db.add(faculty_demo)
    else:
        # Keep the known demo account aligned when local environment defaults change.
        faculty_demo.username = settings.faculty_demo_username
        faculty_demo.password_hash = hash_password(settings.faculty_demo_password)
    db.commit()
