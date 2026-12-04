# Three-Day Competition Prototype Plan

The goal is a locally runnable, honest demonstration of simulated lab telemetry and an auditable issue-to-repair-approval workflow. This is a time-boxed prototype, not production infrastructure. Keep the existing frontend and role shell intact. All application data and API contracts must use only Super Admin, Lab Technician, and Faculty.

## Day 1 — Contracts, backend, and persistent demo data

- Confirm backend runtime availability before selecting the implementation. FastAPI with SQLite remains preferred if Python can be provisioned in the available environment. Do not switch architecture without explaining the need and obtaining project-owner approval.
- Define versioned shared request/response contracts and document serialization, role names, issue lifecycle states, approval states, diagnostic evidence, and errors.
- Implement SQLite schema, deterministic seed data, labs/computers, simulated telemetry, users/roles, issues, audit events, and API health check.
- Acceptance gate: clean database initialization and repeatable seed, API starts locally, health/inventory/issue endpoints return typed documented shapes.

## Day 2 — Issue lifecycle, diagnostics, and repair approval

- Implement issue reporting, assignment, status updates, evidence collection, deterministic rule-based diagnostic suggestions, confidence/evidence and insufficient-evidence behavior, hardware inspection flagging, repair approval/rejection, and audit writes.
- Keep all repair actions advisory. No remote repair or destructive operation.
- Antigravity implements the issue workflow and role dashboards against the agreed contracts without changing shared contract/backend files.
- Acceptance gate: demonstrate a seeded or newly reported issue from report through diagnosis, approval decision, status change, and audit history.

## Day 3 — Integration, verification, and demo readiness

- Cline integrates frontend and backend, verifies request/response behavior, debugs issues, and runs frontend/backend checks.
- Antigravity completes role-specific dashboard surfaces and labels simulated telemetry honestly.
- Codex reviews architecture, contract consistency, data persistence, role coverage, safe approval flow, and documented startup steps.
- Acceptance gate: frontend lint/build pass, backend tests/startup/database/API/sample-data checks pass, and the competition workflow can be shown locally.

## Scope controls

Defer production authentication, real endpoint monitoring, remote repair, deployment, and advanced AI integrations. Do not create additional roles. Do not edit Antigravity-owned screens while Antigravity is actively working. Coordinate changes and ownership through `workspace/handoffs/` and Git. A task is complete only after its acceptance criteria and verification command pass.
