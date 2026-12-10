from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.extensions import db
from app.models.base import new_uuid, utcnow


class AssessmentDimension(db.Model):
    __tablename__ = "assessment_dimensions"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    module_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("modules.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    scoring_guidance: Mapped[str] = mapped_column(Text, nullable=False, default="")

    module = relationship("Module", back_populates="dimensions")

    def to_dict(self) -> dict:
        return {
            "id": str(self.id),
            "module_id": str(self.module_id),
            "name": self.name,
            "description": self.description,
            "scoring_guidance": self.scoring_guidance,
        }


class PersonalityAssessment(db.Model):
    __tablename__ = "personality_assessments"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    module_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("modules.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    module = relationship("Module", back_populates="assessments")
    questions = relationship(
        "PersonalityQuestion",
        back_populates="assessment",
        order_by="PersonalityQuestion.display_order",
        cascade="all, delete-orphan",
    )

    def to_dict(self, include_questions: bool = False, include_weights: bool = False) -> dict:
        data = {
            "id": str(self.id),
            "module_id": str(self.module_id),
            "title": self.title,
            "description": self.description,
            "version": self.version,
            "published": self.published,
            "question_count": len(self.questions),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_questions:
            data["questions"] = [q.to_dict(include_weights=include_weights) for q in self.questions]
        return data


class PersonalityQuestion(db.Model):
    __tablename__ = "personality_questions"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    assessment_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("personality_assessments.id", ondelete="CASCADE"), nullable=False, index=True
    )
    question: Mapped[str] = mapped_column(Text, nullable=False)
    scenario: Mapped[str] = mapped_column(Text, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    assessment = relationship("PersonalityAssessment", back_populates="questions")
    options = relationship(
        "PersonalityOption",
        back_populates="question",
        cascade="all, delete-orphan",
    )

    def to_dict(self, include_weights: bool = False) -> dict:
        return {
            "id": str(self.id),
            "assessment_id": str(self.assessment_id),
            "question": self.question,
            "scenario": self.scenario,
            "display_order": self.display_order,
            "options": [o.to_dict(include_weights=include_weights) for o in self.options],
        }


class PersonalityOption(db.Model):
    __tablename__ = "personality_options"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    question_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("personality_questions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    option_text: Mapped[str] = mapped_column(Text, nullable=False)
    scoring_weights: Mapped[dict] = mapped_column(JSON, nullable=False)

    question = relationship("PersonalityQuestion", back_populates="options")

    def to_dict(self, include_weights: bool = False) -> dict:
        data = {
            "id": str(self.id),
            "question_id": str(self.question_id),
            "option_text": self.option_text,
        }
        if include_weights:
            data["scoring_weights"] = self.scoring_weights
        return data


class PersonalityAttempt(db.Model):
    __tablename__ = "personality_attempts"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    assessment_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("personality_assessments.id", ondelete="CASCADE"), nullable=False, index=True
    )
    answers: Mapped[dict] = mapped_column(JSON, nullable=False)
    scoring_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    completed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    completed_at: Mapped[object | None] = mapped_column(DateTime(timezone=True), nullable=True, default=utcnow)


class PersonalityResult(db.Model):
    __tablename__ = "personality_results"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    assessment_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("personality_assessments.id", ondelete="CASCADE"), nullable=False, index=True
    )
    attempt_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("personality_attempts.id", ondelete="CASCADE"), nullable=False, index=True
    )
    dimension_scores: Mapped[dict] = mapped_column(JSON, nullable=False)
    strengths: Mapped[list] = mapped_column(JSON, nullable=False)
    growth_areas: Mapped[list] = mapped_column(JSON, nullable=False)
    personalized_summary: Mapped[str] = mapped_column(Text, nullable=False)
    recommended_actions: Mapped[list | None] = mapped_column(JSON, nullable=True)
    reflection_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    scoring_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    def to_dict(self) -> dict:
        return {
            "id": str(self.id),
            "user_id": str(self.user_id),
            "assessment_id": str(self.assessment_id),
            "attempt_id": str(self.attempt_id),
            "dimension_scores": self.dimension_scores,
            "strengths": self.strengths,
            "growth_areas": self.growth_areas,
            "personalized_summary": self.personalized_summary,
            "recommended_actions": self.recommended_actions or [],
            "reflection_note": self.reflection_note,
            "scoring_version": self.scoring_version,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
