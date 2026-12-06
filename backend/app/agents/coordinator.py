from ..services import run_monitoring


class AgentCoordinator:
    """Coordinates monitoring, detection, diagnosis, recommendation and routing services."""

    def run_cycle(self, db, actor=None, lab_ids=None, trigger="manual_scan"):
        return run_monitoring(db, actor, lab_ids, trigger)

    def run_fault_simulation(self, db, actor, preset: str, target_lab_id: str | None = None):
        from sqlalchemy import select

        from ..models import Computer, Telemetry

        query = select(Computer).order_by(Computer.id)
        if target_lab_id:
            query = query.where(Computer.lab_id == target_lab_id)
        computer = db.scalars(query).first()
        if not computer:
            raise ValueError("No computer is available in the selected laboratory")
        previous = max(computer.telemetry, key=lambda item: item.observed_at, default=None)
        values = dict(previous.values if previous else {})
        if preset in {"software_fault", "common_software_outbreak"}:
            values.update(memoryUsagePercent=97, applicationFailureCount=4, serviceStatus="degraded", errorEventSummary="Simulated repeated application failure")
        else:
            values["hardwareSensorWarning"] = "Simulated thermal sensor warning"
        values.update(isSimulated=True, lastHeartbeatLabel="Fault injected for demonstration (Simulated)")
        target_computers = [computer]
        if preset == "common_software_outbreak":
            target_computers.extend(db.scalars(select(Computer).where(Computer.lab_id == computer.lab_id, Computer.id != computer.id)).all())
        for target in target_computers:
            db.add(Telemetry(computer_id=target.id, values=values, is_simulated=True))
        db.commit()
        return run_monitoring(db, actor, {computer.lab_id}, "demo_fault_simulation")
