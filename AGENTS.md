# Campus-Lab-AI Agent Instructions

## Purpose and roles
Campus-Lab-AI helps authorized campus staff monitor laboratory computers, understand system issues, coordinate troubleshooting, and assist with repairs. The only application roles are Super Admin, Lab Technician, and Faculty. Do not add IT Administrator or student accounts.

## Approved technical decisions
The frontend uses React, TypeScript, Vite, Tailwind CSS, React Router, selective shadcn/ui components when needed, and npm. The backend uses Python 3.12, FastAPI, SQLite, SQLAlchemy, and Pydantic for the competition prototype. Telemetry and rule-based diagnosis are simulated. Do not introduce Docker, production deployment, real endpoint monitoring, remote repairs, or external AI providers unless approved by the project owner.

## Agent responsibilities
- Codex is lead engineer and orchestrator for repository setup, architecture, documentation, backend and AI work in authorized phases, integration, and final review.
- Antigravity owns UI/UX design and frontend implementation after handoff.
- Cline owns integration, debugging, configuration verification, and testing.
- The project owner makes final decisions and approves major changes.

## Development rules
All contributors follow this file. Coordinate manually through `workspace/handoffs/` and Git. Do not assume agents can communicate or control one another. Avoid simultaneous edits to the same files. Keep changes within the current task, avoid unnecessary dependencies, and verify relevant commands before reporting completion. Do not change approved architecture without project-owner approval.
