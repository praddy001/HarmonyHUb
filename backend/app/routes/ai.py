import uuid
from flask import Blueprint, jsonify, request

from app.extensions import db, limiter
from app.middleware.auth import get_current_user, student_or_admin_required
from app.models.engagement import AIConversation, AIMessage
from app.services.gemini_service import (
    GeminiConfigurationError,
    GeminiServiceError,
    generate_reflection_reply,
    is_gemini_configured,
)

ai_bp = Blueprint("ai", __name__, url_prefix="/api/ai")


def _parse_uuid(value: str | None) -> uuid.UUID | None:
    if not value:
        return None
    try:
        return uuid.UUID(str(value))
    except ValueError:
        return None


@ai_bp.get("/status")
@student_or_admin_required
def ai_status():
    return jsonify({"configured": is_gemini_configured()})


@ai_bp.get("/conversations")
@student_or_admin_required
def list_conversations():
    user = get_current_user()
    convs = (
        AIConversation.query.filter_by(user_id=user.id)
        .order_by(AIConversation.created_at.desc())
        .all()
    )
    return jsonify({"conversations": [c.to_dict(include_messages=False) for c in convs]})


@ai_bp.get("/conversations/<conversation_id>")
@student_or_admin_required
def get_conversation(conversation_id: str):
    user = get_current_user()
    c_uuid = _parse_uuid(conversation_id)
    if not c_uuid:
        return jsonify({"error": "Invalid conversation ID."}), 400
    conv = db.session.get(AIConversation, c_uuid)
    if not conv or conv.user_id != user.id:
        return jsonify({"error": "Conversation not found."}), 404
    return jsonify({"conversation": conv.to_dict(include_messages=True)})


@ai_bp.delete("/conversations/<conversation_id>")
@student_or_admin_required
def delete_conversation(conversation_id: str):
    user = get_current_user()
    c_uuid = _parse_uuid(conversation_id)
    if not c_uuid:
        return jsonify({"error": "Invalid conversation ID."}), 400
    conv = db.session.get(AIConversation, c_uuid)
    if not conv or conv.user_id != user.id:
        return jsonify({"error": "Conversation not found."}), 404
    db.session.delete(conv)
    db.session.commit()
    return jsonify({"message": "Conversation deleted."})


@ai_bp.post("/chat")
@student_or_admin_required
@limiter.limit("30 per hour")
def chat():
    user = get_current_user()
    payload = request.get_json(silent=True) or {}
    message_text = (payload.get("message") or "").strip()
    if not message_text:
        return jsonify({"error": "Message cannot be empty."}), 400
    if len(message_text) > 4000:
        return jsonify({"error": "Message exceeds maximum length of 4000 characters."}), 400

    conv_id = _parse_uuid(payload.get("conversation_id"))
    if conv_id:
        conv = db.session.get(AIConversation, conv_id)
        if not conv or conv.user_id != user.id:
            return jsonify({"error": "Conversation not found."}), 404
    else:
        title = message_text[:70] + ("..." if len(message_text) > 70 else "")
        conv = AIConversation(user_id=user.id, title=title)
        db.session.add(conv)
        db.session.flush()

    history = [
        {"role": m.role, "message": m.message}
        for m in sorted(conv.messages, key=lambda x: x.created_at)
    ]

    try:
        reply_text = generate_reflection_reply(
            history=history,
            user_message=message_text,
            context_note=(payload.get("context") or "").strip() or None,
        )
    except GeminiConfigurationError as exc:
        db.session.rollback()
        return jsonify({"error": str(exc), "code": "GEMINI_NOT_CONFIGURED"}), 503
    except GeminiServiceError as exc:
        db.session.rollback()
        return jsonify({"error": str(exc), "code": "GEMINI_SERVICE_ERROR"}), 502

    user_msg = AIMessage(
        conversation_id=conv.id,
        user_id=user.id,
        role="user",
        message=message_text,
    )
    assistant_msg = AIMessage(
        conversation_id=conv.id,
        user_id=user.id,
        role="assistant",
        message=reply_text,
    )
    db.session.add(user_msg)
    db.session.add(assistant_msg)
    db.session.commit()

    return jsonify(
        {
            "conversation": conv.to_dict(include_messages=False),
            "user_message": user_msg.to_dict(),
            "assistant_message": assistant_msg.to_dict(),
        }
    )
