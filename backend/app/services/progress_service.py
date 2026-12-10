from datetime import date, timedelta
from app.extensions import db
from app.models.base import utcnow
from app.models.curriculum import (
    Activity,
    Module,
    Topic,
    UserActivityCompletion,
    UserBadge,
    UserProgress,
    UserTopicCompletion,
)
from app.models.engagement import Reflection, ScenarioAttempt
from app.models.personality import PersonalityAssessment, PersonalityResult
from app.models.quiz import Quiz, QuizAttempt


BADGE_CATALOG = {
    "self_explorer": {
        "key": "self_explorer",
        "name": "Self Explorer",
        "description": "Completed Module 1: Harmony in the Human Being, including topics, activities, knowledge quiz, and self-understanding profile.",
    },
    "relationship_builder": {
        "key": "relationship_builder",
        "name": "Relationship Builder",
        "description": "Completed Module 2: Harmony in Family and Society, including topics, activities, knowledge quiz, and relationship profile.",
    },
    "nature_conscious": {
        "key": "nature_conscious",
        "name": "Nature Conscious",
        "description": "Completed Module 3: Harmony in Nature and Existence, including topics, activities, knowledge quiz, and sustainability profile.",
    },
    "ethics_in_it": {
        "key": "ethics_in_it",
        "name": "Ethics in IT",
        "description": "Completed Module 4: Professional Ethics and at least one IT Ethical Scenario simulation.",
    },
    "harmony_explorer": {
        "key": "harmony_explorer",
        "name": "Harmony Explorer",
        "description": "Completed all four UHV modules and generated your overall HarmonyHub Personal Growth Profile.",
    },
}


def recalculate_module_progress(user_id, module_id) -> UserProgress:
    """Compute real module completion percentage from topics, activities, quiz, and assessment."""
    module = db.session.get(Module, module_id)
    if not module:
        raise ValueError("Module not found")

    published_topics = Topic.query.filter_by(module_id=module_id, published=True).all()
    topic_ids = [t.id for t in published_topics]
    completed_topics = (
        UserTopicCompletion.query.filter(
            UserTopicCompletion.user_id == user_id,
            UserTopicCompletion.topic_id.in_(topic_ids),
        ).count()
        if topic_ids
        else 0
    )

    published_activities = (
        Activity.query.join(Topic, Activity.topic_id == Topic.id)
        .filter(Topic.module_id == module_id, Topic.published.is_(True), Activity.published.is_(True))
        .all()
    )
    activity_ids = [a.id for a in published_activities]
    completed_activities = (
        UserActivityCompletion.query.filter(
            UserActivityCompletion.user_id == user_id,
            UserActivityCompletion.activity_id.in_(activity_ids),
        ).count()
        if activity_ids
        else 0
    )

    published_quizzes = Quiz.query.filter_by(module_id=module_id, published=True).all()
    quiz_ids = [q.id for q in published_quizzes]
    completed_quizzes = 0
    for qid in quiz_ids:
        if QuizAttempt.query.filter_by(user_id=user_id, quiz_id=qid, completed=True).first():
            completed_quizzes += 1

    published_assessments = PersonalityAssessment.query.filter_by(module_id=module_id, published=True).all()
    assessment_ids = [a.id for a in published_assessments]
    completed_assessments = 0
    for aid in assessment_ids:
        if PersonalityResult.query.filter_by(user_id=user_id, assessment_id=aid).first():
            completed_assessments += 1

    total_items = len(topic_ids) + len(activity_ids) + len(quiz_ids) + len(assessment_ids)
    done_items = completed_topics + completed_activities + completed_quizzes + completed_assessments

    percentage = round((done_items / total_items) * 100.0, 1) if total_items > 0 else 0.0
    is_completed = total_items > 0 and done_items >= total_items

    progress_row = UserProgress.query.filter_by(user_id=user_id, module_id=module_id).first()
    now = utcnow()
    if not progress_row:
        progress_row = UserProgress(
            user_id=user_id,
            module_id=module_id,
            progress=percentage,
            completed=is_completed,
            started_at=now,
            completed_at=now if is_completed else None,
            last_accessed_at=now,
        )
        db.session.add(progress_row)
    else:
        progress_row.progress = percentage
        progress_row.completed = is_completed
        progress_row.last_accessed_at = now
        if is_completed and not progress_row.completed_at:
            progress_row.completed_at = now

    db.session.flush()
    evaluate_and_award_badges(user_id)
    return progress_row


def _award_badge_if_missing(user_id, badge_key: str) -> bool:
    existing = UserBadge.query.filter_by(user_id=user_id, badge_key=badge_key).first()
    if existing:
        return False
    db.session.add(UserBadge(user_id=user_id, badge_key=badge_key))
    return True


def evaluate_and_award_badges(user_id) -> list[str]:
    """Award badges strictly based on verified completion conditions, never moral/personality scores."""
    newly_awarded: list[str] = []
    modules = Module.query.filter_by(published=True).order_by(Module.display_order).all()
    progress_map = {
        str(p.module_id): p for p in UserProgress.query.filter_by(user_id=user_id).all()
    }

    slug_to_badge = {
        "harmony-in-human-being": "self_explorer",
        "harmony-in-family-and-society": "relationship_builder",
        "harmony-in-nature-and-existence": "nature_conscious",
        "professional-ethics-and-values": "ethics_in_it",
    }

    scenario_completed_count = ScenarioAttempt.query.filter_by(user_id=user_id, completed=True).count()
    completed_modules_count = 0

    for mod in modules:
        prog = progress_map.get(str(mod.id))
        if prog and prog.completed:
            completed_modules_count += 1
            badge_key = slug_to_badge.get(mod.slug)
            if badge_key == "ethics_in_it":
                if scenario_completed_count >= 1 and _award_badge_if_missing(user_id, badge_key):
                    newly_awarded.append(badge_key)
            elif badge_key:
                if _award_badge_if_missing(user_id, badge_key):
                    newly_awarded.append(badge_key)

    if len(modules) >= 4 and completed_modules_count >= 4:
        if _award_badge_if_missing(user_id, "harmony_explorer"):
            newly_awarded.append("harmony_explorer")

    return newly_awarded


def calculate_learning_streak(user_id) -> int:
    """Compute consecutive days of learning activity ending today or yesterday."""
    activity_dates: set[date] = set()

    for row in UserTopicCompletion.query.filter_by(user_id=user_id).all():
        if row.completed_at:
            activity_dates.add(row.completed_at.date())
    for row in UserActivityCompletion.query.filter_by(user_id=user_id).all():
        if row.completed_at:
            activity_dates.add(row.completed_at.date())
    for row in QuizAttempt.query.filter_by(user_id=user_id).all():
        if row.completed_at:
            activity_dates.add(row.completed_at.date())
    for row in ScenarioAttempt.query.filter_by(user_id=user_id).all():
        if row.created_at:
            activity_dates.add(row.created_at.date())
    for row in Reflection.query.filter_by(user_id=user_id).all():
        if row.created_at:
            activity_dates.add(row.created_at.date())
    for row in PersonalityResult.query.filter_by(user_id=user_id).all():
        if row.created_at:
            activity_dates.add(row.created_at.date())

    if not activity_dates:
        return 0

    today = utcnow().date()
    cursor = today if today in activity_dates else (today - timedelta(days=1))
    if cursor not in activity_dates:
        return 0

    streak = 0
    while cursor in activity_dates:
        streak += 1
        cursor = cursor - timedelta(days=1)
    return streak
