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
    Column,
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base

class Participant(Base):
    __tablename__ = "participants"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    sessions: Mapped[list["Session"]] = relationship(
        back_populates="participant",
        cascade="all, delete-orphan",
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
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    participant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("participants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    exercise_type: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    duration_seconds: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="in_progress",
        nullable=False,
    )

    participant: Mapped["Participant"] = relationship(
        back_populates="sessions",
    )

class AttentionTrial(Base):
    __tablename__ = "attention_trials"

    __table_args__ = (
        UniqueConstraint(
            "session_id",
            "trial_number",
            name="uq_attention_session_trial",
        ),
        CheckConstraint(
            "trial_number >= 1",
            name="check_attention_trial_number",
        ),
        CheckConstraint(
            "central_rt IS NULL OR central_rt >= 0",
            name="check_central_rt",
        ),
        CheckConstraint(
            "position_rt IS NULL OR position_rt >= 0",
            name="check_position_rt",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    trial_number: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    stimulus_data: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
    )

    response_data: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
    )

    central_correct: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
    )

    peripheral_correct: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
    )

    central_rt: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    position_rt: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

class MemoryRound(Base):
    __tablename__ = "memory_rounds"

    __table_args__ = (
        UniqueConstraint(
            "session_id",
            "round_number",
            name="uq_memory_session_round",
        ),
        CheckConstraint(
            "round_number BETWEEN 1 AND 8",
            name="check_memory_round_number",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    round_number: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    target_cells: Mapped[list] = mapped_column(
        JSONB,
        nullable=False,
    )

    selected_cells: Mapped[list] = mapped_column(
        JSONB,
        nullable=False,
    )

    target_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    selected_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    correct_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    incorrect_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    missed_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    accuracy: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

class VisitorResult(Base):
    __tablename__ = "visitor_results"

    __table_args__ = (
        UniqueConstraint(
            "session_id",
            "visitor_number",
            name="uq_visitor_session_number",
        ),
        CheckConstraint(
            "visitor_number BETWEEN 1 AND 3",
            name="check_visitor_number",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    visitor_number: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    name_correct: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
    )

    order_correct: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
    )

    selected_name: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    selected_order: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    name_response_time_ms: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    order_response_time_ms: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

class FamiliarFace(Base):
    __tablename__ = "familiar_faces"
    id = Column(Integer, primary_key=True, index=True)
    image_path = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)

class FamiliarName(Base): 
    __tablename__ = "familiar_names"
    id = Column(Integer, primary_key=True, index=True)
    person_name = Column(String(100), nullable=False)
    is_active = Column(Boolean, default=True)

class FamiliarOrder(Base):
    __tablename__ = "familiar_orders"
    id = Column(Integer, primary_key=True, index=True)
    order_description = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)