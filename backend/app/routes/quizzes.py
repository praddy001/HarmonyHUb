import uuid
from flask import Blueprint, jsonify, request

from app.extensions import db
from app.middleware.auth import get_current_user, student_or_admin_required
from app.models.base import utcnow
from app.models.quiz import Quiz, QuizAttempt
from app.services.progress_service import recalculate_module_progress

quizzes_bp = Blueprint("quizzes", __name__, url_prefix="/api/quizzes")


def _parse_uuid(value: str) -> uuid.UUID | None:
    try:
        return uuid.UUID(str(value))
    except ValueError:
        return None


@quizzes_bp.get("/<quiz_id>")
@student_or_admin_required
def get_quiz(quiz_id: str):
    q_uuid = _parse_uuid(quiz_id)
    if not q_uuid:
        return jsonify({"error": "Invalid quiz ID."}), 400
    quiz = db.session.get(Quiz, q_uuid)
    if not quiz or not quiz.published:
        return jsonify({"error": "Quiz not found."}), 404

    user = get_current_user()
    attempts = (
        QuizAttempt.query.filter_by(user_id=user.id, quiz_id=quiz.id)
        .order_by(QuizAttempt.completed_at.desc())
        .all()
    )
    return jsonify(
        {
            "quiz": quiz.to_dict(include_questions=True, include_answers=False),
            "attempts": [a.to_dict() for a in attempts],
        }
    )


@quizzes_bp.post("/<quiz_id>/submit")
@student_or_admin_required
def submit_quiz(quiz_id: str):
    q_uuid = _parse_uuid(quiz_id)
    if not q_uuid:
        return jsonify({"error": "Invalid quiz ID."}), 400
    quiz = db.session.get(Quiz, q_uuid)
    if not quiz or not quiz.published:
        return jsonify({"error": "Quiz not found."}), 404

    payload = request.get_json(silent=True) or {}
    submitted_answers = payload.get("answers") or {}
    if not isinstance(submitted_answers, dict):
        return jsonify({"error": "Answers must be a JSON object mapping question IDs to selected answers."}), 400

    questions = sorted(quiz.questions, key=lambda item: item.display_order)
    if not questions:
        return jsonify({"error": "This quiz has no questions yet."}), 400

    score = 0
    review = []
    normalized_answers = {}

    for q in questions:
        qid = str(q.id)
        chosen = submitted_answers.get(qid)
        if chosen is None:
            return jsonify({"error": f"Please answer question {q.display_order}."}), 400
        chosen_str = str(chosen).strip()
        normalized_answers[qid] = chosen_str
        is_correct = chosen_str == q.correct_answer
        if is_correct:
            score += 1
        review.append(
            {
                "question_id": qid,
                "question": q.question,
                "selected_answer": chosen_str,
                "correct_answer": q.correct_answer,
                "is_correct": is_correct,
                "explanation": q.explanation,
            }
        )

    user = get_current_user()
    now = utcnow()
    attempt = QuizAttempt(
        user_id=user.id,
        quiz_id=quiz.id,
        answers=normalized_answers,
        score=score,
        total_questions=len(questions),
        completed=True,
        started_at=now,
        completed_at=now,
    )
    db.session.add(attempt)
    db.session.flush()

    progress = recalculate_module_progress(user.id, quiz.module_id)
    db.session.commit()

    return (
        jsonify(
            {
                "attempt": attempt.to_dict(),
                "review": review,
                "user_progress": progress.to_dict(),
            }
        ),
        201,
    )


@quizzes_bp.get("/<quiz_id>/results")
@student_or_admin_required
def get_quiz_results(quiz_id: str):
    q_uuid = _parse_uuid(quiz_id)
    if not q_uuid:
        return jsonify({"error": "Invalid quiz ID."}), 400
    quiz = db.session.get(Quiz, q_uuid)
    if not quiz:
        return jsonify({"error": "Quiz not found."}), 404

    user = get_current_user()
    attempts = (
        QuizAttempt.query.filter_by(user_id=user.id, quiz_id=quiz.id)
        .order_by(QuizAttempt.completed_at.desc())
        .all()
    )
    latest_review = []
    if attempts:
        latest = attempts[0]
        for q in sorted(quiz.questions, key=lambda item: item.display_order):
            selected = (latest.answers or {}).get(str(q.id), "")
            latest_review.append(
                {
                    "question_id": str(q.id),
                    "question": q.question,
                    "selected_answer": selected,
                    "correct_answer": q.correct_answer,
                    "is_correct": selected == q.correct_answer,
                    "explanation": q.explanation,
                }
            )

    return jsonify(
        {
            "quiz": quiz.to_dict(include_questions=False),
            "attempts": [a.to_dict() for a in attempts],
            "latest_review": latest_review,
        }
    )
