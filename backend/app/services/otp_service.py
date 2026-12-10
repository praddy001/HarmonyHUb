import os
from datetime import datetime, timedelta, timezone
from flask import current_app

from app.extensions import db
from app.models.base import utcnow
from app.models.user import EmailVerification, User
from app.services.audit_service import log_audit_event
from app.services.email_service import send_otp_email
from app.utils.security import generate_otp, hash_otp, verify_otp_hash


class OtpCooldownError(Exception):
    def __init__(self, retry_after: int):
        self.retry_after = retry_after
        super().__init__(f"Please wait {retry_after} seconds before requesting a new code.")


class OtpValidationError(Exception):
    pass


def ensure_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def _deliver_otp(email: str, full_name: str, otp_code: str, purpose: str) -> None:
    """Send the OTP by email. In local development, print it to the terminal instead.

    The skip only works when BOTH are set:
        SKIP_EMAIL_VERIFICATION=true
        APP_ENV=development
    so it can never silently disable real emails in production.
    """
    dev_skip = (
        os.getenv("SKIP_EMAIL_VERIFICATION", "false").lower() == "true"
        and os.getenv("APP_ENV", "production").lower() == "development"
    )
    if dev_skip:
        print(f"\n[DEV] OTP ({purpose}) for {email}: {otp_code}\n", flush=True)
        return

    send_otp_email(email, full_name, otp_code, purpose)


def issue_otp(user: User, purpose: str, check_cooldown: bool = False) -> EmailVerification:
    """Invalidate previous unconsumed OTPs, create a new hashed 6-digit OTP, and email it."""
    now = utcnow()
    email = user.email.lower()

    if check_cooldown:
        cooldown = int(current_app.config.get("OTP_RESEND_COOLDOWN_SECONDS", 60))
        latest = (
            EmailVerification.query.filter_by(email=email, purpose=purpose)
            .order_by(EmailVerification.created_at.desc())
            .first()
        )
        if latest:
            created = ensure_utc(latest.created_at)
            elapsed = (now - created).total_seconds()
            if elapsed < cooldown:
                raise OtpCooldownError(int(cooldown - elapsed) + 1)

    # Invalidate all prior unconsumed OTPs for this email + purpose
    prior_otps = EmailVerification.query.filter_by(
        email=email, purpose=purpose, consumed_at=None
    ).all()
    for record in prior_otps:
        record.consumed_at = now

    otp_code = generate_otp()
    expiry_minutes = int(current_app.config.get("OTP_EXPIRY_MINUTES", 5))
    record = EmailVerification(
        user_id=user.id,
        email=email,
        otp_hash=hash_otp(otp_code, email, purpose),
        purpose=purpose,
        expires_at=now + timedelta(minutes=expiry_minutes),
        attempts=0,
    )
    db.session.add(record)
    db.session.flush()

    # Send email before committing so failed SMTP does not leave dangling active OTPs
    _deliver_otp(email, user.full_name, otp_code, purpose)

    log_audit_event(
        event_type=f"otp_issued_{purpose}",
        user_id=user.id,
        email=email,
        details={"verification_id": str(record.id)},
    )
    db.session.commit()
    return record


def verify_otp(email: str, otp_code: str, purpose: str) -> User:
    """Validate a single-use hashed OTP against expiry and max attempts."""
    normalized_email = email.strip().lower()
    now = utcnow()
    max_attempts = int(current_app.config.get("OTP_MAX_ATTEMPTS", 5))

    record = (
        EmailVerification.query.filter_by(
            email=normalized_email, purpose=purpose, consumed_at=None
        )
        .order_by(EmailVerification.created_at.desc())
        .first()
    )
    if not record:
        log_audit_event(
            event_type=f"otp_failed_missing_{purpose}",
            email=normalized_email,
        )
        db.session.commit()
        raise OtpValidationError("Verification code is invalid or has expired.")

    expires_at = ensure_utc(record.expires_at)
    if now > expires_at:
        record.consumed_at = now
        log_audit_event(
            event_type=f"otp_failed_expired_{purpose}",
            user_id=record.user_id,
            email=normalized_email,
        )
        db.session.commit()
        raise OtpValidationError("Verification code has expired. Please request a new code.")

    if record.attempts >= max_attempts:
        record.consumed_at = now
        log_audit_event(
            event_type=f"otp_failed_max_attempts_{purpose}",
            user_id=record.user_id,
            email=normalized_email,
        )
        db.session.commit()
        raise OtpValidationError("Maximum verification attempts exceeded. Please request a new code.")

    if not verify_otp_hash(otp_code, normalized_email, purpose, record.otp_hash):
        record.attempts += 1
        remaining = max(0, max_attempts - record.attempts)
        if record.attempts >= max_attempts:
            record.consumed_at = now
        log_audit_event(
            event_type=f"otp_failed_mismatch_{purpose}",
            user_id=record.user_id,
            email=normalized_email,
            details={"attempts": record.attempts},
        )
        db.session.commit()
        if remaining == 0:
            raise OtpValidationError("Maximum verification attempts exceeded. Please request a new code.")
        raise OtpValidationError(f"Invalid verification code. {remaining} attempt(s) remaining.")

    record.consumed_at = now
    user = db.session.get(User, record.user_id) if record.user_id else None
    if not user:
        user = User.query.filter_by(email=normalized_email).first()
    if not user:
        db.session.commit()
        raise OtpValidationError("Associated account could not be found.")

    log_audit_event(
        event_type=f"otp_verified_{purpose}",
        user_id=user.id,
        email=normalized_email,
    )
    db.session.commit()
    return user