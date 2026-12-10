import uuid
from flask import Blueprint, jsonify, request

from app.extensions import db
from app.middleware.auth import get_current_user, student_or_admin_required
from app.models.engagement import Scenario, ScenarioAttempt
from app.services.progress_service import evaluate_and_award_badges

scenarios_bp = Blueprint("scenarios", __name__, url_prefix="/api/scenarios")


def _parse_uuid(value: str) -> uuid.UUID | None:
    try:
        return uuid.UUID(str(value))
    except ValueError:
        return None


@scenarios_bp.get("")
@student_or_admin_required
def list_scenarios():
    user = get_current_user()
    scenarios = Scenario.query.filter_by(published=True).order_by(Scenario.created_at).all()
    attempts = ScenarioAttempt.query.filter_by(user_id=user.id, completed=True).all()
    completed_ids = {str(a.scenario_id) for a in attempts}

    return jsonify(
        {
            "scenarios": [
                {
                    **s.to_dict(),
                    "completed": str(s.id) in completed_ids,
                }
                for s in scenarios
            ]
        }
    )


@scenarios_bp.get("/<scenario_id>")
@student_or_admin_required
def get_scenario(scenario_id: str):
    s_uuid = _parse_uuid(scenario_id)
    if not s_uuid:
        return jsonify({"error": "Invalid scenario ID."}), 400
    scenario = db.session.get(Scenario, s_uuid)
    if not scenario or not scenario.published:
        return jsonify({"error": "Scenario not found."}), 404

    user = get_current_user()
    attempts = (
        ScenarioAttempt.query.filter_by(user_id=user.id, scenario_id=scenario.id)
        .order_by(ScenarioAttempt.created_at.desc())
        .all()
    )
    return jsonify(
        {
            "scenario": scenario.to_dict(),
            "attempts": [a.to_dict() for a in attempts],
        }
    )


@scenarios_bp.post("/<scenario_id>/submit")
@student_or_admin_required
def submit_scenario(scenario_id: str):
    s_uuid = _parse_uuid(scenario_id)
    if not s_uuid:
        return jsonify({"error": "Invalid scenario ID."}), 400
    scenario = db.session.get(Scenario, s_uuid)
    if not scenario or not scenario.published:
        return jsonify({"error": "Scenario not found."}), 404

    payload = request.get_json(silent=True) or {}
    response_steps = {
        "problem_identification": (payload.get("problem_identification") or "").strip(),
        "stakeholders_identified": payload.get("stakeholders_identified") or [],
        "values_identified": payload.get("values_identified") or [],
        "chosen_action": (payload.get("chosen_action") or "").strip(),
        "consequence_analysis": (payload.get("consequence_analysis") or "").strip(),
    }
    reflection = (payload.get("reflection") or "").strip()

    if not response_steps["problem_identification"] or not response_steps["chosen_action"]:
        return jsonify({"error": "Please identify the ethical problem and select an action."}), 400
    if not reflection:
        return jsonify({"error": "Please submit your personal reflection on this scenario."}), 400

    user = get_current_user()
    attempt = ScenarioAttempt(
        user_id=user.id,
        scenario_id=scenario.id,
        response=response_steps,
        reflection=reflection,
        completed=True,
    )
    db.session.add(attempt)
    db.session.flush()

    newly_awarded = evaluate_and_award_badges(user.id)
    db.session.commit()

    return (
        jsonify(
            {
                "attempt": attempt.to_dict(),
                "educational_guidance": scenario.educational_guidance,
                "newly_awarded_badges": newly_awarded,
            }
        ),
        201,
    )
