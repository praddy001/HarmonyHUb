from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.extensions import db
from app.models.base import new_uuid, utcnow


class Quiz(db.Model):
    __tablename__ = "quizzes"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    module_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("modules.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    quiz_type: Mapped[str] = mapped_column(String(40), nullable=False, default="knowledge")
    published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    module = relationship("Module", back_populates="quizzes")
    questions = relationship(
        "QuizQuestion",
        back_populates="quiz",
        order_by="QuizQuestion.display_order",
        cascade="all, delete-orphan",
    )

    def to_dict(self, include_questions: bool = False, include_answers: bool = False) -> dict:
        data = {
            "id": str(self.id),
            "module_id": str(self.module_id),
            "title": self.title,
            "description": self.description,
            "quiz_type": self.quiz_type,
            "published": self.published,
            "question_count": len(self.questions),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_questions:
            data["questions"] = [q.to_dict(include_answer=include_answers) for q in self.questions]
        return data


class QuizQuestion(db.Model):
    __tablename__ = "quiz_questions"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    quiz_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    question: Mapped[str] = mapped_column(Text, nullable=False)
    question_type: Mapped[str] = mapped_column(String(32), nullable=False, default="mcq")
    options: Mapped[list] = mapped_column(JSON, nullable=False)
    correct_answer: Mapped[str] = mapped_column(String(500), nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False, default="")
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    quiz = relationship("Quiz", back_populates="questions")

    def to_dict(self, include_answer: bool = False) -> dict:
        data = {
            "id": str(self.id),
            "quiz_id": str(self.quiz_id),
            "question": self.question,
            "question_type": self.question_type,
            "options": self.options,
            "display_order": self.display_order,
        }
        if include_answer:
            data["correct_answer"] = self.correct_answer
            data["explanation"] = self.explanation
        return data


class QuizAttempt(db.Model):
    __tablename__ = "quiz_attempts"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    quiz_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    answers: Mapped[dict] = mapped_column(JSON, nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    total_questions: Mapped[int] = mapped_column(Integer, nullable=False)
    completed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    started_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    completed_at: Mapped[object | None] = mapped_column(DateTime(timezone=True), nullable=True, default=utcnow)

    def to_dict(self) -> dict:
        pct = round((self.score / self.total_questions) * 100, 1) if self.total_questions else 0.0
        return {
            "id": str(self.id),
            "user_id": str(self.user_id),
            "quiz_id": str(self.quiz_id),
            "answers": self.answers,
            "score": self.score,
            "total_questions": self.total_questions,
            "percentage": pct,
            "completed": self.completed,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
        }
