import os
from app import create_app
from app.extensions import db
from app.models import (
    Activity,
    AssessmentDimension,
    Module,
    PersonalityAssessment,
    PersonalityOption,
    PersonalityQuestion,
    Quiz,
    QuizQuestion,
    Scenario,
    Topic,
    User,
)
from app.utils.security import hash_password
from seed_data.modules_part1 import MODULE_1_DATA, MODULE_2_DATA
from seed_data.modules_part2 import MODULE_3_DATA, MODULE_4_DATA
from seed_data.scenarios_data import SCENARIOS_DATA


def ensure_admin_user(email: str, full_name: str, password: str) -> User:
    normalized = email.strip().lower()
    user = User.query.filter_by(email=normalized).first()
    if user:
        user.role = "admin"
        user.is_email_verified = True
        user.is_active = True
        db.session.commit()
        return user

    user = User(
        full_name=full_name.strip(),
        email=normalized,
        password_hash=hash_password(password),
        role="admin",
        is_email_verified=True,
        is_active=True,
    )
    db.session.add(user)
    db.session.commit()
    return user


def _seed_module_bundle(data: dict) -> Module:
    mod = Module.query.filter_by(slug=data["slug"]).first()
    if mod:
        return mod

    mod = Module(
        title=data["title"],
        slug=data["slug"],
        unit=data["unit"],
        description=data["description"],
        display_order=data["display_order"],
        published=True,
    )
    db.session.add(mod)
    db.session.flush()

    for t_data in data["topics"]:
        topic = Topic(
            module_id=mod.id,
            title=t_data["title"],
            content=t_data["content"],
            display_order=t_data["display_order"],
            published=True,
        )
        db.session.add(topic)
        db.session.flush()

        for act_data in t_data.get("activities", []):
            db.session.add(
                Activity(
                    topic_id=topic.id,
                    title=act_data["title"],
                    activity_type=act_data["activity_type"],
                    instructions=act_data["instructions"],
                    content=act_data.get("content") or {},
                    published=True,
                )
            )

    quiz_data = data["quiz"]
    quiz = Quiz(
        module_id=mod.id,
        title=quiz_data["title"],
        description=quiz_data["description"],
        quiz_type="knowledge",
        published=True,
    )
    db.session.add(quiz)
    db.session.flush()

    for idx, q in enumerate(quiz_data["questions"], start=1):
        db.session.add(
            QuizQuestion(
                quiz_id=quiz.id,
                question=q["question"],
                question_type="mcq",
                options=q["options"],
                correct_answer=q["correct_answer"],
                explanation=q["explanation"],
                display_order=idx,
            )
        )

    for dim_name, dim_desc in data["dimensions"]:
        db.session.add(
            AssessmentDimension(
                module_id=mod.id,
                name=dim_name,
                description=dim_desc,
                scoring_guidance="Normalized 0-100 based on weighted scenario option preferences.",
            )
        )

    assess_data = data["assessment"]
    assessment = PersonalityAssessment(
        module_id=mod.id,
        title=assess_data["title"],
        description=assess_data["description"],
        version=1,
        published=True,
    )
    db.session.add(assessment)
    db.session.flush()

    for idx, pq_data in enumerate(assess_data["questions"], start=1):
        pq = PersonalityQuestion(
            assessment_id=assessment.id,
            scenario=pq_data["scenario"],
            question=pq_data["question"],
            display_order=idx,
        )
        db.session.add(pq)
        db.session.flush()

        for opt in pq_data["options"]:
            db.session.add(
                PersonalityOption(
                    question_id=pq.id,
                    option_text=opt["text"],
                    scoring_weights=opt["weights"],
                )
            )

    return mod


def _seed_scenarios(modules_by_slug: dict[str, Module]) -> None:
    for item in SCENARIOS_DATA:
        exists = Scenario.query.filter_by(title=item["title"]).first()
        if exists:
            continue
        mod = modules_by_slug.get(item["module_slug"])
        db.session.add(
            Scenario(
                module_id=mod.id if mod else None,
                title=item["title"],
                situation=item["situation"],
                stakeholders=item["stakeholders"],
                values=item["values"],
                possible_actions=item["possible_actions"],
                educational_guidance=item["educational_guidance"],
                published=True,
            )
        )


def seed_all() -> None:
    modules_by_slug = {}
    for mod_data in (MODULE_1_DATA, MODULE_2_DATA, MODULE_3_DATA, MODULE_4_DATA):
        mod = _seed_module_bundle(mod_data)
        modules_by_slug[mod.slug] = mod

    db.session.flush()
    _seed_scenarios(modules_by_slug)
    db.session.commit()

    admin_email = os.environ.get("ADMIN_EMAIL", "").strip()
    admin_password = os.environ.get("ADMIN_PASSWORD", "").strip()
    admin_name = os.environ.get("ADMIN_NAME", "HarmonyHub Faculty Admin").strip()
    if admin_email and admin_password:
        ensure_admin_user(admin_email, admin_name, admin_password)


if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        seed_all()
        print("Seeded HarmonyHub curriculum, assessments, and ethical scenarios.")
