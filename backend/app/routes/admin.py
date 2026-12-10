import uuid
from flask import Blueprint, jsonify, request
from sqlalchemy import func

from app.extensions import db
from app.middleware.auth import admin_required
from app.models.curriculum import Activity, Module, Topic, UserProgress
from app.models.engagement import Scenario, ScenarioAttempt
from app.models.personality import (
    AssessmentDimension,
    PersonalityAssessment,
    PersonalityOption,
    PersonalityQuestion,
    PersonalityResult,
)
from app.models.quiz import Quiz, QuizAttempt, QuizQuestion
from app.models.user import User

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


def _parse_uuid(value: str | None) -> uuid.UUID | None:
    if not value:
        return None
    try:
        return uuid.UUID(str(value))
    except ValueError:
        return None


def _compute_analytics_payload() -> dict:
    total_students = User.query.filter_by(role="student").count()
    active_students = User.query.filter_by(role="student", is_active=True, is_email_verified=True).count()

    modules = Module.query.order_by(Module.display_order).all()
    module_stats = []
    for mod in modules:
        progress_rows = UserProgress.query.filter_by(module_id=mod.id).all()
        completed_count = sum(1 for p in progress_rows if p.completed)
        avg_progress = (
            round(sum(p.progress for p in progress_rows) / len(progress_rows), 1)
            if progress_rows
            else 0.0
        )
        module_stats.append(
            {
                "module_id": str(mod.id),
                "title": mod.title,
                "unit": mod.unit,
                "published": mod.published,
                "started_count": len(progress_rows),
                "completed_count": completed_count,
                "average_progress": avg_progress,
            }
        )

    quiz_attempts = QuizAttempt.query.all()
    total_quiz_attempts = len(quiz_attempts)
    unique_quiz_participants = db.session.query(func.count(func.distinct(QuizAttempt.user_id))).scalar() or 0
    avg_quiz_pct = (
        round(
            sum(
                (a.score / a.total_questions) * 100.0 if a.total_questions else 0.0
                for a in quiz_attempts
            )
            / total_quiz_attempts,
            1,
        )
        if total_quiz_attempts
        else 0.0
    )

    scenario_completions = ScenarioAttempt.query.filter_by(completed=True).count()
    assessment_completions = PersonalityResult.query.count()

    # Note: Private reflection text and individual personality rankings are intentionally excluded.
    return {
        "summary": {
            "total_students": total_students,
            "active_students": active_students,
            "total_quiz_attempts": total_quiz_attempts,
            "unique_quiz_participants": unique_quiz_participants,
            "average_quiz_score_pct": avg_quiz_pct,
            "scenario_completions": scenario_completions,
            "assessment_completions": assessment_completions,
        },
        "module_stats": module_stats,
    }


@admin_bp.get("/dashboard")
@admin_required
def admin_dashboard():
    return jsonify(_compute_analytics_payload())


@admin_bp.get("/analytics")
@admin_required
def admin_analytics():
    return jsonify(_compute_analytics_payload())


# --- Modules & Topics CMS ---

@admin_bp.get("/modules")
@admin_required
def list_all_modules():
    modules = Module.query.order_by(Module.display_order).all()
    payload = []
    for m in modules:
        d = m.to_dict(include_counts=False)
        d["topics"] = [t.to_dict(include_activities=False) for t in m.topics]
        for td in d["topics"]:
            topic_obj = db.session.get(Topic, uuid.UUID(td["id"]))
            td["activities"] = [a.to_dict() for a in topic_obj.activities] if topic_obj else []
        payload.append(d)
    return jsonify({"modules": payload})


@admin_bp.post("/modules")
@admin_required
def create_module():
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    slug = (data.get("slug") or "").strip().lower().replace(" ", "-")
    unit = (data.get("unit") or "Unit").strip()
    description = (data.get("description") or "").strip()
    if not title or not slug or not description:
        return jsonify({"error": "Title, slug, and description are required."}), 400
    if Module.query.filter_by(slug=slug).first():
        return jsonify({"error": "Module slug already exists."}), 409

    mod = Module(
        title=title,
        slug=slug,
        unit=unit,
        description=description,
        display_order=int(data.get("display_order", 1)),
        published=bool(data.get("published", True)),
    )
    db.session.add(mod)
    db.session.commit()
    return jsonify({"module": mod.to_dict()}), 201


@admin_bp.put("/modules/<module_id>")
@admin_required
def update_module(module_id: str):
    m_uuid = _parse_uuid(module_id)
    mod = db.session.get(Module, m_uuid) if m_uuid else None
    if not mod:
        return jsonify({"error": "Module not found."}), 404
    data = request.get_json(silent=True) or {}
    for field in ("title", "unit", "description"):
        if field in data and data[field] is not None:
            setattr(mod, field, str(data[field]).strip())
    if "display_order" in data:
        mod.display_order = int(data["display_order"])
    if "published" in data:
        mod.published = bool(data["published"])
    db.session.commit()
    return jsonify({"module": mod.to_dict()})


@admin_bp.delete("/modules/<module_id>")
@admin_required
def delete_module(module_id: str):
    m_uuid = _parse_uuid(module_id)
    mod = db.session.get(Module, m_uuid) if m_uuid else None
    if not mod:
        return jsonify({"error": "Module not found."}), 404
    db.session.delete(mod)
    db.session.commit()
    return jsonify({"message": "Module deleted."})


@admin_bp.post("/topics")
@admin_required
def create_topic():
    data = request.get_json(silent=True) or {}
    m_uuid = _parse_uuid(data.get("module_id"))
    mod = db.session.get(Module, m_uuid) if m_uuid else None
    if not mod:
        return jsonify({"error": "Valid module_id is required."}), 400
    title = (data.get("title") or "").strip()
    content = (data.get("content") or "").strip()
    if not title or not content:
        return jsonify({"error": "Topic title and content are required."}), 400

    topic = Topic(
        module_id=mod.id,
        title=title,
        content=content,
        display_order=int(data.get("display_order", len(mod.topics) + 1)),
        published=bool(data.get("published", True)),
    )
    db.session.add(topic)
    db.session.commit()
    return jsonify({"topic": topic.to_dict()}), 201


@admin_bp.put("/topics/<topic_id>")
@admin_required
def update_topic(topic_id: str):
    t_uuid = _parse_uuid(topic_id)
    topic = db.session.get(Topic, t_uuid) if t_uuid else None
    if not topic:
        return jsonify({"error": "Topic not found."}), 404
    data = request.get_json(silent=True) or {}
    if "title" in data:
        topic.title = str(data["title"]).strip()
    if "content" in data:
        topic.content = str(data["content"]).strip()
    if "display_order" in data:
        topic.display_order = int(data["display_order"])
    if "published" in data:
        topic.published = bool(data["published"])
    db.session.commit()
    return jsonify({"topic": topic.to_dict()})


@admin_bp.delete("/topics/<topic_id>")
@admin_required
def delete_topic(topic_id: str):
    t_uuid = _parse_uuid(topic_id)
    topic = db.session.get(Topic, t_uuid) if t_uuid else None
    if not topic:
        return jsonify({"error": "Topic not found."}), 404
    db.session.delete(topic)
    db.session.commit()
    return jsonify({"message": "Topic deleted."})


@admin_bp.post("/activities")
@admin_required
def create_activity():
    data = request.get_json(silent=True) or {}
    t_uuid = _parse_uuid(data.get("topic_id"))
    topic = db.session.get(Topic, t_uuid) if t_uuid else None
    if not topic:
        return jsonify({"error": "Valid topic_id is required."}), 400
    title = (data.get("title") or "").strip()
    instructions = (data.get("instructions") or "").strip()
    if not title or not instructions:
        return jsonify({"error": "Title and instructions are required."}), 400
    act = Activity(
        topic_id=topic.id,
        title=title,
        activity_type=(data.get("activity_type") or "reflection_prompt").strip(),
        instructions=instructions,
        content=data.get("content") or {},
        published=bool(data.get("published", True)),
    )
    db.session.add(act)
    db.session.commit()
    return jsonify({"activity": act.to_dict()}), 201


@admin_bp.put("/activities/<activity_id>")
@admin_required
def update_activity(activity_id: str):
    a_uuid = _parse_uuid(activity_id)
    act = db.session.get(Activity, a_uuid) if a_uuid else None
    if not act:
        return jsonify({"error": "Activity not found."}), 404
    data = request.get_json(silent=True) or {}
    for field in ("title", "activity_type", "instructions"):
        if field in data:
            setattr(act, field, str(data[field]).strip())
    if "content" in data:
        act.content = data["content"]
    if "published" in data:
        act.published = bool(data["published"])
    db.session.commit()
    return jsonify({"activity": act.to_dict()})


@admin_bp.delete("/activities/<activity_id>")
@admin_required
def delete_activity(activity_id: str):
    a_uuid = _parse_uuid(activity_id)
    act = db.session.get(Activity, a_uuid) if a_uuid else None
    if not act:
        return jsonify({"error": "Activity not found."}), 404
    db.session.delete(act)
    db.session.commit()
    return jsonify({"message": "Activity deleted."})


# --- Quizzes CMS ---

@admin_bp.get("/quizzes")
@admin_required
def list_all_quizzes():
    quizzes = Quiz.query.all()
    return jsonify({"quizzes": [q.to_dict(include_questions=True, include_answers=True) for q in quizzes]})


@admin_bp.post("/quizzes")
@admin_required
def create_quiz():
    data = request.get_json(silent=True) or {}
    m_uuid = _parse_uuid(data.get("module_id"))
    mod = db.session.get(Module, m_uuid) if m_uuid else None
    if not mod:
        return jsonify({"error": "Valid module_id is required."}), 400
    title = (data.get("title") or "").strip()
    if not title:
        return jsonify({"error": "Quiz title is required."}), 400

    quiz = Quiz(
        module_id=mod.id,
        title=title,
        description=(data.get("description") or "").strip(),
        quiz_type=(data.get("quiz_type") or "knowledge").strip(),
        published=bool(data.get("published", True)),
    )
    db.session.add(quiz)
    db.session.flush()

    for idx, q_data in enumerate(data.get("questions") or [], start=1):
        db.session.add(
            QuizQuestion(
                quiz_id=quiz.id,
                question=q_data["question"],
                question_type=q_data.get("question_type", "mcq"),
                options=q_data["options"],
                correct_answer=q_data["correct_answer"],
                explanation=q_data.get("explanation", ""),
                display_order=int(q_data.get("display_order", idx)),
            )
        )
    db.session.commit()
    return jsonify({"quiz": quiz.to_dict(include_questions=True, include_answers=True)}), 201


@admin_bp.put("/quizzes/<quiz_id>")
@admin_required
def update_quiz(quiz_id: str):
    q_uuid = _parse_uuid(quiz_id)
    quiz = db.session.get(Quiz, q_uuid) if q_uuid else None
    if not quiz:
        return jsonify({"error": "Quiz not found."}), 404
    data = request.get_json(silent=True) or {}
    if "title" in data:
        quiz.title = str(data["title"]).strip()
    if "description" in data:
        quiz.description = str(data["description"]).strip()
    if "published" in data:
        quiz.published = bool(data["published"])
    db.session.commit()
    return jsonify({"quiz": quiz.to_dict(include_questions=True, include_answers=True)})


@admin_bp.post("/quizzes/<quiz_id>/questions")
@admin_required
def add_quiz_question(quiz_id: str):
    q_uuid = _parse_uuid(quiz_id)
    quiz = db.session.get(Quiz, q_uuid) if q_uuid else None
    if not quiz:
        return jsonify({"error": "Quiz not found."}), 404
    data = request.get_json(silent=True) or {}
    question_text = (data.get("question") or "").strip()
    options = data.get("options") or []
    correct_answer = (data.get("correct_answer") or "").strip()
    if not question_text or len(options) < 2 or not correct_answer:
        return jsonify({"error": "Question, at least 2 options, and correct_answer are required."}), 400

    qq = QuizQuestion(
        quiz_id=quiz.id,
        question=question_text,
        question_type=data.get("question_type", "mcq"),
        options=options,
        correct_answer=correct_answer,
        explanation=(data.get("explanation") or "").strip(),
        display_order=int(data.get("display_order", len(quiz.questions) + 1)),
    )
    db.session.add(qq)
    db.session.commit()
    return jsonify({"question": qq.to_dict(include_answer=True)}), 201


@admin_bp.put("/quiz-questions/<question_id>")
@admin_required
def update_quiz_question(question_id: str):
    qq_uuid = _parse_uuid(question_id)
    qq = db.session.get(QuizQuestion, qq_uuid) if qq_uuid else None
    if not qq:
        return jsonify({"error": "Question not found."}), 404
    data = request.get_json(silent=True) or {}
    for field in ("question", "correct_answer", "explanation", "question_type"):
        if field in data:
            setattr(qq, field, str(data[field]).strip())
    if "options" in data:
        qq.options = data["options"]
    if "display_order" in data:
        qq.display_order = int(data["display_order"])
    db.session.commit()
    return jsonify({"question": qq.to_dict(include_answer=True)})


@admin_bp.delete("/quiz-questions/<question_id>")
@admin_required
def delete_quiz_question(question_id: str):
    qq_uuid = _parse_uuid(question_id)
    qq = db.session.get(QuizQuestion, qq_uuid) if qq_uuid else None
    if not qq:
        return jsonify({"error": "Question not found."}), 404
    db.session.delete(qq)
    db.session.commit()
    return jsonify({"message": "Question deleted."})


# --- Personality Assessment CMS ---

@admin_bp.get("/assessments")
@admin_required
def list_all_assessments():
    assessments = PersonalityAssessment.query.all()
    dimensions = AssessmentDimension.query.all()
    return jsonify(
        {
            "assessments": [
                a.to_dict(include_questions=True, include_weights=True) for a in assessments
            ],
            "dimensions": [d.to_dict() for d in dimensions],
        }
    )


@admin_bp.post("/dimensions")
@admin_required
def create_dimension():
    data = request.get_json(silent=True) or {}
    m_uuid = _parse_uuid(data.get("module_id"))
    mod = db.session.get(Module, m_uuid) if m_uuid else None
    if not mod:
        return jsonify({"error": "Valid module_id is required."}), 400
    name = (data.get("name") or "").strip()
    description = (data.get("description") or "").strip()
    if not name or not description:
        return jsonify({"error": "Dimension name and description are required."}), 400
    dim = AssessmentDimension(
        module_id=mod.id,
        name=name,
        description=description,
        scoring_guidance=(data.get("scoring_guidance") or "").strip(),
    )
    db.session.add(dim)
    db.session.commit()
    return jsonify({"dimension": dim.to_dict()}), 201


@admin_bp.post("/assessments")
@admin_required
def create_assessment():
    data = request.get_json(silent=True) or {}
    m_uuid = _parse_uuid(data.get("module_id"))
    mod = db.session.get(Module, m_uuid) if m_uuid else None
    if not mod:
        return jsonify({"error": "Valid module_id is required."}), 400
    title = (data.get("title") or "").strip()
    if not title:
        return jsonify({"error": "Assessment title is required."}), 400

    latest_ver = (
        db.session.query(func.max(PersonalityAssessment.version))
        .filter_by(module_id=mod.id)
        .scalar()
        or 0
    )
    assessment = PersonalityAssessment(
        module_id=mod.id,
        title=title,
        description=(data.get("description") or "").strip(),
        version=int(data.get("version", latest_ver + 1)),
        published=bool(data.get("published", True)),
    )
    db.session.add(assessment)
    db.session.flush()

    for idx, q_data in enumerate(data.get("questions") or [], start=1):
        pq = PersonalityQuestion(
            assessment_id=assessment.id,
            scenario=q_data.get("scenario", ""),
            question=q_data["question"],
            display_order=int(q_data.get("display_order", idx)),
        )
        db.session.add(pq)
        db.session.flush()
        for opt_data in q_data.get("options") or []:
            db.session.add(
                PersonalityOption(
                    question_id=pq.id,
                    option_text=opt_data["option_text"],
                    scoring_weights=opt_data.get("scoring_weights") or {},
                )
            )

    db.session.commit()
    return jsonify({"assessment": assessment.to_dict(include_questions=True, include_weights=True)}), 201


@admin_bp.put("/assessments/<assessment_id>")
@admin_required
def update_assessment(assessment_id: str):
    a_uuid = _parse_uuid(assessment_id)
    assessment = db.session.get(PersonalityAssessment, a_uuid) if a_uuid else None
    if not assessment:
        return jsonify({"error": "Assessment not found."}), 404
    data = request.get_json(silent=True) or {}
    if "title" in data:
        assessment.title = str(data["title"]).strip()
    if "description" in data:
        assessment.description = str(data["description"]).strip()
    if "published" in data:
        assessment.published = bool(data["published"])
    if data.get("bump_version"):
        assessment.version += 1
    db.session.commit()
    return jsonify({"assessment": assessment.to_dict(include_questions=True, include_weights=True)})


@admin_bp.post("/assessments/<assessment_id>/questions")
@admin_required
def add_assessment_question(assessment_id: str):
    a_uuid = _parse_uuid(assessment_id)
    assessment = db.session.get(PersonalityAssessment, a_uuid) if a_uuid else None
    if not assessment:
        return jsonify({"error": "Assessment not found."}), 404
    data = request.get_json(silent=True) or {}
    question_text = (data.get("question") or "").strip()
    scenario_text = (data.get("scenario") or "").strip()
    options = data.get("options") or []
    if not question_text or not scenario_text or len(options) < 2:
        return jsonify({"error": "Scenario, question, and at least 2 options are required."}), 400

    pq = PersonalityQuestion(
        assessment_id=assessment.id,
        scenario=scenario_text,
        question=question_text,
        display_order=int(data.get("display_order", len(assessment.questions) + 1)),
    )
    db.session.add(pq)
    db.session.flush()
    for opt in options:
        db.session.add(
            PersonalityOption(
                question_id=pq.id,
                option_text=opt["option_text"],
                scoring_weights=opt.get("scoring_weights") or {},
            )
        )
    # Bump scoring version when question/weight configuration changes
    assessment.version += 1
    db.session.commit()
    return jsonify({"question": pq.to_dict(include_weights=True), "assessment_version": assessment.version}), 201


@admin_bp.put("/assessment-options/<option_id>")
@admin_required
def update_assessment_option(option_id: str):
    o_uuid = _parse_uuid(option_id)
    opt = db.session.get(PersonalityOption, o_uuid) if o_uuid else None
    if not opt:
        return jsonify({"error": "Option not found."}), 404
    data = request.get_json(silent=True) or {}
    if "option_text" in data:
        opt.option_text = str(data["option_text"]).strip()
    if "scoring_weights" in data and isinstance(data["scoring_weights"], dict):
        opt.scoring_weights = data["scoring_weights"]
        pq = db.session.get(PersonalityQuestion, opt.question_id)
        if pq:
            assessment = db.session.get(PersonalityAssessment, pq.assessment_id)
            if assessment:
                assessment.version += 1
    db.session.commit()
    return jsonify({"option": opt.to_dict(include_weights=True)})


@admin_bp.post("/assessments/<assessment_id>/preview")
@admin_required
def preview_assessment_scoring(assessment_id: str):
    """Simulate assessment scoring in-memory for admin configuration verification without saving student records."""
    a_uuid = _parse_uuid(assessment_id)
    assessment = db.session.get(PersonalityAssessment, a_uuid) if a_uuid else None
    if not assessment:
        return jsonify({"error": "Assessment not found."}), 404

    dimensions = AssessmentDimension.query.filter_by(module_id=assessment.module_id).all()
    dim_names = [d.name for d in dimensions]
    payload = request.get_json(silent=True) or {}
    answers = payload.get("answers") or {}

    earned = {d: 0.0 for d in dim_names}
    max_possible = {d: 0.0 for d in dim_names}
    for q in assessment.questions:
        chosen_id = answers.get(str(q.id))
        options_map = {str(o.id): o for o in q.options}
        chosen = options_map.get(str(chosen_id)) if chosen_id else (q.options[0] if q.options else None)
        if not chosen:
            continue
        for d in dim_names:
            earned[d] += float((chosen.scoring_weights or {}).get(d, 0.0))
            max_possible[d] += max(
                (float((o.scoring_weights or {}).get(d, 0.0)) for o in q.options),
                default=0.0,
            )

    scores = {
        d: round((earned[d] / max_possible[d]) * 100.0, 1) if max_possible[d] > 0 else 0.0
        for d in dim_names
    }
    return jsonify({"scoring_version": assessment.version, "dimension_scores": scores})


# --- Scenarios CMS ---

@admin_bp.get("/scenarios")
@admin_required
def list_all_scenarios():
    scenarios = Scenario.query.order_by(Scenario.created_at).all()
    return jsonify({"scenarios": [s.to_dict() for s in scenarios]})


@admin_bp.post("/scenarios")
@admin_required
def create_scenario():
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    situation = (data.get("situation") or "").strip()
    guidance = (data.get("educational_guidance") or "").strip()
    if not title or not situation or not guidance:
        return jsonify({"error": "Title, situation, and educational_guidance are required."}), 400

    scenario = Scenario(
        module_id=_parse_uuid(data.get("module_id")),
        title=title,
        situation=situation,
        stakeholders=data.get("stakeholders") or [],
        values=data.get("values") or [],
        possible_actions=data.get("possible_actions") or [],
        educational_guidance=guidance,
        published=bool(data.get("published", True)),
    )
    db.session.add(scenario)
    db.session.commit()
    return jsonify({"scenario": scenario.to_dict()}), 201


@admin_bp.put("/scenarios/<scenario_id>")
@admin_required
def update_scenario(scenario_id: str):
    s_uuid = _parse_uuid(scenario_id)
    scenario = db.session.get(Scenario, s_uuid) if s_uuid else None
    if not scenario:
        return jsonify({"error": "Scenario not found."}), 404
    data = request.get_json(silent=True) or {}
    for field in ("title", "situation", "educational_guidance"):
        if field in data:
            setattr(scenario, field, str(data[field]).strip())
    for field in ("stakeholders", "values", "possible_actions"):
        if field in data:
            setattr(scenario, field, data[field])
    if "published" in data:
        scenario.published = bool(data["published"])
    db.session.commit()
    return jsonify({"scenario": scenario.to_dict()})


@admin_bp.delete("/scenarios/<scenario_id>")
@admin_required
def delete_scenario(scenario_id: str):
    s_uuid = _parse_uuid(scenario_id)
    scenario = db.session.get(Scenario, s_uuid) if s_uuid else None
    if not scenario:
        return jsonify({"error": "Scenario not found."}), 404
    db.session.delete(scenario)
    db.session.commit()
    return jsonify({"message": "Scenario deleted."})


# --- Student Management ---

@admin_bp.get("/students")
@admin_required
def list_students():
    students = User.query.filter_by(role="student").order_by(User.created_at.desc()).all()
    payload = []
    for stu in students:
        progress_rows = UserProgress.query.filter_by(user_id=stu.id).all()
        completed_modules = sum(1 for p in progress_rows if p.completed)
        avg_progress = (
            round(sum(p.progress for p in progress_rows) / 4.0, 1)
            if progress_rows
            else 0.0
        )
        payload.append(
            {
                **stu.to_dict(),
                "completed_modules": completed_modules,
                "overall_progress": avg_progress,
                "quiz_attempts_count": QuizAttempt.query.filter_by(user_id=stu.id).count(),
                "scenario_attempts_count": ScenarioAttempt.query.filter_by(user_id=stu.id).count(),
            }
        )
    return jsonify({"students": payload})


@admin_bp.patch("/students/<student_id>/status")
@admin_required
def toggle_student_status(student_id: str):
    u_uuid = _parse_uuid(student_id)
    student = db.session.get(User, u_uuid) if u_uuid else None
    if not student or student.role != "student":
        return jsonify({"error": "Student not found."}), 404
    data = request.get_json(silent=True) or {}
    if "is_active" not in data:
        return jsonify({"error": "is_active boolean is required."}), 400
    student.is_active = bool(data["is_active"])
    db.session.commit()
    return jsonify({"student": student.to_dict()})
