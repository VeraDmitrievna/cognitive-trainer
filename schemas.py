from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

class ParticipantCreate(BaseModel):
    pass

class ParticipantResponse(BaseModel):
    id: UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class SessionCreate(BaseModel):
    participant_id: UUID
    exercise_type: str = Field(
        pattern=r"^(attention|memory|faces)$"
    )

class SessionResponse(BaseModel):
    id: UUID
    participant_id: UUID
    exercise_type: str
    started_at: datetime
    completed_at: datetime | None
    duration_seconds: int | None
    status: str
    model_config = ConfigDict(from_attributes=True)

class AttentionTrialCreate(BaseModel):
    trial_number: int = Field(ge=1)
    stimulus_data: dict[str, Any]
    response_data: dict[str, Any]
    central_correct: bool
    peripheral_correct: bool
    central_rt: int | None = Field(default=None, ge=0)
    position_rt: int | None = Field(default=None, ge=0)

class AttentionTrialResponse(BaseModel):
    id: UUID
    session_id: UUID
    trial_number: int
    stimulus_data: dict[str, Any]
    response_data: dict[str, Any]
    central_correct: bool
    peripheral_correct: bool
    central_rt: int | None
    position_rt: int | None
    model_config = ConfigDict(from_attributes=True)

class MemoryRoundCreate(BaseModel):
    round_number: int = Field(ge=1, le=8)
    target_cells: list[int]
    selected_cells: list[int]

class MemoryRoundResponse(BaseModel):
    id: UUID
    session_id: UUID
    round_number: int
    target_cells: list[int]
    selected_cells: list[int]
    target_count: int
    selected_count: int
    correct_count: int
    incorrect_count: int
    missed_count: int
    accuracy: float
    model_config = ConfigDict(from_attributes=True)

class VisitorResultCreate(BaseModel):
    visitor_number: int = Field(ge=1, le=3)
    name_correct: bool
    order_correct: bool
    selected_name: str | None = None
    selected_order: int | None = Field(default=None, ge=1)
    name_response_time_ms: int | None = Field(default=None, ge=0)
    order_response_time_ms: int | None = Field(default=None, ge=0)

class VisitorResultResponse(BaseModel):
    id: UUID
    session_id: UUID
    visitor_number: int
    name_correct: bool
    order_correct: bool
    selected_name: str | None
    selected_order: int | None
    name_response_time_ms: int | None
    order_response_time_ms: int | None
    model_config = ConfigDict(from_attributes=True)

class MemoryStatsResponse(BaseModel):
    total_rounds: int
    total_correct: int
    total_incorrect: int
    total_missed: int
    average_accuracy: float

class AttentionStatsResponse(BaseModel):
    total_trials: int
    central_correct: int
    central_accuracy: float
    peripheral_correct: int
    peripheral_accuracy: float
    average_central_rt: float | None
    average_position_rt: float | None

class VisitorStatsResponse(BaseModel):
    total_visitors: int
    name_correct_count: int
    name_accuracy: float
    order_correct_count: int
    order_accuracy: float
    average_name_response_time_ms: float | None
    average_order_response_time_ms: float | None
class DashboardStatsResponse(BaseModel):
    total_completed_sessions: int
    attention_sessions: int
    memory_sessions: int
    faces_sessions: int
    last_session_at: datetime | None