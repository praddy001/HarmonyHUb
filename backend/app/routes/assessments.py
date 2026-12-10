import uuid
from flask import Blueprint, jsonify, request

from app.extensions import db
from app.middleware.auth import get_current_user, student_or_admin_required
from app.models.curriculum import Module
from app.models.personality import AssessmentDimension, PersonalityAssessment, PersonalityResult
from app.services.personality_service import build_overall_harmony_profile, score_personality_assessment
from app.services.progress_service import recalculate_module_progress

assessments_bp = Blueprint("assessments", __name__, url_prefix="/api")


def _parse_uuid(value: str) -> uuid.UUID | None:
    try:
        return uuid.UUID(str(value))
    except ValueError:
        return None


@assessments_bp.get("/assessments/<module_id>")
@student_or_admin_required
def get_module_assessment(module_id: str):
    mod_uuid = _parse_uuid(module_id)
    mod = db.session.get(Module, mod_uuid) if mod_uuid else Module.query.filter_by(slug=module_id).first()
    if not mod or not mod.published:
        return jsonify({"error": "Module not found."}), 404

    assessment = (
        PersonalityAssessment.query.filter_by(module_id=mod.id, published=True)
        .order_by(PersonalityAssessment.version.desc())
        .first()
    )
    if not assessment:
        return jsonify({"error": "No published assessment found for this module."}), 404

    dimensions = AssessmentDimension.query.filter_by(module_id=mod.id).all()
    user = get_current_user()
    latest_result = (
        PersonalityResult.query.filter_by(user_id=user.id, assessment_id=assessment.id)
        .order_by(PersonalityResult.created_at.desc())
        .first()
    )

    return jsonify(
        {
            "module": mod.to_dict(),
            "assessment": assessment.to_dict(include_questions=True, include_weights=False),
            "dimensions": [d.to_dict() for d in dimensions],
            "latest_result": latest_result.to_dict() if latest_result else None,
        }
    )


@assessments_bp.post("/assessments/<assessment_id>/submit")
@student_or_admin_required
def submit_assessment(assessment_id: str):
    a_uuid = _parse_uuid(assessment_id)
    if not a_uuid:
        return jsonify({"error": "Invalid assessment ID."}), 400
    assessment = db.session.get(PersonalityAssessment, a_uuid)
    if not assessment or not assessment.published:
        return jsonify({"error": "Assessment not found."}), 404

    payload = request.get_json(silent=True) or {}
    answers = payload.get("answers") or {}
    if not isinstance(answers, dict):
        return jsonify({"error": "Answers must be a JSON object."}), 400

    user = get_current_user()
    try:
        attempt, result = score_personality_assessment(user.id, assessment, answers)
    except ValueError as exc:
        db.session.rollback()
        return jsonify({"error": str(exc)}), 400

    progress = recalculate_module_progress(user.id, assessment.module_id)
    db.session.commit()

    return (
        jsonify(
            {
                "result": result.to_dict(),
                "attempt_id": str(attempt.id),
                "user_progress": progress.to_dict(),
            }
        ),
        201,
    )


@assessments_bp.get("/assessments/<assessment_id>/results")
@student_or_admin_required
def get_assessment_results(assessment_id: str):
    a_uuid = _parse_uuid(assessment_id)
    if not a_uuid:
        return jsonify({"error": "Invalid assessment ID."}), 400
    assessment = db.session.get(PersonalityAssessment, a_uuid)
    if not assessment:
        return jsonify({"error": "Assessment not found."}), 404

    user = get_current_user()
    results = (
        PersonalityResult.query.filter_by(user_id=user.id, assessment_id=assessment.id)
        .order_by(PersonalityResult.created_at.desc())
        .all()
    )
    dimensions = AssessmentDimension.query.filter_by(module_id=assessment.module_id).all()
    mod = db.session.get(Module, assessment.module_id)

    return jsonify(
        {
            "module": mod.to_dict() if mod else None,
            "assessment": assessment.to_dict(include_questions=False),
            "dimensions": [d.to_dict() for d in dimensions],
            "results": [r.to_dict() for r in results],
        }
    )


@assessments_bp.post("/assessments/results/<result_id>/reflection")
@student_or_admin_required
def save_assessment_reflection(result_id: str):
    r_uuid = _parse_uuid(result_id)
    if not r_uuid:
        return jsonify({"error": "Invalid result ID."}), 400
    result = db.session.get(PersonalityResult, r_uuid)
    user = get_current_user()
    if not result or result.user_id != user.id:
        return jsonify({"error": "Assessment result not found."}), 404

    payload = request.get_json(silent=True) or {}
    note = (payload.get("reflection_note") or "").strip()
    if not note:
        return jsonify({"error": "Reflection note cannot be empty."}), 400

    result.reflection_note = note
    db.session.commit()
    return jsonify({"result": result.to_dict(), "message": "Reflection saved privately."})


@assessments_bp.get("/personality/my-profile")
@student_or_admin_required
def my_harmony_profile():
    user = get_current_user()
    profile = build_overall_harmony_profile(user.id)
    return jsonify(profile)


@assessments_bp.post("/personality/<assessment_id>/retake")
@student_or_admin_required
def retake_assessment(assessment_id: str):
    a_uuid = _parse_uuid(assessment_id)
    if not a_uuid:
        return jsonify({"error": "Invalid assessment ID."}), 400
    assessment = db.session.get(PersonalityAssessment, a_uuid)
    if not assessment or not assessment.published:
        return jsonify({"error": "Assessment not found."}), 404

    dimensions = AssessmentDimension.query.filter_by(module_id=assessment.module_id).all()
    return jsonify(
        {
            "message": "Ready to retake assessment. Previous results remain preserved in your history.",
            "assessment": assessment.to_dict(include_questions=True, include_weights=False),
            "dimensions": [d.to_dict() for d in dimensions],
        }
    )
