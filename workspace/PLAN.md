# INFRAMIND AI Competition Prototype Plan

## Approved contract decisions

- Preserve the existing React UI and camelCase domain in frontend/src/types/labContract.ts. The REST adapter consumes resource endpoints and returns the existing WorkspaceDataset shape.
- Use Python 3.12, FastAPI, SQLAlchemy 2, Pydantic 2, and SQLite. Python 3.12.16 and pinned dependencies are verified in backend/.venv.
- Derive acting role and identity only from authenticated JWT claims.
- Preserve the existing client-parsed XLSX rows and validate rows, duplicates, and lab scope server-side.
- Keep issue state values compatible. Approval does not resolve an issue. Software resolution requires simulated verification evidence. Hardware resolution requires inspection findings.
- Telemetry is always simulated. Diagnosis is deterministic. No remote repair is executed.

## Phases and verification gates

1. Runtime, repository and complete frontend contract audit — complete.
2. Database models, relationships, safe initialization, seed data, and WorkspaceDataset serializer — complete; fresh initialization and persistence verified by tests.
3. Authentication, hashing, JWT, exactly-one-lab technician constraints, and role scoping — complete; auth and access tests pass.
4. Monitoring, detection, diagnosis, resolution recommendation, verification, and orchestration — complete; simulated workflow and duplicate prevention tested.
5. REST operations, parsed XLSX import, issue/audit/notification/history APIs — complete; endpoint tests pass.
6. Existing frontend context/auth connected to REST adapter — complete; build, lint, CORS, and live API request verified.
7. Final database/startup/API/docs/frontend verification and demo handoff — complete. Health, OpenAPI, authentication, workspace, simulated detection, approval, CORS, backend tests, frontend lint/build, and dependency checks passed.
8. Remediation verification correction — complete. The UI uses the dedicated verification endpoint rather than diagnostic-state and direct status updates. Success, failure, actor/timestamp persistence, and duplicate prevention are covered by backend tests and live API checks. Hardware inspection remains a one-time save and is verified separately.

## Scope limitations

No production deployment, real endpoint monitoring, actual repair execution, or external AI provider. User directory creation is supported. Account registration and password policy remain prototype flows. SQLite schema creation uses SQLAlchemy create_all and does not provide migration tooling. Optional SMTP email requires private server-side relay credentials and recipient mappings; it remains disabled while those are absent. In-app notifications work independently.\n
8. Remediation verification correction — complete. The UI now uses the dedicated verification endpoint rather than diagnostic-state and direct status updates. Success, failure, actor/timestamp persistence, and duplicate prevention are covered by backend tests and live API checks. Hardware inspection remains one-time-save and is verified separately.
