import uuid
from flask import Blueprint, jsonify, request

from app.extensions import db
from app.middleware.auth import get_current_user, student_or_admin_required
from app.models.engagement import Reflection

reflections_bp = Blueprint("reflections", __name__, url_prefix="/api/reflections")


def _parse_uuid(value: str | None) -> uuid.UUID | None:
    if not value:
        return None
    try:
        return uuid.UUID(str(value))
    except ValueError:
        return None


@reflections_bp.get("")
@student_or_admin_required
def list_reflections():
    user = get_current_user()
    query = Reflection.query.filter_by(user_id=user.id)

    module_id = _parse_uuid(request.args.get("module_id"))
    if module_id:
        query = query.filter_by(module_id=module_id)

    entries = query.order_by(Reflection.updated_at.desc()).all()
    return jsonify({"reflections": [r.to_dict() for r in entries]})


@reflections_bp.post("")
@student_or_admin_required
def create_reflection():
    user = get_current_user()
    payload = request.get_json(silent=True) or {}
    title = (payload.get("title") or "").strip()
    response_text = (payload.get("response") or "").strip()

    if not title or len(title) < 2:
        return jsonify({"error": "Reflection title must be at least 2 characters."}), 400
    if not response_text:
        return jsonify({"error": "Reflection content cannot be empty."}), 400

    entry = Reflection(
        user_id=user.id,
        module_id=_parse_uuid(payload.get("module_id")),
        activity_id=_parse_uuid(payload.get("activity_id")),
        title=title[:200],
        response=response_text,
    )
    db.session.add(entry)
    db.session.commit()
    return jsonify({"reflection": entry.to_dict()}), 201


@reflections_bp.put("/<reflection_id>")
@student_or_admin_required
def update_reflection(reflection_id: str):
    user = get_current_user()
    r_uuid = _parse_uuid(reflection_id)
    if not r_uuid:
        return jsonify({"error": "Invalid reflection ID."}), 400

    entry = db.session.get(Reflection, r_uuid)
    if not entry or entry.user_id != user.id:
        return jsonify({"error": "Reflection not found."}), 404

    payload = request.get_json(silent=True) or {}
    if "title" in payload:
        title = (payload.get("title") or "").strip()
        if len(title) < 2:
            return jsonify({"error": "Title must be at least 2 characters."}), 400
        entry.title = title[:200]
    if "response" in payload:
        text = (payload.get("response") or "").strip()
        if not text:
            return jsonify({"error": "Reflection content cannot be empty."}), 400
        entry.response = text
    if "module_id" in payload:
        entry.module_id = _parse_uuid(payload.get("module_id"))

    db.session.commit()
    return jsonify({"reflection": entry.to_dict()})


@reflections_bp.delete("/<reflection_id>")
@student_or_admin_required
def delete_reflection(reflection_id: str):
    user = get_current_user()
    r_uuid = _parse_uuid(reflection_id)
    if not r_uuid:
        return jsonify({"error": "Invalid reflection ID."}), 400

    entry = db.session.get(Reflection, r_uuid)
    if not entry or entry.user_id != user.id:
        return jsonify({"error": "Reflection not found."}), 404

    db.session.delete(entry)
    db.session.commit()
    return jsonify({"message": "Reflection deleted."})
