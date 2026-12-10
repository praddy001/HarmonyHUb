from datetime import timedelta
from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    get_jwt,
    jwt_required,
    set_access_cookies,
    set_refresh_cookies,
    unset_jwt_cookies,
)
from pydantic import ValidationError

from app.extensions import db, limiter
from app.middleware.auth import auth_required, get_current_user
from app.models.base import utcnow
from app.models.user import RefreshToken, User
from app.schemas.auth import (
    ForgotPasswordSchema,
    LoginSchema,
    RegisterSchema,
    ResendOtpSchema,
    ResetPasswordSchema,
    VerifyOtpSchema,
)
from app.services.audit_service import log_audit_event
from app.services.email_service import EmailConfigurationError, EmailDeliveryError
from app.services.otp_service import OtpCooldownError, OtpValidationError, issue_otp, verify_otp
from app.utils.security import hash_password, hash_token, verify_password

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _validation_error(exc: ValidationError):
    errors = [
        {"field": ".".join(str(x) for x in err["loc"]), "message": err["msg"]}
        for err in exc.errors()
    ]
    return jsonify({"error": errors[0]["message"], "details": errors}), 400


def _issue_session_tokens(user: User) -> dict:
    identity = str(user.id)
    additional_claims = {"role": user.role}
    access_token = create_access_token(identity=identity, additional_claims=additional_claims)
    refresh_token = create_refresh_token(identity=identity, additional_claims=additional_claims)

    from flask_jwt_extended import decode_token

    decoded_refresh = decode_token(refresh_token)
    decoded_access = decode_token(access_token)
    now = utcnow()
    refresh_expires = current_app.config["JWT_REFRESH_TOKEN_EXPIRES"]
    access_expires = current_app.config["JWT_ACCESS_TOKEN_EXPIRES"]

    # Track both access and refresh JTIs so logout revokes active tokens immediately
    db.session.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(refresh_token),
            jti=decoded_refresh["jti"],
            expires_at=now + (refresh_expires if isinstance(refresh_expires, timedelta) else timedelta(days=7)),
        )
    )
    db.session.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(access_token),
            jti=decoded_access["jti"],
            expires_at=now + (access_expires if isinstance(access_expires, timedelta) else timedelta(minutes=30)),
        )
    )
    db.session.commit()
    return {"access_token": access_token, "refresh_token": refresh_token}


@auth_bp.post("/register")
@limiter.limit("10 per hour")
def register():
    try:
        payload = RegisterSchema.model_validate(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return _validation_error(exc)

    if payload.password != payload.confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400

    email = payload.email.lower()
    existing = User.query.filter_by(email=email).first()
    if existing:
        if existing.is_email_verified:
            return jsonify({"error": "An account with this email already exists."}), 409
        # Update unverified pending registration and re-issue OTP
        existing.full_name = payload.full_name
        existing.password_hash = hash_password(payload.password)
        existing.role = "student"
        user = existing
        db.session.flush()
    else:
        user = User(
            full_name=payload.full_name,
            email=email,
            password_hash=hash_password(payload.password),
            role="student",  # Never allow admin self-registration
            is_email_verified=False,
            is_active=False,
        )
        db.session.add(user)
        db.session.flush()

    try:
        issue_otp(user, purpose="register", check_cooldown=False)
    except EmailConfigurationError as exc:
        db.session.rollback()
        return jsonify({"error": str(exc), "code": "EMAIL_NOT_CONFIGURED"}), 503
    except EmailDeliveryError as exc:
        db.session.rollback()
        return jsonify({"error": str(exc), "code": "EMAIL_DELIVERY_FAILED"}), 502

    return (
        jsonify(
            {
                "message": "Registration initiated. Please enter the 6-digit OTP sent to your email to verify and activate your account.",
                "email": email,
                "otp_expires_in_seconds": int(current_app.config.get("OTP_EXPIRY_MINUTES", 5)) * 60,
            }
        ),
        201,
    )


@auth_bp.post("/verify-email")
@limiter.limit("15 per 15 minutes")
def verify_email():
    try:
        payload = VerifyOtpSchema.model_validate(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return _validation_error(exc)

    try:
        user = verify_otp(payload.email, payload.otp, purpose="register")
    except OtpValidationError as exc:
        return jsonify({"error": str(exc)}), 400

    user.is_email_verified = True
    user.is_active = True
    log_audit_event("account_activated", user_id=user.id, email=user.email)
    db.session.commit()

    return jsonify(
        {
            "message": "Email verified and account activated. You may now log in.",
            "verified": True,
        }
    )


@auth_bp.post("/login")
@limiter.limit("15 per 15 minutes")
def login():
    try:
        payload = LoginSchema.model_validate(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return _validation_error(exc)

    email = payload.email.lower()
    user = User.query.filter_by(email=email).first()

    if not user or not verify_password(user.password_hash, payload.password):
        log_audit_event("login_failed_credentials", email=email)
        db.session.commit()
        return jsonify({"error": "Invalid email or password."}), 401

    if not user.is_email_verified:
        log_audit_event("login_blocked_unverified", user_id=user.id, email=email)
        db.session.commit()
        return (
            jsonify(
                {
                    "error": "Please verify your email address before signing in.",
                    "code": "EMAIL_UNVERIFIED",
                    "email": email,
                }
            ),
            403,
        )

    if not user.is_active:
        log_audit_event("login_blocked_inactive", user_id=user.id, email=email)
        db.session.commit()
        return jsonify({"error": "This account has been deactivated. Contact an administrator."}), 403

    try:
        issue_otp(user, purpose="login", check_cooldown=False)
    except EmailConfigurationError as exc:
        db.session.rollback()
        return jsonify({"error": str(exc), "code": "EMAIL_NOT_CONFIGURED"}), 503
    except EmailDeliveryError as exc:
        db.session.rollback()
        return jsonify({"error": str(exc), "code": "EMAIL_DELIVERY_FAILED"}), 502

    return jsonify(
        {
            "message": "Credentials verified. Enter the 6-digit verification code sent to your email.",
            "otp_required": True,
            "email": email,
            "otp_expires_in_seconds": int(current_app.config.get("OTP_EXPIRY_MINUTES", 5)) * 60,
        }
    )


@auth_bp.post("/verify-login-otp")
@limiter.limit("15 per 15 minutes")
def verify_login_otp():
    try:
        payload = VerifyOtpSchema.model_validate(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return _validation_error(exc)

    try:
        user = verify_otp(payload.email, payload.otp, purpose="login")
    except OtpValidationError as exc:
        return jsonify({"error": str(exc)}), 400

    if not user.is_email_verified or not user.is_active:
        return jsonify({"error": "Account is inactive or unverified."}), 403

    tokens = _issue_session_tokens(user)
    log_audit_event("login_completed", user_id=user.id, email=user.email, details={"role": user.role})
    db.session.commit()

    response = jsonify(
        {
            "message": "Login successful.",
            "user": user.to_dict(),
            "access_token": tokens["access_token"],
            "refresh_token": tokens["refresh_token"],
        }
    )
    set_access_cookies(response, tokens["access_token"])
    set_refresh_cookies(response, tokens["refresh_token"])
    return response


@auth_bp.post("/resend-otp")
@limiter.limit("8 per 15 minutes")
def resend_otp():
    try:
        payload = ResendOtpSchema.model_validate(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return _validation_error(exc)

    email = payload.email.lower()
    user = User.query.filter_by(email=email).first()
    if not user:
        # Generic response to prevent account enumeration
        return jsonify({"message": "If an eligible account exists, a verification code has been sent."})

    if payload.purpose == "register" and user.is_email_verified:
        return jsonify({"error": "Account email is already verified."}), 400
    if payload.purpose == "login" and (not user.is_email_verified or not user.is_active):
        return jsonify({"error": "Account is not eligible for login OTP."}), 403

    try:
        issue_otp(user, purpose=payload.purpose, check_cooldown=True)
    except OtpCooldownError as exc:
        return jsonify({"error": str(exc), "retry_after": exc.retry_after}), 429
    except EmailConfigurationError as exc:
        db.session.rollback()
        return jsonify({"error": str(exc), "code": "EMAIL_NOT_CONFIGURED"}), 503
    except EmailDeliveryError as exc:
        db.session.rollback()
        return jsonify({"error": str(exc), "code": "EMAIL_DELIVERY_FAILED"}), 502

    return jsonify(
        {
            "message": "A new verification code has been sent to your email.",
            "otp_expires_in_seconds": int(current_app.config.get("OTP_EXPIRY_MINUTES", 5)) * 60,
        }
    )


@auth_bp.post("/forgot-password")
@limiter.limit("6 per 15 minutes")
def forgot_password():
    try:
        payload = ForgotPasswordSchema.model_validate(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return _validation_error(exc)

    email = payload.email.lower()
    user = User.query.filter_by(email=email).first()
    if user and user.is_email_verified and user.is_active:
        try:
            issue_otp(user, purpose="reset_password", check_cooldown=True)
        except OtpCooldownError as exc:
            return jsonify({"error": str(exc), "retry_after": exc.retry_after}), 429
        except EmailConfigurationError as exc:
            db.session.rollback()
            return jsonify({"error": str(exc), "code": "EMAIL_NOT_CONFIGURED"}), 503
        except EmailDeliveryError as exc:
            db.session.rollback()
            return jsonify({"error": str(exc), "code": "EMAIL_DELIVERY_FAILED"}), 502

    return jsonify(
        {
            "message": "If an active verified account matches this email, a 6-digit reset code has been sent."
        }
    )


@auth_bp.post("/reset-password")
@limiter.limit("10 per 15 minutes")
def reset_password():
    try:
        payload = ResetPasswordSchema.model_validate(request.get_json(silent=True) or {})
    except ValidationError as exc:
        return _validation_error(exc)

    if payload.new_password != payload.confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400

    try:
        user = verify_otp(payload.email, payload.otp, purpose="reset_password")
    except OtpValidationError as exc:
        return jsonify({"error": str(exc)}), 400

    user.password_hash = hash_password(payload.new_password)
    # Revoke all active sessions on password reset
    now = utcnow()
    RefreshToken.query.filter_by(user_id=user.id, revoked_at=None).update({"revoked_at": now})
    log_audit_event("password_reset", user_id=user.id, email=user.email)
    db.session.commit()

    return jsonify({"message": "Password updated successfully. Please sign in with your new password."})


@auth_bp.post("/refresh")
@jwt_required(refresh=True)
def refresh():
    user = get_current_user()
    if not user or not user.is_active or not user.is_email_verified:
        return jsonify({"error": "Account unavailable."}), 401

    jti = get_jwt().get("jti")
    existing = RefreshToken.query.filter_by(jti=jti).first()
    if existing and existing.revoked_at is not None:
        return jsonify({"error": "Refresh token has been revoked."}), 401

    if existing:
        existing.revoked_at = utcnow()

    tokens = _issue_session_tokens(user)
    response = jsonify(
        {
            "access_token": tokens["access_token"],
            "refresh_token": tokens["refresh_token"],
        }
    )
    set_access_cookies(response, tokens["access_token"])
    set_refresh_cookies(response, tokens["refresh_token"])
    return response


@auth_bp.post("/logout")
@jwt_required(optional=True)
def logout():
    jwt_data = get_jwt()
    now = utcnow()
    if jwt_data:
        jti = jwt_data.get("jti")
        if jti:
            token_row = RefreshToken.query.filter_by(jti=jti).first()
            if token_row and token_row.revoked_at is None:
                token_row.revoked_at = now
        user = get_current_user()
        if user:
            RefreshToken.query.filter_by(user_id=user.id, revoked_at=None).update({"revoked_at": now})
            log_audit_event("logout", user_id=user.id, email=user.email)
        db.session.commit()

    response = jsonify({"message": "Signed out successfully."})
    unset_jwt_cookies(response)
    return response


@auth_bp.get("/me")
@auth_required()
def me():
    user = get_current_user()
    return jsonify({"user": user.to_dict()})
