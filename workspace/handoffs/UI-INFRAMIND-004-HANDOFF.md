# Handoff Note: Antigravity -> Codex & Cline (`UI-INFRAMIND-004`)

## Scope Completed

The frontend prototype in `frontend/` has been refactored into **INFRAMIND AI** with an **AI-first fault detection and resolution workflow**:

`Computer Monitoring -> AI Fault Detection -> Evidence Collection -> AI Diagnosis -> Software Approval / Hardware Notification -> Next Action -> Resolution Tracking -> Verification`

All changes remain strictly frontend-only (`localStorage`-backed mock API service in `frontend/src/services/labApiService.ts`), preserving the 3 approved roles (`Super Admin`, `Lab Technician`, `Faculty`) with zero Docker/backend/authentication-provider dependencies introduced.

## Key Modules & Contracts for Backend Alignment (`CONTRACT-001` / `API-001` / `INT-001`)

1. **Typed Frontend Contract (`frontend/src/types/labContract.ts`)**
   - `IssueSource`: `'AI_DETECTED' | 'USER_REPORTED'` (`detectionRuleId`, `observedCondition`, `detectedAt` on `IssueRecord`).
   - `DetectionRunRecord` & `DetectionThresholds`: configurable CPU, RAM, Disk, and App Failure Count thresholds (`SettingsPage.tsx`) plus separate `detectionHistory` table (`Detection History` tab in `IssueSolutionPage.tsx`).
   - `SoftwareApprovalRecord` (`pending | approved | rejected`, `nextActionLabel`) and `PhysicalInspectionRecord` (`suspectedFault`, `findings`, `PhysicalInspectionStatus`).
   - `AppNotification`: includes `issueSource`, `eventKey`, `labId`, and `emailDeliveryStatus: 'pending_backend_integration'` grouped via `buildGroupedNotificationFeed` in `frontend/src/services/notificationService.ts`.

2. **Monitoring & Diagnostic Engine (`frontend/src/services/monitoringDetectionEngine.ts`)**
   - `detectAbnormalConditionsForComputer`: deterministic rule-based scanner for CPU, RAM, Disk, degraded service status, repeated application crashes, network disconnects, workstation offline status, and hardware sensor alerts.
   - `findActiveDuplicateDetection`: skips already-active (`open`, `assigned`, `in_progress`) issues sharing `computerId + detectionRuleId`.
   - `evaluateUnifiedDiagnostic`: collects simulated telemetry evidence and generates advisory probable cause, confidence (`high | moderate | insufficient`), uncertainty disclaimer, and next-step actions for both `AI_DETECTED` faults and supplementary `USER_REPORTED` submissions.

3. **Category & Role Rules**
   - **Software Issues**: automatically receive `pending` approval state; `Super Admin`, `Lab Technician` (scoped to assigned lab), and `Faculty` have direct single-decision Approve/Reject authority. Approving transitions status to `in_progress` and records `nextActionLabel` (next repair stage authorization) without falsely claiming automated remote execution; rejecting keeps `status: 'in_progress'`.
   - **Hardware Issues**: no Approve/Reject controls; automatically routed to the lab's assigned technician and Super Admin for physical inspection (`physicalInspection`).
   - **UI Rules**: internal `ISS-*` identifiers are hidden across visible UI surfaces; Excel `.xlsx` workstation import is handled via `frontend/src/utils/xlsxComputerImport.ts` (`exceljs`); brand mark uses the inline `BrandLogo` typographic badge placeholder.

## Verification Status

- `cd frontend; npm run lint` (`oxlint`): 0 warnings, 0 errors across 60 files.
- `cd frontend; npm run build` (`tsc -b && vite build`): 66 modules transformed cleanly (`exit code 0`).
- Automated headless Chrome CDP verification (`verify-ai-first.mjs`): verified Super Admin, Lab Technician (scoped to `CS-101`), Faculty dashboards, default `AI Detected` view, hidden `ISS-*` IDs, Software approval next-stage gating, Hardware zero-button enforcement, Detection History duplicate prevention (`dup skipped`), supplementary `USER_REPORTED` auto-diagnosis, `390x844` responsive overflow (`false`), and zero runtime exceptions.

## Next Recommended Actions (Codex / Cline)

- **`CONTRACT-001` / `API-001` (Codex)**: Mirror `frontend/src/types/labContract.ts` schemas (including `IssueSource`, `DetectionRunRecord`, `DetectionThresholds`, and category-specific `softwareApproval` / `physicalInspection`) once Python/SQLite or approved local runtime is available.
- **`INT-001` / `QA-001` (Cline)**: Replace `mockLabApiService` calls behind `frontend/src/context/LabDataContext.tsx` with HTTP endpoints after backend readiness.
