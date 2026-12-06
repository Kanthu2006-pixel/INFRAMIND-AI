from sqlalchemy import select
from uuid import uuid4

from ..models import Computer, MonitoringEvent, Telemetry, utcnow


def sample_cycle(db, lab_ids: set[str] | None = None):
    statement = select(Computer).order_by(Computer.id)
    if lab_ids is not None:
        statement = statement.where(Computer.lab_id.in_(lab_ids))
    result = []
    for computer in db.scalars(statement).all():
        previous = max(computer.telemetry, key=lambda row: row.observed_at, default=None)
        values = dict(previous.values if previous else {})
        values.update(lastHeartbeatLabel="Monitoring cycle sample (Simulated)", isSimulated=True)
        db.add(Telemetry(computer_id=computer.id, values=values, is_simulated=True, observed_at=utcnow()))
        db.add(MonitoringEvent(id=f"MON-{uuid4().hex[:12]}", computer_id=computer.id, event_type="simulated_telemetry_sample", evidence=values, is_simulated=True))
        result.append((computer, values))
    db.flush()
    return result
