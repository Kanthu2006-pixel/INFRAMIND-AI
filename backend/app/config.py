from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_env: str = "development"
    database_url: str = "sqlite:///./inframind.db"
    jwt_secret: str = "local-development-only-change-this-secret"
    access_token_minutes: int = 720
    frontend_origin: str = "http://localhost:5173"
    seed_demo_data: bool = True
    faculty_demo_username: str = "faculty.demo"
    faculty_demo_password: str = "InfraFaculty#2026"
    super_admin_username: str = "superadmin"
    super_admin_email: str = "a.sharma@inframind.edu"
    super_admin_password: str = "InfraAdmin#2026"
    technician_username: str = "technician"
    technician_email: str = "r.nair@inframind.edu"
    technician_password: str = "InfraTech#2026"
    technician_lab_id: str = "lab-cs-101"
    super_admin_setup_code: str = "INFRAMIND-ADMIN-2026"
    smtp_enabled: bool = False
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from_email: str = ""
    smtp_starttls: bool = True

    @property
    def smtp_ready(self) -> bool:
        return bool(self.smtp_enabled and self.smtp_host and self.smtp_username and self.smtp_password and self.smtp_from_email)
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
