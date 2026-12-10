from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.extensions import db
from app.models.base import new_uuid, utcnow


class Module(db.Model):
    __tablename__ = "modules"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    unit: Mapped[str] = mapped_column(String(40), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[object] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    topics = relationship(
        "Topic",
        back_populates="module",
        order_by="Topic.display_order",
        cascade="all, delete-orphan",
    )
    quizzes = relationship("Quiz", back_populates="module", cascade="all, delete-orphan")
    dimensions = relationship("AssessmentDimension", back_populates="module", cascade="all, delete-orphan")
    assessments = relationship("PersonalityAssessment", back_populates="module", cascade="all, delete-orphan")
    scenarios = relationship("Scenario", back_populates="module")

    def to_dict(self, include_counts: bool = False) -> dict:
        data = {
            "id": str(self.id),
            "title": self.title,
            "slug": self.slug,
            "unit": self.unit,
            "description": self.description,
            "display_order": self.display_order,
            "published": self.published,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_counts:
            data["topic_count"] = len([t for t in self.topics if t.published])
            data["quiz_count"] = len([q for q in self.quizzes if q.published])
        return data


class Topic(db.Model):
    __tablename__ = "topics"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    module_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("modules.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[object] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    module = relationship("Module", back_populates="topics")
    activities = relationship("Activity", back_populates="topic", cascade="all, delete-orphan")

    def to_dict(self, include_activities: bool = False) -> dict:
        data = {
            "id": str(self.id),
            "module_id": str(self.module_id),
            "title": self.title,
            "content": self.content,
            "display_order": self.display_order,
            "published": self.published,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_activities:
            data["activities"] = [a.to_dict() for a in self.activities if a.published]
        return data


class Activity(db.Model):
    __tablename__ = "activities"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    topic_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("topics.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    activity_type: Mapped[str] = mapped_column(String(64), nullable=False)
    instructions: Mapped[str] = mapped_column(Text, nullable=False)
    content: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    topic = relationship("Topic", back_populates="activities")

    def to_dict(self) -> dict:
        return {
            "id": str(self.id),
            "topic_id": str(self.topic_id),
            "title": self.title,
            "activity_type": self.activity_type,
            "instructions": self.instructions,
            "content": self.content or {},
            "published": self.published,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class UserTopicCompletion(db.Model):
    __tablename__ = "user_topic_completions"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    topic_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("topics.id", ondelete="CASCADE"), nullable=False, index=True
    )
    completed_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    __table_args__ = (UniqueConstraint("user_id", "topic_id", name="uq_user_topic"),)


class UserActivityCompletion(db.Model):
    __tablename__ = "user_activity_completions"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    activity_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("activities.id", ondelete="CASCADE"), nullable=False, index=True
    )
    response: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    completed_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    __table_args__ = (UniqueConstraint("user_id", "activity_id", name="uq_user_activity"),)


class UserProgress(db.Model):
    __tablename__ = "user_progress"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    module_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("modules.id", ondelete="CASCADE"), nullable=False, index=True
    )
    progress: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    completed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    started_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    completed_at: Mapped[object | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_accessed_at: Mapped[object] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    user = relationship("User", back_populates="progress_records")

    __table_args__ = (UniqueConstraint("user_id", "module_id", name="uq_user_module_progress"),)

    def to_dict(self) -> dict:
        return {
            "id": str(self.id),
            "user_id": str(self.user_id),
            "module_id": str(self.module_id),
            "progress": round(self.progress, 1),
            "completed": self.completed,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "last_accessed_at": self.last_accessed_at.isoformat() if self.last_accessed_at else None,
        }


class UserBadge(db.Model):
    __tablename__ = "user_badges"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    badge_key: Mapped[str] = mapped_column(String(64), nullable=False)
    earned_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    user = relationship("User", back_populates="badges")

    __table_args__ = (UniqueConstraint("user_id", "badge_key", name="uq_user_badge"),)

    def to_dict(self) -> dict:
        return {
            "id": str(self.id),
            "badge_key": self.badge_key,
            "earned_at": self.earned_at.isoformat() if self.earned_at else None,
        }
