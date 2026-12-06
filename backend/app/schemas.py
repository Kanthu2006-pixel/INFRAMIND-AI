from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

Role = Literal["Super Admin", "Lab Technician", "Faculty"]


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str
    username: str = Field(min_length=3, max_length=80)
    password: str = Field(min_length=8, max_length=200)
    role: Literal["Super Admin", "Lab Technician"]
    department: str = "Campus Laboratory Operations"
    assignedLabId: str | None = None
    setupCode: str | None = None

    @model_validator(mode="after")
    def technician_requires_lab(self):
        if self.role == "Lab Technician" and not self.assignedLabId:
            raise ValueError("Lab Technician must have exactly one assigned laboratory")
        if self.role == "Super Admin" and self.assignedLabId:
            raise ValueError("Super Admin cannot have a technician laboratory assignment")
        return self


class UserCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str
    role: Role
    department: str = "Campus Laboratory Operations"
    assignedLabId: str | None = None


class LoginRequest(BaseModel):
    identifier: str
    password: str
    role: Role | None = None


class FacultyLoginRequest(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    id: str
    name: str
    email: str
    username: str
    role: Role
    department: str
    assignedLabId: str | None
    isActive: bool
    createdAt: str

    model_config = ConfigDict(from_attributes=True)


class TokenOut(BaseModel):
    accessToken: str
    tokenType: str = "bearer"
    expiresIn: int
    user: UserOut


class IssueCreate(BaseModel):
    computerId: str
    title: str = Field(min_length=4, max_length=200)
    description: str = Field(min_length=5, max_length=4000)
    category: Literal["hardware", "software"]
    priority: Literal["low", "medium", "high"]


class ComputerCreate(BaseModel):
    id: str
    hostname: str
    labId: str
    ipAddress: str = "0.0.0.0"
    osName: str = "Windows"
    osVersion: str = "11"
    processor: str = "Campus CPU"
    ram: str = "16 GB"
    storage: str = "512 GB SSD"
    additionalSpecs: str = ""
    seatLabel: str = "Workstation Bay"
    status: Literal["online", "offline", "maintenance"] = "online"


class ComputerImport(BaseModel):
    labId: str
    actorLabId: str | None = None
    actorName: str | None = None
    fileName: str = "lab-computers.xlsx"
    totalRows: int = 0
    failedCount: int = 0
    computers: list[ComputerCreate]


class DecisionRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    decisionNote: str = ""


class InspectionRequest(BaseModel):
    inspectionStatus: Literal["Not Started", "Inspection Scheduled", "In Progress", "Physical Fault Confirmed", "Hardware Verified Physically", "Parts Replacement Needed"]
    findings: str = ""


class VerificationRequest(BaseModel):
    outcome: Literal["verified", "failed", "inconclusive"]
    evidence: str = Field(min_length=5, max_length=4000)


class StatusRequest(BaseModel):
    status: Literal["open", "assigned", "in_progress", "resolved"]


class AssignmentRequest(BaseModel):
    assigneeName: str


class SimulationRequest(BaseModel):
    targetLabId: str | None = None


class TelemetryInput(BaseModel):
    cpuUsagePercent: float | None = Field(default=None, ge=0, le=100)
    memoryUsagePercent: float | None = Field(default=None, ge=0, le=100)
    diskUsagePercent: float | None = Field(default=None, ge=0, le=100)
    networkStatus: Literal["connected", "disconnected", "degraded"] = "connected"
    serviceStatus: Literal["healthy", "degraded", "crashed"] = "healthy"
    applicationFailureCount: int = Field(default=0, ge=0)
    hardwareSensorWarning: str | None = None
    errorEventSummary: str | None = None


class ReadAllRequest(BaseModel):
    pass
