
import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    String,
    Integer,
    Float,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    CheckConstraint,
    Boolean,
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class Participant(Base):
    __tablename__ = "participants"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    sessions: Mapped[list["Session"]] = relationship(
        back_populates="participant"
    )


class Session(Base):
    __tablename__ = "sessions"

    __table_args__ = (
        CheckConstraint(
            "exercise_type IN ('attention', 'memory', 'faces')",
            name="check_exercise_type",
        ),
        CheckConstraint(
            "status IN ('in_progress', 'completed', 'abandoned')",
            name="check_session_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    participant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("participants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    exercise_type: Mapped[str] = mapped_column(String(30), nullable=False)
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    duration_seconds: Mapped[int | None] = mapped_column(
        Integer, nullable=True
    )
    status: Mapped[str] = mapped_column(
        String(20), default="in_progress", nullable=False
    )

    participant: Mapped["Participant"] = relationship(
        back_populates="sessions"
    )
    result: Mapped["ExerciseResult | None"] = relationship(
        back_populates="session", uselist=False
    )


class ExerciseResult(Base):
    __tablename__ = "exercise_results"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("sessions.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    accuracy: Mapped[float | None] = mapped_column(Float, nullable=True)
    summary_data: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    session: Mapped["Session"] = relationship(back_populates="result")


class AttentionTrial(Base):
    __tablename__ = "attention_trials"

    __table_args__ = (
        UniqueConstraint(
            "session_id",
            "trial_number",
            name="uq_attention_session_trial",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    trial_number: Mapped[int] = mapped_column(Integer, nullable=False)
    stimulus_data: Mapped[dict] = mapped_column(JSONB, nullable=False)
    response_data: Mapped[dict] = mapped_column(JSONB, nullable=False)
    central_correct: Mapped[bool] = mapped_column(Boolean, nullable=False)
    peripheral_correct: Mapped[bool] = mapped_column(Boolean, nullable=False)
    response_time_ms: Mapped[int | None] = mapped_column(
        Integer, nullable=True
    )


class MemoryRound(Base):
    __tablename__ = "memory_rounds"

    __table_args__ = (
        UniqueConstraint(
            "session_id",
            "round_number",
            name="uq_memory_session_round",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    round_number: Mapped[int] = mapped_column(Integer, nullable=False)
    target_cells: Mapped[list] = mapped_column(JSONB, nullable=False)
    selected_cells: Mapped[list] = mapped_column(JSONB, nullable=False)
    target_count: Mapped[int] = mapped_column(Integer, nullable=False)
    selected_count: Mapped[int] = mapped_column(Integer, nullable=False)
    correct_count: Mapped[int] = mapped_column(Integer, nullable=False)
    incorrect_count: Mapped[int] = mapped_column(Integer, nullable=False)
    missed_count: Mapped[int] = mapped_column(Integer, nullable=False)
    accuracy: Mapped[float] = mapped_column(Float, nullable=False)


class VisitorResult(Base):
    __tablename__ = "visitor_results"

    __table_args__ = (
        UniqueConstraint(
            "session_id",
            "visitor_number",
            name="uq_visitor_session_number",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    visitor_number: Mapped[int] = mapped_column(Integer, nullable=False)
    name_correct: Mapped[bool] = mapped_column(Boolean, nullable=False)
    order_correct: Mapped[bool] = mapped_column(Boolean, nullable=False)
    selected_name: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )
    selected_order: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )
    name_response_time_ms: Mapped[int | None] = mapped_column(
        Integer, nullable=True
    )
    order_response_time_ms: Mapped[int | None] = mapped_column(
        Integer, nullable=True
    )
