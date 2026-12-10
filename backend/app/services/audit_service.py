from flask import current_app, request
from app.extensions import db
from app.models.user import AuditLog


def log_audit_event(
    event_type: str,
    user_id=None,
    email: str | None = None,
    details: dict | None = None,
) -> None:
    """Record security/audit events without ever persisting sensitive secrets or OTP values."""
    ip_addr = None
    try:
        ip_addr = request.headers.get("X-Forwarded-For", request.remote_addr)
    except RuntimeError:
        pass

    safe_details = dict(details or {})
    for forbidden_key in ("otp", "password", "password_hash", "token", "secret"):
        safe_details.pop(forbidden_key, None)

    entry = AuditLog(
        user_id=user_id,
        event_type=event_type,
        email=email.lower() if email else None,
        ip_address=ip_addr,
        details=safe_details,
    )
    db.session.add(entry)
    current_app.logger.info("AUDIT event=%s user_id=%s email=%s", event_type, user_id, email)
