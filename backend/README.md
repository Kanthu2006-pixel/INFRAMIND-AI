# INFRAMIND AI Backend

Local competition prototype using Python 3.12, FastAPI, SQLAlchemy, Pydantic, and SQLite. Telemetry and agent output are simulated and deterministic. No remote monitoring or repair execution is performed.

## Setup

From the repository root in PowerShell:

```powershell
& 'C:\Users\Kanth\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe' -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
Copy-Item backend/.env.example backend/.env
Set-Location backend
.venv/Scripts/python.exe -m uvicorn app.main:app --reload
```

The API listens on port 8000. Open `http://localhost:8000/docs` for the generated OpenAPI UI. Set `JWT_SECRET` and demo passwords in `backend/.env` to private local values before use. The checked-in example credentials are competition demo defaults only.

## Demo logins

The demo accounts are seeded from environment settings when the database is first initialized. Default example usernames are `superadmin`, `technician`, and `faculty.demo`. Passwords are the values in `backend/.env.example`. The technician is assigned to exactly one seeded laboratory. Change these demonstration values for local use.

## Run the frontend

In a second terminal from the repository root:

```powershell
cd frontend
npm run dev
```

The frontend REST adapter uses `VITE_API_BASE_URL`, defaulting to `http://localhost:8000/api/v1`. Set this in `frontend/.env.local` to override it. All telemetry and diagnostic follow-up evidence are simulated. No remote repair is executed.

## Authentication and outbound email

The frontend stores the API access token and non-secret display metadata in local storage. The token is sent as a Bearer token on API requests; a 401 response clears the stored session and redirects protected role pages to login. Changing the role in the header ends the current session and requires login for the selected role. Faculty use the shared demo credential configured by `FACULTY_DEMO_USERNAME` and `FACULTY_DEMO_PASSWORD`.

In-app notifications work without email configuration. The server includes an optional SMTP adapter, disabled by default. To enable a Gmail SMTP relay, set `SMTP_ENABLED=true`, `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USERNAME`, `SMTP_PASSWORD` (a Google app password), `SMTP_FROM_EMAIL`, and `SMTP_STARTTLS=true` in the backend `.env`. Do not put these credentials in frontend variables or commit them. Configure each recipient's email in the user records. Delivery outcomes (`sent`, `failed`, `disabled`) are persisted and available to Super Admin at `GET /api/v1/email-deliveries`. No email is sent until SMTP is enabled and all required server-side fields are present.
