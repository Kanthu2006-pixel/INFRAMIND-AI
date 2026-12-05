# Project Overview

Campus-Lab-AI is a Campus Lab Monitoring and AI Troubleshooting System for authorized campus staff. It will support monitoring laboratory computers, understanding system issues, coordinating troubleshooting, and assisting with repairs.

## Roles

- Super Admin
- Lab Technician
- Faculty

## Current foundation

The repository starts with a React and TypeScript frontend using Vite, Tailwind CSS, and React Router, operating as **INFRAMIND AI** (*Detect · Diagnose · Resolve*). Detailed backend implementation, live monitoring agents, and external email delivery belong to later owner-approved phases. SQLite is the chosen database for an initial local backend prototype.

## Implemented Prototype Workflows

- **Role Entry & Lab Technician Assignment**: Super Admin and Lab Technician sign-up/login plus shared demo Faculty sign-in stored in browser `localStorage`. Every Lab Technician is assigned to **exactly one laboratory**, editable only by Super Admin in User Management.
- **Lab Systems (`/lab-technician/lab-systems`)**: Lab Technicians register individual workstations and bulk-upload Excel (`.xlsx`) workbooks (with `.xlsx` template download, column/row validation, and duplicate detection) restricted exclusively to their assigned laboratory. Computer telemetry statuses remain simulated prototype values.
- **AI-First Monitoring, Fault Detection & Rule-Based Diagnosis (`monitoringDetectionEngine.ts` + `labApiService.ts`)**: `AI_DETECTED` is the primary issue source. Simulated telemetry scans inspect CPU/RAM/Disk utilization, service status, application crash counters, network link state, and hardware sensor indicators against configurable thresholds in Settings, prevent active duplicate detections, collect evidence, assign rule-based confidence and uncertainty notes, and trigger category workflows automatically.
- **Supplementary Manual Reporting (`USER_REPORTED`)**: All three roles can still manually submit observed issues; submissions are marked `USER_REPORTED`, kept distinct from automated detection scans (`detectionHistory`), and automatically evaluated by the diagnostic engine.
- **Role Dashboards & Issue & Solution**: All three dashboards (`Super Admin`, `Lab Technician` strictly scoped to assigned laboratory, `Faculty`) read live `LabDataContext` telemetry/detections without Quick Actions; `Issue & Solution` defaults to `AI Detected` issues while supporting `All Issues`, `User Reported`, `Software Approvals`, and `Detection History`.
- **Grouped Laboratory Notifications & Gmail Status**: Similar issues within the same laboratory, category, normalized symptom/diagnostic pattern, and configurable time window present as a single grouped notification (e.g., `"Common Software Issue Detected — N Computers Affected"`) with a `"View Grouped Issues"` action while keeping every individual issue record, diagnostic, status, and decision completely separate. Outbound Gmail delivery remains pending backend email-service integration via `EmailNotificationTransport`.
