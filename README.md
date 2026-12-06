# INFRAMIND AI

Campus-Lab-AI is a campus laboratory monitoring and AI troubleshooting competition prototype for Super Admin, Lab Technician, and Faculty users. It uses the existing React/TypeScript/Vite frontend with a local Python 3.12, FastAPI, SQLAlchemy, and SQLite backend.

Monitoring data and agent decisions are simulated. Diagnosis is deterministic and evidence-based. The application does not connect to real computers or execute remote repairs.

## Run locally

See [backend/README.md](backend/README.md) for Python environment setup, dependencies, database setup, demo credentials, and backend startup. Run the frontend separately with:

```powershell
cd frontend
npm run dev
```

Use `frontend/.env.example` to configure the API base URL. See [docs/API-Contracts.md](docs/API-Contracts.md) and [AGENTS.md](AGENTS.md) for API conventions and project rules.
