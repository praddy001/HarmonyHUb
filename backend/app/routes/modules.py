import uuid
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required

from app.extensions import db
from app.middleware.auth import get_current_user, student_or_admin_required
from app.models.curriculum import (
    Activity,
    Module,
    Topic,
    UserActivityCompletion,
    UserBadge,
    UserProgress,
    UserTopicCompletion,
)
from app.models.engagement import Reflection, Scenario, ScenarioAttempt
from app.models.personality import PersonalityAssessment, PersonalityResult
from app.models.quiz import Quiz, QuizAttempt
from app.services.progress_service import (
    BADGE_CATALOG,
    calculate_learning_streak,
    recalculate_module_progress,
)

modules_bp = Blueprint("modules", __name__, url_prefix="/api")


def _parse_uuid(value: str) -> uuid.UUID | None:
    try:
        return uuid.UUID(str(value))
    except ValueError:
        return None


@modules_bp.get("/modules")
@jwt_required(optional=True)
def list_modules():
    modules = Module.query.filter_by(published=True).order_by(Module.display_order).all()
    user = get_current_user()
    progress_map = {}
    if user:
        progress_map = {
            str(p.module_id): p.to_dict()
            for p in UserProgress.query.filter_by(user_id=user.id).all()
        }

    result = []
    for mod in modules:
        item = mod.to_dict(include_counts=True)
        item["user_progress"] = progress_map.get(str(mod.id), {"progress": 0.0, "completed": False})
        result.append(item)
    return jsonify({"modules": result})


@modules_bp.get("/modules/<module_id>")
@jwt_required(optional=True)
def get_module_detail(module_id: str):
    mod_uuid = _parse_uuid(module_id)
    mod = db.session.get(Module, mod_uuid) if mod_uuid else Module.query.filter_by(slug=module_id).first()
    if not mod or not mod.published:
        return jsonify({"error": "Module not found."}), 404

    topics = Topic.query.filter_by(module_id=mod.id, published=True).order_by(Topic.display_order).all()
    quizzes = Quiz.query.filter_by(module_id=mod.id, published=True).all()
    assessment = (
        PersonalityAssessment.query.filter_by(module_id=mod.id, published=True)
        .order_by(PersonalityAssessment.version.desc())
        .first()
    )

    user = get_current_user()
    completed_topic_ids: set[str] = set()
    completed_activity_ids: set[str] = set()
    quiz_attempts_map: dict[str, dict] = {}
    has_assessment_result = False
    progress_data = {"progress": 0.0, "completed": False}

    if user:
        topic_ids = [t.id for t in topics]
        if topic_ids:
            completed_topic_ids = {
                str(r.topic_id)
                for r in UserTopicCompletion.query.filter(
                    UserTopicCompletion.user_id == user.id,
                    UserTopicCompletion.topic_id.in_(topic_ids),
                ).all()
            }
        activity_ids = [a.id for t in topics for a in t.activities if a.published]
        if activity_ids:
            completed_activity_ids = {
                str(r.activity_id)
                for r in UserActivityCompletion.query.filter(
                    UserActivityCompletion.user_id == user.id,
                    UserActivityCompletion.activity_id.in_(activity_ids),
                ).all()
            }
        for q in quizzes:
            latest_q = (
                QuizAttempt.query.filter_by(user_id=user.id, quiz_id=q.id)
                .order_by(QuizAttempt.completed_at.desc())
                .first()
            )
            if latest_q:
                quiz_attempts_map[str(q.id)] = latest_q.to_dict()
        if assessment:
            has_assessment_result = (
                PersonalityResult.query.filter_by(user_id=user.id, assessment_id=assessment.id).first()
                is not None
            )
        prog = UserProgress.query.filter_by(user_id=user.id, module_id=mod.id).first()
        if prog:
            progress_data = prog.to_dict()

    topic_payload = []
    for t in topics:
        td = t.to_dict(include_activities=True)
        td["completed"] = str(t.id) in completed_topic_ids
        for act in td["activities"]:
            act["completed"] = act["id"] in completed_activity_ids
        topic_payload.append(td)

    quiz_payload = []
    for q in quizzes:
        qd = q.to_dict(include_questions=False)
        qd["latest_attempt"] = quiz_attempts_map.get(str(q.id))
        quiz_payload.append(qd)

    return jsonify(
        {
            "module": mod.to_dict(include_counts=True),
            "topics": topic_payload,
            "quizzes": quiz_payload,
            "assessment": (
                {
                    **assessment.to_dict(include_questions=False),
                    "completed": has_assessment_result,
                }
                if assessment
                else None
            ),
            "user_progress": progress_data,
        }
    )


@modules_bp.get("/modules/<module_id>/topics")
@jwt_required(optional=True)
def get_module_topics(module_id: str):
    mod_uuid = _parse_uuid(module_id)
    if not mod_uuid:
        return jsonify({"error": "Invalid module ID."}), 400
    mod = db.session.get(Module, mod_uuid)
    if not mod or not mod.published:
        return jsonify({"error": "Module not found."}), 404
    topics = Topic.query.filter_by(module_id=mod.id, published=True).order_by(Topic.display_order).all()
    return jsonify({"topics": [t.to_dict(include_activities=True) for t in topics]})


@modules_bp.post("/modules/topics/<topic_id>/complete")
@student_or_admin_required
def complete_topic(topic_id: str):
    user = get_current_user()
    t_uuid = _parse_uuid(topic_id)
    if not t_uuid:
        return jsonify({"error": "Invalid topic ID."}), 400
    topic = db.session.get(Topic, t_uuid)
    if not topic or not topic.published:
        return jsonify({"error": "Topic not found."}), 404

    existing = UserTopicCompletion.query.filter_by(user_id=user.id, topic_id=topic.id).first()
    if not existing:
        db.session.add(UserTopicCompletion(user_id=user.id, topic_id=topic.id))
        db.session.flush()

    progress = recalculate_module_progress(user.id, topic.module_id)
    db.session.commit()
    return jsonify({"message": "Topic marked complete.", "user_progress": progress.to_dict()})


@modules_bp.post("/modules/activities/<activity_id>/complete")
@student_or_admin_required
def complete_activity(activity_id: str):
    user = get_current_user()
    a_uuid = _parse_uuid(activity_id)
    if not a_uuid:
        return jsonify({"error": "Invalid activity ID."}), 400
    activity = db.session.get(Activity, a_uuid)
    if not activity or not activity.published:
        return jsonify({"error": "Activity not found."}), 404

    body = request.get_json(silent=True) or {}
    response_payload = body.get("response") or {}

    existing = UserActivityCompletion.query.filter_by(user_id=user.id, activity_id=activity.id).first()
    if existing:
        existing.response = response_payload
    else:
        db.session.add(
            UserActivityCompletion(user_id=user.id, activity_id=activity.id, response=response_payload)
        )
    db.session.flush()

    topic = db.session.get(Topic, activity.topic_id)
    progress = recalculate_module_progress(user.id, topic.module_id)
    db.session.commit()
    return jsonify({"message": "Activity saved.", "user_progress": progress.to_dict()})


@modules_bp.get("/dashboard/student")
@student_or_admin_required
def student_dashboard():
    user = get_current_user()
    modules = Module.query.filter_by(published=True).order_by(Module.display_order).all()
    progress_rows = UserProgress.query.filter_by(user_id=user.id).all()
    progress_map = {str(p.module_id): p for p in progress_rows}

    module_cards = []
    total_pct = 0.0
    recommended_next = None

    for mod in modules:
        prog = progress_map.get(str(mod.id))
        pct = round(prog.progress, 1) if prog else 0.0
        total_pct += pct
        completed = bool(prog and prog.completed)
        module_cards.append(
            {
                **mod.to_dict(include_counts=True),
                "progress": pct,
                "completed": completed,
                "last_accessed_at": prog.last_accessed_at.isoformat() if prog and prog.last_accessed_at else None,
            }
        )
        if not completed and recommended_next is None:
            recommended_next = {
                "type": "module",
                "title": f"Continue {mod.title}",
                "description": mod.description,
                "target_path": f"/app/modules/{mod.id}",
            }

    overall_progress = round(total_pct / len(modules), 1) if modules else 0.0

    # Recently completed topics
    recent_topic_rows = (
        db.session.query(UserTopicCompletion, Topic, Module)
        .join(Topic, UserTopicCompletion.topic_id == Topic.id)
        .join(Module, Topic.module_id == Module.id)
        .filter(UserTopicCompletion.user_id == user.id)
        .order_by(UserTopicCompletion.completed_at.desc())
        .limit(5)
        .all()
    )
    recent_topics = [
        {
            "topic_id": str(topic.id),
            "topic_title": topic.title,
            "module_id": str(mod.id),
            "module_title": mod.title,
            "completed_at": comp.completed_at.isoformat(),
        }
        for comp, topic, mod in recent_topic_rows
    ]

    # Quiz history summary
    quiz_attempts = (
        db.session.query(QuizAttempt, Quiz)
        .join(Quiz, QuizAttempt.quiz_id == Quiz.id)
        .filter(QuizAttempt.user_id == user.id)
        .order_by(QuizAttempt.completed_at.desc())
        .limit(8)
        .all()
    )
    quiz_results = [
        {
            **attempt.to_dict(),
            "quiz_title": quiz.title,
            "module_id": str(quiz.module_id),
        }
        for attempt, quiz in quiz_attempts
    ]

    # Scenario stats
    total_scenarios = Scenario.query.filter_by(published=True).count()
    completed_scenarios = (
        db.session.query(ScenarioAttempt.scenario_id)
        .filter(ScenarioAttempt.user_id == user.id, ScenarioAttempt.completed.is_(True))
        .distinct()
        .count()
    )

    # Badges
    earned_badges_rows = UserBadge.query.filter_by(user_id=user.id).order_by(UserBadge.earned_at.desc()).all()
    earned_keys = {b.badge_key: b.earned_at for b in earned_badges_rows}
    badges = [
        {
            **info,
            "earned": key in earned_keys,
            "earned_at": earned_keys[key].isoformat() if key in earned_keys else None,
        }
        for key, info in BADGE_CATALOG.items()
    ]

    # Reflections count
    reflection_count = Reflection.query.filter_by(user_id=user.id).count()

    # Completed assessments count
    assessments_completed = (
        db.session.query(PersonalityResult.assessment_id)
        .filter(PersonalityResult.user_id == user.id)
        .distinct()
        .count()
    )

    if recommended_next is None:
        if completed_scenarios < total_scenarios:
            recommended_next = {
                "type": "scenario",
                "title": "Practice an IT Ethical Scenario",
                "description": "Apply human values to realistic software and AI engineering dilemmas.",
                "target_path": "/app/scenarios",
            }
        else:
            recommended_next = {
                "type": "profile",
                "title": "Explore Your HarmonyHub Growth Profile",
                "description": "Review your combined characteristics insights across all four modules.",
                "target_path": "/app/personality",
            }

    return jsonify(
        {
            "user": user.to_dict(),
            "overall_progress": overall_progress,
            "modules": module_cards,
            "recent_topics": recent_topics,
            "quiz_results": quiz_results,
            "scenarios": {
                "completed": completed_scenarios,
                "total": total_scenarios,
            },
            "reflection_count": reflection_count,
            "assessments_completed": assessments_completed,
            "learning_streak": calculate_learning_streak(user.id),
            "badges": badges,
            "recommended_next": recommended_next,
        }
    )
