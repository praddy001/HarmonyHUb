from app.extensions import db
from app.models.curriculum import Module
from app.models.personality import (
    AssessmentDimension,
    PersonalityAssessment,
    PersonalityAttempt,
    PersonalityOption,
    PersonalityResult,
)


STRENGTH_DESCRIPTIONS = {
    "Self-awareness": "Takes time to notice inner thoughts, intentions, and assumptions before reacting.",
    "Emotional reflection": "Reflects thoughtfully on emotional responses rather than acting solely on impulse.",
    "Self-regulation orientation": "Shows interest in balancing personal habits, restraint, and daily well-being.",
    "Understanding of personal aspirations": "Distinguishes between lasting inner fulfillment and temporary external validation.",
    "Reflective decision-making": "Weighs options calmly and considers alignment with personal values.",
    "Trust orientation": "Approaches peers with goodwill and separates intention from temporary mistakes.",
    "Respect for others": "Values diverse perspectives and evaluates ideas without diminishing people.",
    "Cooperation": "Prefers collaborative problem-solving and shared team ownership.",
    "Empathy in everyday situations": "Considers how decisions affect the feelings and circumstances of others.",
    "Conflict-resolution approach": "Seeks constructive dialogue to resolve disagreements peacefully.",
    "Social responsibility": "Recognizes how everyday choices contribute to campus and community well-being.",
    "Environmental awareness": "Notices ecological impacts and the interdependence of natural systems.",
    "Resource responsibility": "Values mindful use of energy, water, and digital/physical materials.",
    "Sustainability orientation": "Considers long-term environmental consequences in everyday and technical choices.",
    "Understanding of interconnectedness": "Appreciates mutual coexistence across human, plant, animal, and material orders.",
    "Responsible consumption": "Reflects on genuine needs versus unnecessary material excess.",
    "Professional responsibility": "Takes ownership of engineering quality, reliability, and user safety.",
    "Ethical awareness": "Spots value tensions and ethical trade-offs in workplace and technical scenarios.",
    "Transparency orientation": "Favors honest communication about risks, data use, and system limitations.",
    "Data privacy awareness": "Prioritizes user consent, minimization, and protection of personal information.",
    "Accountability": "Accepts responsibility for technical outcomes rather than shifting blame.",
    "Responsible technology use": "Evaluates fairness, bias, and societal impact when designing or deploying technology.",
}

GROWTH_SUGGESTIONS = {
    "Self-awareness": "Practice pausing to distinguish between natural acceptance and external social conditioning in daily choices.",
    "Emotional reflection": "Try journaling briefly after stressful academic situations to observe what triggered your reaction.",
    "Self-regulation orientation": "Explore simple daily routines that balance mental clarity with physical well-being.",
    "Understanding of personal aspirations": "Reflect on what brings lasting satisfaction versus short-term achievement pressure.",
    "Reflective decision-making": "Before major decisions, list both immediate convenience and long-term value alignment.",
    "Trust orientation": "Practice separating a teammate's temporary mistake in competence from their underlying intention.",
    "Respect for others": "Ask clarifying questions when someone disagrees with you to understand their reasoning fully.",
    "Cooperation": "Look for opportunities to invite quieter team members into technical planning discussions.",
    "Empathy in everyday situations": "Consider how communication tone and timing affect teammates during tight deadlines.",
    "Conflict-resolution approach": "Practice addressing disagreements directly and calmly before small misunderstandings grow.",
    "Social responsibility": "Identify one community or peer-support initiative where your engineering skills can help.",
    "Environmental awareness": "Observe how the four orders of nature interact in your local campus or city ecosystem.",
    "Resource responsibility": "Audit one weekly habit—such as compute usage, electricity, or packaging—for mindful reduction.",
    "Sustainability orientation": "Explore lifecycle thinking when evaluating hardware, cloud usage, and consumer products.",
    "Understanding of interconnectedness": "Reflect on how human activity depends on ecological balance across all natural orders.",
    "Responsible consumption": "Pause before purchases to ask whether the item serves a genuine need of the body or social comparison.",
    "Professional responsibility": "Review engineering standards and duty-of-care responsibilities when shipping software under pressure.",
    "Ethical awareness": "Practice identifying all stakeholders—especially indirect users—before finalizing technical designs.",
    "Transparency orientation": "Explore clear, plain-language ways to explain system limitations, bugs, or risks to stakeholders.",
    "Data privacy awareness": "Consider data-minimization and explicit user consent whenever building features that collect user data.",
    "Accountability": "Practice documenting and communicating technical issues early rather than waiting until release.",
    "Responsible technology use": "Examine potential algorithmic bias and accessibility gaps in software projects you build.",
}


def score_personality_assessment(
    user_id,
    assessment: PersonalityAssessment,
    answers: dict[str, str],
) -> tuple[PersonalityAttempt, PersonalityResult]:
    """Compute transparent, reproducible dimension scores from scenario option weights."""
    questions = sorted(assessment.questions, key=lambda q: q.display_order)
    if not questions:
        raise ValueError("This assessment has no configured questions.")

    dimensions = AssessmentDimension.query.filter_by(module_id=assessment.module_id).all()
    dim_names = [d.name for d in dimensions]

    earned: dict[str, float] = {name: 0.0 for name in dim_names}
    max_possible: dict[str, float] = {name: 0.0 for name in dim_names}
    normalized_answers: dict[str, str] = {}

    for question in questions:
        qid = str(question.id)
        chosen_option_id = answers.get(qid)
        if not chosen_option_id:
            raise ValueError(f"Please answer all scenario questions (missing question {question.display_order}).")

        options_by_id = {str(opt.id): opt for opt in question.options}
        chosen_opt: PersonalityOption | None = options_by_id.get(str(chosen_option_id))
        if not chosen_opt:
            raise ValueError(f"Invalid option selected for question {question.display_order}.")

        normalized_answers[qid] = str(chosen_opt.id)

        # Accumulate weights from chosen option and theoretical max per dimension
        for dim_name in dim_names:
            chosen_weight = float((chosen_opt.scoring_weights or {}).get(dim_name, 0.0))
            earned[dim_name] += chosen_weight
            best_for_q = max(
                (float((opt.scoring_weights or {}).get(dim_name, 0.0)) for opt in question.options),
                default=0.0,
            )
            max_possible[dim_name] += max(0.0, best_for_q)

        # Include any extra dimensions referenced in weights even if not pre-listed
        for dim_name, weight in (chosen_opt.scoring_weights or {}).items():
            if dim_name not in earned:
                dim_names.append(dim_name)
                earned[dim_name] = float(weight)
                max_possible[dim_name] = max(
                    (float((opt.scoring_weights or {}).get(dim_name, 0.0)) for opt in question.options),
                    default=0.0,
                )

    dimension_scores: dict[str, float] = {}
    for dim_name in dim_names:
        denom = max_possible.get(dim_name, 0.0)
        if denom > 0:
            score = round(min(100.0, max(0.0, (earned[dim_name] / denom) * 100.0)), 1)
        else:
            score = 0.0
        dimension_scores[dim_name] = score

    sorted_dims = sorted(dimension_scores.items(), key=lambda item: item[1], reverse=True)
    top_dims = [name for name, val in sorted_dims[:3] if val >= 55.0] or [name for name, _ in sorted_dims[:2]]
    low_dims = [name for name, val in reversed(sorted_dims) if val < 70.0][:2]
    if not low_dims and len(sorted_dims) >= 2:
        low_dims = [sorted_dims[-1][0]]

    strengths = [
        {
            "dimension": dim,
            "score": dimension_scores[dim],
            "insight": STRENGTH_DESCRIPTIONS.get(
                dim, f"Your responses suggest consistent attention to {dim.lower()}."
            ),
        }
        for dim in top_dims
    ]

    growth_areas = [
        {
            "dimension": dim,
            "score": dimension_scores[dim],
            "suggestion": GROWTH_SUGGESTIONS.get(
                dim, f"Consider exploring practical exercises related to {dim.lower()}."
            ),
        }
        for dim in low_dims
    ]

    top_phrase = " and ".join(d.lower() for d in top_dims[:2]) if top_dims else "balanced reflection"
    focus_phrase = low_dims[0].lower() if low_dims else "continued self-reflection"
    module = db.session.get(Module, assessment.module_id)
    module_title = module.title if module else "this module"

    personalized_summary = (
        f"In the scenarios presented for {module_title}, your responses suggest a strong orientation "
        f"toward {top_phrase}. You tended to prefer thoughtful approaches that align with these values. "
        f"As a constructive next step for reflection, you may find it helpful to explore {focus_phrase} "
        f"in everyday and engineering contexts."
    )

    recommended_actions = [
        {
            "type": "reflection",
            "title": f"Reflect on {low_dims[0]}" if low_dims else "Deepen your reflection",
            "description": GROWTH_SUGGESTIONS.get(
                low_dims[0] if low_dims else "",
                "Write a short private journal note about one scenario from this assessment.",
            ),
        },
        {
            "type": "module",
            "title": f"Revisit key topics in {module_title}",
            "description": "Connect these scenario patterns back to the core UHV principles in this module.",
        },
        {
            "type": "scenario",
            "title": "Practice in the IT Ethical Scenario Simulator",
            "description": "Test how your approach applies to real-world engineering dilemmas.",
        },
    ]

    attempt = PersonalityAttempt(
        user_id=user_id,
        assessment_id=assessment.id,
        answers=normalized_answers,
        scoring_version=assessment.version,
        completed=True,
    )
    db.session.add(attempt)
    db.session.flush()

    result = PersonalityResult(
        user_id=user_id,
        assessment_id=assessment.id,
        attempt_id=attempt.id,
        dimension_scores=dimension_scores,
        strengths=strengths,
        growth_areas=growth_areas,
        personalized_summary=personalized_summary,
        recommended_actions=recommended_actions,
        scoring_version=assessment.version,
    )
    db.session.add(result)
    db.session.flush()
    return attempt, result


def build_overall_harmony_profile(user_id) -> dict:
    """Combine all completed course assessments into the overall HarmonyHub Personal Growth Profile."""
    modules = Module.query.filter_by(published=True).order_by(Module.display_order).all()
    module_profiles = []
    combined_dimensions: dict[str, float] = {}
    all_strengths = []
    all_growth_areas = []
    completed_count = 0

    for mod in modules:
        assessment = (
            PersonalityAssessment.query.filter_by(module_id=mod.id, published=True)
            .order_by(PersonalityAssessment.version.desc())
            .first()
        )
        latest_result = None
        if assessment:
            latest_result = (
                PersonalityResult.query.filter_by(user_id=user_id, assessment_id=assessment.id)
                .order_by(PersonalityResult.created_at.desc())
                .first()
            )
        if latest_result:
            completed_count += 1
            for k, v in (latest_result.dimension_scores or {}).items():
                combined_dimensions[k] = v
            all_strengths.extend(latest_result.strengths or [])
            all_growth_areas.extend(latest_result.growth_areas or [])

        module_profiles.append(
            {
                "module_id": str(mod.id),
                "module_title": mod.title,
                "module_slug": mod.slug,
                "unit": mod.unit,
                "assessment_id": str(assessment.id) if assessment else None,
                "assessment_title": assessment.title if assessment else None,
                "completed": latest_result is not None,
                "result": latest_result.to_dict() if latest_result else None,
            }
        )

    # Deduplicate and sort top strengths / growth areas
    unique_strengths = sorted(all_strengths, key=lambda x: x.get("score", 0), reverse=True)[:5]
    unique_growth = sorted(all_growth_areas, key=lambda x: x.get("score", 100))[:4]

    is_complete = len(modules) > 0 and completed_count >= len(modules)
    if is_complete:
        top_names = ", ".join(s["dimension"].lower() for s in unique_strengths[:3])
        overall_summary = (
            f"Across all four UHV modules, your responses suggest consistent strengths in {top_names}. "
            f"These patterns indicate how you tended to approach personal, interpersonal, ecological, "
            f"and professional situations presented in HarmonyHub."
        )
    elif completed_count > 0:
        overall_summary = (
            f"You have completed {completed_count} of {len(modules)} course assessments. "
            f"Complete the remaining module assessments to unlock your full four-pillar HarmonyHub Personal Growth Profile."
        )
    else:
        overall_summary = (
            "Complete the end-of-course characteristics assessment in each module to build your "
            "personalized HarmonyHub Personal Growth Profile."
        )

    return {
        "completed_modules": completed_count,
        "total_modules": len(modules),
        "is_complete": is_complete,
        "overall_summary": overall_summary,
        "combined_dimensions": combined_dimensions,
        "top_strengths": unique_strengths,
        "growth_areas": unique_growth,
        "module_profiles": module_profiles,
        "safeguard_notice": (
            "Educational Self-Reflection Notice: This profile summarizes patterns in your responses to "
            "course scenarios. It is not a psychological diagnosis, personality test label, or moral score, "
            "and is never used for grading, admissions, or rankings."
        ),
    }
