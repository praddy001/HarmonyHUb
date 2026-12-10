from email.message import EmailMessage
from email.utils import parseaddr
import os
import smtplib
import ssl

import requests
from flask import current_app

BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"


class EmailConfigurationError(RuntimeError):
    pass


class EmailDeliveryError(RuntimeError):
    pass


def _brevo_api_key() -> str:
    return (os.environ.get("BREVO_API_KEY") or "").strip()


def _is_brevo_configured() -> bool:
    return bool(_brevo_api_key())


def _is_smtp_only_configured() -> bool:
    cfg = current_app.config
    return bool(cfg.get("MAIL_SERVER") and cfg.get("MAIL_USERNAME") and cfg.get("MAIL_PASSWORD"))


def is_smtp_configured() -> bool:
    """True if any email method (Brevo API or SMTP) is configured.

    The name is kept so existing imports elsewhere in the project keep working.
    """
    return _is_brevo_configured() or _is_smtp_only_configured()


def _send_via_brevo(to_email: str, full_name: str, subject: str, text_body: str, html_body: str) -> None:
    cfg = current_app.config
    raw_sender = cfg.get("MAIL_DEFAULT_SENDER") or cfg.get("MAIL_USERNAME") or ""
    sender_name, sender_email = parseaddr(raw_sender)
    if not sender_email:
        raise EmailConfigurationError(
            "MAIL_DEFAULT_SENDER must be set to the sender address verified in Brevo."
        )

    payload = {
        "sender": {"name": sender_name or "HarmonyHub", "email": sender_email},
        "to": [{"email": to_email, "name": full_name}],
        "subject": subject,
        "htmlContent": html_body,
        "textContent": text_body,
    }
    headers = {
        "api-key": _brevo_api_key(),
        "accept": "application/json",
        "content-type": "application/json",
    }

    response = requests.post(BREVO_API_URL, json=payload, headers=headers, timeout=15)
    if response.status_code >= 400:
        current_app.logger.error(
            "Brevo API error: status=%s body=%s", response.status_code, response.text[:300]
        )
        response.raise_for_status()


def _send_via_smtp(to_email: str, subject: str, text_body: str, html_body: str) -> None:
    cfg = current_app.config

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = cfg.get("MAIL_DEFAULT_SENDER") or cfg.get("MAIL_USERNAME")
    msg["To"] = to_email
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    host = cfg["MAIL_SERVER"]
    port = int(cfg["MAIL_PORT"])
    use_ssl = bool(cfg.get("MAIL_USE_SSL"))
    use_tls = bool(cfg.get("MAIL_USE_TLS"))

    context = ssl.create_default_context()
    if use_ssl:
        with smtplib.SMTP_SSL(host, port, timeout=15, context=context) as server:
            server.login(cfg["MAIL_USERNAME"], cfg["MAIL_PASSWORD"])
            server.send_message(msg)
    else:
        with smtplib.SMTP(host, port, timeout=15) as server:
            server.ehlo()
            if use_tls:
                server.starttls(context=context)
                server.ehlo()
            server.login(cfg["MAIL_USERNAME"], cfg["MAIL_PASSWORD"])
            server.send_message(msg)


def send_otp_email(to_email: str, full_name: str, otp: str, purpose: str) -> None:
    """Send a 6-digit verification OTP.

    Uses the Brevo HTTPS API when BREVO_API_KEY is set (needed on Render's free
    tier, which blocks SMTP). Otherwise falls back to the configured SMTP server.

    Never logs or persists the plaintext OTP value.
    """
    cfg = current_app.config
    if not is_smtp_configured():
        raise EmailConfigurationError(
            "Email service is not configured. Set BREVO_API_KEY and MAIL_DEFAULT_SENDER, "
            "or MAIL_SERVER, MAIL_PORT, MAIL_USERNAME and MAIL_PASSWORD."
        )

    purpose_titles = {
        "register": "Verify your HarmonyHub account",
        "login": "Your HarmonyHub sign-in verification code",
        "reset_password": "Reset your HarmonyHub password",
    }
    purpose_descriptions = {
        "register": "Thank you for registering with HarmonyHub. Enter this verification code to activate your student account:",
        "login": "A sign-in attempt was initiated for your HarmonyHub account. Enter this one-time code to complete login:",
        "reset_password": "You requested a password reset for your HarmonyHub account. Enter this code to continue:",
    }

    subject = purpose_titles.get(purpose, "HarmonyHub Verification Code")
    description = purpose_descriptions.get(purpose, "Your HarmonyHub verification code is:")
    expiry_minutes = cfg.get("OTP_EXPIRY_MINUTES", 5)

    text_body = (
        f"Hello {full_name},\n\n"
        f"{description}\n\n"
        f"Verification Code: {otp}\n\n"
        f"This code expires in {expiry_minutes} minutes and can only be used once.\n"
        f"If you did not request this code, please ignore this email.\n\n"
        f"— HarmonyHub\n"
        f"Understand Yourself. Build Better Relationships. Live in Harmony."
    )

    html_body = f"""
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #fafaf7; padding: 32px; border-radius: 16px; border: 1px solid #e2e8e4;">
      <div style="margin-bottom: 20px;">
        <span style="display: inline-block; padding: 6px 12px; border-radius: 999px; background: #e6f2ec; color: #1b4d3e; font-size: 12px; font-weight: 600;">HarmonyHub</span>
      </div>
      <h2 style="color: #163029; margin: 0 0 12px 0; font-size: 20px;">{subject}</h2>
      <p style="color: #42544e; font-size: 15px; line-height: 1.6; margin: 0 0 20px 0;">
        Hello {full_name},<br /><br />{description}
      </p>
      <div style="background: #ffffff; border: 1px solid #cfe0d6; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 20px;">
        <span style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #1b4d3e;">{otp}</span>
      </div>
      <p style="color: #5c6f68; font-size: 13px; line-height: 1.5; margin: 0;">
        This code expires in <strong>{expiry_minutes} minutes</strong> and can only be used once.
        Never share this code with anyone.
      </p>
    </div>
    """

    try:
        if _is_brevo_configured():
            _send_via_brevo(to_email, full_name, subject, text_body, html_body)
        else:
            _send_via_smtp(to_email, subject, text_body, html_body)
    except EmailConfigurationError:
        raise
    except Exception as exc:
        current_app.logger.error(
            "Email delivery failed for purpose=%s: %s", purpose, type(exc).__name__
        )
        raise EmailDeliveryError("Failed to deliver verification email.") from exc