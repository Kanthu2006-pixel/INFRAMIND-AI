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
- **Lab Systems (`/lab-technician/lab-systems`)**: Lab Technicians register individual workstations and bulk-upload CSV inventories (with template download, column/row validation, and duplicate detection) restricted exclusively to their assigned laboratory. Computer telemetry statuses remain simulated prototype values.
- **Issue Categorization & Approval Permissions**: Issues across all three roles use `Hardware Issue` or `Software Issue`. Hardware repair requests may only be approved or rejected by **Super Admin**; Software repair requests may be approved or rejected by **Lab Technician** or **Faculty** (approval by either authorized role is sufficient), enforced in both UI and `mockLabApiService`.
- **Laboratory-Based Notification Routing & Gmail Status**: Issue reports, simulated AI diagnostic state transitions (`Queued`, `Running`, `Completed`, `Failed`, `Unavailable`, `Pending Approval`, `Executing`, `Verified`), and repair approvals generate deduplicated in-app notifications routed to the responsible laboratory's assigned technician and authorized approval roles. Outbound Gmail delivery is documented as pending backend and email-service integration via `EmailNotificationTransport`.
