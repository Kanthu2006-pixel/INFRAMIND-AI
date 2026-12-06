from typing import Any


def diagnose(issue: dict[str, Any], telemetry: dict[str, Any] | None) -> dict[str, Any]:
    evidence = list(issue.get("evidence", []))
    category = issue["category"]
    if telemetry is None or not evidence:
        return {"evaluatedAt": "", "confidence": "insufficient", "processingState": "Unavailable", "suggestedCause": "Insufficient simulated evidence to identify a likely cause.", "workflowSummary": "Further investigation required.", "evidence": evidence, "suggestedSteps": ["Collect a fresh simulated telemetry snapshot.", "Inspect the workstation locally if it remains unreachable."], "summary": "No probable cause assigned because evidence is insufficient.", "requiresHardwareInspection": category == "hardware", "insufficientEvidenceReason": "No current telemetry evidence is available.", "uncertaintyNote": "The rule-based prototype cannot confirm a fault from missing evidence.", "isAdvisoryOnly": True}
    if category == "hardware":
        warning = telemetry.get("hardwareSensorWarning")
        cause = warning or "Possible power, network connector, cooling, or peripheral hardware fault."
        return {"evaluatedAt": "", "confidence": "moderate", "processingState": "Completed", "suggestedCause": cause, "suspectedFault": f"Suspected hardware issue: {issue['title']} (not confirmed)", "workflowSummary": "Notify assigned Lab Technician and Super Admin; perform physical inspection.", "evidence": evidence, "suggestedSteps": ["Inspect workstation connectors and hardware indicators in person.", "Record physical findings before changing issue status."], "summary": "Simulated evidence suggests a hardware concern requiring physical inspection.", "requiresHardwareInspection": True, "uncertaintyNote": "Telemetry cannot physically confirm hardware failure.", "isAdvisoryOnly": True}
    ram = telemetry.get("memoryUsagePercent")
    disk = telemetry.get("diskUsagePercent")
    failures = telemetry.get("applicationFailureCount", 0)
    if ram is not None and ram >= 90:
        cause, confidence = "Potential memory pressure from a runaway process or application leak.", "high"
        steps = ["Review local process memory use and application logs.", "Request approval before cleanup, then collect follow-up simulated telemetry."]
    elif disk is not None and disk >= 90:
        cause, confidence = "Potential storage pressure from temporary files or package caches.", "high"
        steps = ["Review disk usage locally and identify candidate temporary data.", "Obtain an authorized decision before cleanup and verify with a new snapshot."]
    elif failures >= 3 or telemetry.get("serviceStatus") == "crashed":
        cause, confidence = telemetry.get("errorEventSummary") or "Repeated application or service startup failures.", "high"
        steps = ["Review application and service logs against the approved lab image.", "Obtain an authorized decision before configuration changes."]
    elif telemetry.get("networkStatus") == "disconnected":
        cause, confidence = "Network path or workstation connectivity failure is possible.", "moderate"
        steps = ["Check local network link and collect another simulated heartbeat.", "Do not change workstation configuration without authorization."]
    else:
        cause, confidence = "Evidence does not isolate a specific software cause.", "insufficient"
        steps = ["Collect recent logs and another telemetry snapshot before selecting remediation."]
    insufficient = confidence == "insufficient"
    return {"evaluatedAt": "", "confidence": confidence, "processingState": "Completed", "suggestedCause": cause, "workflowSummary": "Software change requires one approval from an authorized role.", "evidence": evidence, "suggestedSteps": steps, "summary": "Rule-based advisory diagnosis using simulated telemetry.", "requiresHardwareInspection": False, "insufficientEvidenceReason": "No configured diagnostic rule matched available evidence." if insufficient else None, "uncertaintyNote": "Likely cause only; validate with local evidence." if not insufficient else "No certainty claim is made.", "isAdvisoryOnly": True}
