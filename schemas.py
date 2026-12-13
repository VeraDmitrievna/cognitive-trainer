
from uuid import UUID
from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field, ConfigDict


# Создание нового участника
class ParticipantCreate(BaseModel):
    pass


# Ответ сервера после создания участника
class ParticipantResponse(BaseModel):
    id: UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Создание новой сессии упражнения
class SessionCreate(BaseModel):
    participant_id: UUID
    exercise_type: str = Field(
        pattern="^(attention|memory|faces)$"
    )


# Ответ сервера с информацией о сессии
class SessionResponse(BaseModel):
    id: UUID
    participant_id: UUID
    exercise_type: str
    started_at: datetime
    completed_at: datetime | None
    duration_seconds: int | None
    status: str

    model_config = ConfigDict(from_attributes=True)


# Завершение сессии
class SessionComplete(BaseModel):
    duration_seconds: int = Field(ge=0)


# Данные одного раунда упражнения «Запомни расположение»
class MemoryRoundCreate(BaseModel):
    round_number: int = Field(ge=1, le=10)
    target_cells: list[int] = Field(min_length=1, max_length=25)
    selected_cells: list[int] = Field(min_length=0, max_length=25)


# Результат сохранённого раунда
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


# Общая статистика упражнения «Запомни расположение»
class MemoryStatsResponse(BaseModel):
    total_rounds: int
    total_correct: int
    total_incorrect: int
    total_missed: int
    average_accuracy: float


# Данные одной попытки упражнения «Внимание на дороге»
class AttentionTrialCreate(BaseModel):
    trial_number: int = Field(ge=1)
    stimulus_data: dict[str, Any]
    response_data: dict[str, Any]
    central_correct: bool
    peripheral_correct: bool
    response_time_ms: int | None = Field(default=None, ge=0)


# Результат сохранённой попытки
class AttentionTrialResponse(BaseModel):
    id: UUID
    session_id: UUID
    trial_number: int
    stimulus_data: dict[str, Any]
    response_data: dict[str, Any]
    central_correct: bool
    peripheral_correct: bool
    response_time_ms: int | None

    model_config = ConfigDict(from_attributes=True)
# Общая статистика упражнения «Внимание на дороге»
class AttentionStatsResponse(BaseModel):
    total_trials: int

    central_correct: int
    central_accuracy: float

    peripheral_correct: int
    peripheral_accuracy: float

    average_response_time_ms: float | None
 # Данные одного посетителя упражнения «Знакомые лица»
class VisitorResultCreate(BaseModel):
    visitor_number: int = Field(ge=1)

    name_correct: bool
    order_correct: bool

    selected_name: str
    selected_order: int = Field(ge=1)

    name_response_time_ms: int | None = Field(
        default=None,
        ge=0
    )

    order_response_time_ms: int | None = Field(
        default=None,
        ge=0
    )


# Результат сохранённого посетителя
class VisitorResultResponse(BaseModel):
    id: UUID
    session_id: UUID
    visitor_number: int

    name_correct: bool
    order_correct: bool

    selected_name: str
    selected_order: int

    name_response_time_ms: int | None
    order_response_time_ms: int | None

    model_config = ConfigDict(from_attributes=True)
# Общая статистика упражнения «Знакомые лица»
class VisitorStatsResponse(BaseModel):
    total_visitors: int

    name_correct_count: int
    name_accuracy: float

    order_correct_count: int
    order_accuracy: float

    average_name_response_time_ms: float | None
    average_order_response_time_ms: float | None   