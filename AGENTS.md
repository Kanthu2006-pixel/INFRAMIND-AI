# Campus-Lab-AI Agent Instructions

## Purpose and roles
Campus-Lab-AI helps authorized campus staff monitor laboratory computers, understand system issues, coordinate troubleshooting, and assist with repairs. The only application roles are Super Admin, Lab Technician, and Faculty. Do not add IT Administrator or student accounts.

## Approved technical decisions
The frontend uses React, TypeScript, Vite, Tailwind CSS, React Router, selective shadcn/ui components when needed, and npm. SQLite is the approved database for the initial local backend prototype. The backend prototype has not started. Do not introduce Docker, backend implementation, authentication, AI provider integration, or monitoring agents during initialization.

## Agent responsibilities
- Codex is lead engineer and orchestrator for repository setup, architecture, documentation, backend and AI work in authorized phases, integration, and final review.
- Antigravity owns UI/UX design and frontend implementation after handoff.
- Cline owns integration, debugging, configuration verification, and testing.
- The project owner makes final decisions and approves major changes.

## Development rules
All contributors follow this file. Coordinate manually through `workspace/handoffs/` and Git. Do not assume agents can communicate or control one another. Avoid simultaneous edits to the same files. Keep changes within the current task, avoid unnecessary dependencies, and verify relevant commands before reporting completion. Do not change approved architecture without project-owner approval.
