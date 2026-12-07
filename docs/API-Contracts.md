# INFRAMIND AI API Contract v1

The backend uses authenticated identity from JWT claims. Legacy actor role/name/lab identifiers in mutation payloads are never treated as authority. JSON uses camelCase and preserves the domain in frontend/src/types/labContract.ts. The REST adapter assembles endpoint resources into the existing WorkspaceDataset shape.

## Contract decisions

- The only roles are Super Admin, Lab Technician and Faculty. A Lab Technician has exactly one assigned laboratory.
- Issue statuses remain open, assigned, in_progress and resolved. Approval authorizes a later action but never marks an issue resolved. Rejection leaves it unresolved.
- Diagnostic processing states remain compatible with the frontend. Executing cannot be set by an API call. Verification outcome is distinct: verified, failed or inconclusive. Software resolution requires verified simulated post-action evidence. Hardware resolution requires Hardware Verified Physically and recorded findings.
- All telemetry carries isSimulated=true. No actual endpoint monitoring or remote repair exists.
- XLSX rows continue to be parsed by the existing frontend and posted as JSON records. Backend validates all rows and enforces technician lab scope.

## Authentication

- POST /api/v1/auth/register — Super Admin or technician registration; technician requires a valid assigned lab.
- POST /api/v1/auth/login — username/email plus password; returns accessToken, tokenType, expiresIn, user.
- POST /api/v1/auth/faculty-login — configured shared demonstration credential.
- GET /api/v1/auth/me — authenticated StaffUserRecord.
- Frontend stores the bearer token and minimal session metadata in localStorage. A 401 from a protected API request clears the client session; selecting another role signs out and requires that role to authenticate. No role-preview authorization path exists.

## Reads

- GET /api/v1/workspace — WorkspaceDataset snapshot.
- GET /api/v1/labs, /computers, /issues, /notifications, /audit-logs — resource views; technician responses are scoped to the assigned lab.
- GET /api/v1/health — API and database health.
- GET /api/v1/email-deliveries — persisted SMTP outcomes; Super Admin only.

## Operations

- POST /api/v1/monitoring/cycles and POST /api/v1/monitoring/simulate/{preset}.
- POST /api/v1/telemetry/{computerId} accepts a simulated telemetry sample for authorized Super Admin or Lab Technician users.
- POST /api/v1/computers and POST /api/v1/computers/import, PATCH /api/v1/computers/{id}.
- POST /api/v1/issues, PATCH /api/v1/issues/{id}/status, PATCH /api/v1/issues/{id}/assignment, POST /api/v1/issues/{id}/diagnose.
- POST /api/v1/issues/{id}/software-decision and PATCH /api/v1/issues/{id}/physical-inspection.
- POST /api/v1/issues/{id}/verify requires an approved software issue, records one simulated outcome with authenticated actor and timestamp, and returns the refreshed issue. Verified resolves it; failed/inconclusive remains unresolved. Duplicate attempts return 409. No repair action is executed.
- PATCH /api/v1/issues/{id}/physical-inspection is a one-time save per hardware issue. After it is saved, another submission returns 409; history retains the saved inspection event.
- POST /api/v1/notifications/{id}/read and POST /api/v1/notifications/read-all.
- POST /api/v1/users, PATCH /api/v1/users/{id}, PATCH /api/v1/settings.
- POST /api/v1/workspace/reset-demo is Super Admin only.

FastAPI generates OpenAPI at /openapi.json and interactive documentation at /docs. Errors use FastAPI's standard detail response.

## Optional email transport

In-app notification records are independent of email. Event notifications attempt delivery through the server-side SMTP adapter only when `SMTP_ENABLED` and required server-side SMTP settings are present. Delivery outcomes are persisted and exposed to Super Admin; SMTP credentials must never be placed in frontend configuration. The prototype has no Gmail credential configured, so delivery remains disabled.
