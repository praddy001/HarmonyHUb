from functools import wraps
import uuid
from flask import jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from app.extensions import db
from app.models.user import User


def get_current_user() -> User | None:
    identity = get_jwt_identity()
    if not identity:
        return None
    try:
        user_uuid = uuid.UUID(str(identity))
    except ValueError:
        return None
    return db.session.get(User, user_uuid)


def auth_required(roles: tuple[str, ...] | None = None):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user = get_current_user()
            if not user:
                return jsonify({"error": "Authentication required."}), 401
            if not user.is_email_verified or not user.is_active:
                return jsonify({"error": "Account is inactive or unverified."}), 403
            if roles and user.role not in roles:
                return jsonify({"error": "Insufficient permissions."}), 403
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def admin_required(fn):
    return auth_required(roles=("admin",))(fn)


def student_or_admin_required(fn):
    return auth_required(roles=("student", "admin"))(fn)
