"""Optional server-side SMTP transport. Disabled unless explicitly configured."""

from email.message import EmailMessage
import smtplib
import ssl

from .config import get_settings


def send_notification_email(recipient: str, subject: str, body: str) -> tuple[str, str]:
    settings = get_settings()
    if not settings.smtp_ready:
        return "disabled", "SMTP delivery is disabled or missing required server credentials."

    message = EmailMessage()
    message["From"] = settings.smtp_from_email
    message["To"] = recipient
    message["Subject"] = subject
    message.set_content(body)
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as client:
            client.ehlo()
            if settings.smtp_starttls:
                client.starttls(context=ssl.create_default_context())
                client.ehlo()
            client.login(settings.smtp_username, settings.smtp_password)
            client.send_message(message)
        return "sent", "SMTP server accepted the message."
    except (OSError, smtplib.SMTPException) as exc:
        # Do not persist SMTP responses, which may contain server or account details.
        return "failed", f"SMTP delivery failed ({type(exc).__name__})."
