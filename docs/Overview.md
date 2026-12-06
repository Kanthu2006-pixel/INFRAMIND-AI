# Project Overview

Campus-Lab-AI is a Campus Lab Monitoring and AI Troubleshooting System for authorized campus staff. It will support monitoring laboratory computers, understanding system issues, coordinating troubleshooting, and assisting with repairs.

## Roles

- Super Admin
- Lab Technician
- Faculty

## Current foundation

The application is presented as **INFRAMIND AI** (*Detect · Diagnose · Resolve*) with the existing React/TypeScript/Vite frontend and a local Python 3.12, FastAPI, SQLAlchemy, SQLite backend. FastAPI serves the frontend's camelCase workspace contract through an authenticated REST adapter. Telemetry and agent outputs are simulated, diagnosis is deterministic, and the system does not perform remote repairs. Server-side SMTP is configurable but disabled until credentials are supplied; in-app notifications remain active.

## Implemented Prototype Workflows

- **Role Entry & Lab Technician Assignment**: Super Admin and Lab Technician registration/login use backend Argon2 password hashes and JWT authentication, with a shared Faculty demo credential. Every Lab Technician is assigned to **exactly one laboratory**, editable only by Super Admin in User Management.
- **Lab Systems (`/lab-technician/lab-systems`)**: Lab Technicians register individual workstations and bulk-upload Excel (`.xlsx`) workbooks (with `.xlsx` template download, column/row validation, and duplicate detection) restricted exclusively to their assigned laboratory. Computer telemetry statuses remain simulated prototype values.
- **AI-First Monitoring, Fault Detection & Rule-Based Diagnosis**: `AI_DETECTED` is the primary issue source. Simulated telemetry scans inspect CPU/RAM/Disk utilization, service status, application crash counters, network link state, and hardware sensor indicators against settings thresholds, prevent active duplicate detections, collect evidence, assign confidence and uncertainty notes, and trigger category workflows automatically.
- **Supplementary Manual Reporting (`USER_REPORTED`)**: All three roles can still manually submit observed issues; submissions are marked `USER_REPORTED`, kept distinct from automated detection scans (`detectionHistory`), and automatically evaluated by the diagnostic engine.
- **Role Dashboards & Issue & Solution**: All three dashboards (`Super Admin`, `Lab Technician` strictly scoped to assigned laboratory, `Faculty`) read backend-persisted simulated telemetry/detections without Quick Actions; `Issue & Solution` defaults to `AI Detected` issues while supporting `All Issues`, `User Reported`, `Software Approvals`, and `Detection History`.
- **Grouped Laboratory Notifications & Email Status**: Hardware notifications route to the assigned technician and Super Admin; software events are available to the three approved roles. The frontend can group related notifications while retaining individual issues and histories. A server-side SMTP adapter records delivery outcomes and remains disabled until configured credentials and recipient email mappings are present.\n