from sqlalchemy import select

from ..models import Issue, SettingsRecord

THRESHOLDS = {"cpuHighThresholdPercent": 90, "ramCriticalThresholdPercent": 90, "diskCriticalThresholdPercent": 90, "appFailureCountThreshold": 3}


def matched_rules(computer, telemetry: dict, thresholds: dict | None = None) -> list[tuple]:
    limits = {**THRESHOLDS, **(thresholds or {})}
    rules = []
    if computer.status == "offline" or telemetry.get("networkStatus") == "disconnected":
        rules.append(("HW_OFFLINE_FAILURE", "hardware", "high", "Workstation unreachable / link disconnected", "Connectivity or power interruption is suspected; physical check needed."))
    if telemetry.get("hardwareSensorWarning"):
        rules.append(("HW_SENSOR_WARNING", "hardware", "high", "Hardware sensor warning", str(telemetry["hardwareSensorWarning"])))
    if (telemetry.get("memoryUsagePercent") or 0) >= limits["ramCriticalThresholdPercent"]:
        rules.append(("SW_HIGH_RAM", "software", "high", "Critical memory utilization", f"RAM reached {telemetry['memoryUsagePercent']}%"))
    if (telemetry.get("diskUsagePercent") or 0) >= limits["diskCriticalThresholdPercent"]:
        rules.append(("SW_LOW_DISK", "software", "high", "Low available system disk space", f"Disk reached {telemetry['diskUsagePercent']}%"))
    if telemetry.get("applicationFailureCount", 0) >= limits["appFailureCountThreshold"]:
        rules.append(("SW_APP_CRASH_LOOP", "software", "high", "Repeated application failures", telemetry.get("errorEventSummary") or "Repeated application failures"))
    if telemetry.get("serviceStatus") in {"degraded", "crashed"}:
        rules.append(("SW_SERVICE_CRASH", "software", "high", "System service degraded", telemetry.get("errorEventSummary") or "Service health is abnormal"))
    if (telemetry.get("cpuUsagePercent") or 0) >= limits["cpuHighThresholdPercent"]:
        rules.append(("SW_HIGH_CPU", "software", "medium", "Sustained high CPU load", f"CPU reached {telemetry['cpuUsagePercent']}%"))
    return rules


def detect(computer, telemetry: dict, db) -> list[dict]:
    settings = db.get(SettingsRecord, 1)
    limits = settings.values.get("detectionThresholds") if settings else None
    faults = []
    for rule_id, category, priority, title, description in matched_rules(computer, telemetry, limits):
        existing = db.scalar(select(Issue.id).where(Issue.computer_id == computer.id, Issue.detection_rule_id == rule_id, Issue.status != "resolved").limit(1))
        if existing is None:
            faults.append({"ruleId": rule_id, "category": category, "priority": priority, "title": title, "description": description, "evidence": [f"Simulated telemetry for {computer.hostname}.", description]})
    return faults
