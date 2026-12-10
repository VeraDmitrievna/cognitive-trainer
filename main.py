
from fastapi import FastAPI, Depends, HTTPException, status
from sqlalchemy.orm import Session as DBSession
from sqlalchemy.exc import SQLAlchemyError

from datetime import datetime, timezone
from database import get_db
from models import Participant, Session, MemoryRound, AttentionTrial, VisitorResult
from schemas import (
    ParticipantCreate,
    ParticipantResponse,
    SessionCreate,
    SessionResponse,
    MemoryRoundCreate,
    MemoryRoundResponse,
    MemoryStatsResponse,
    AttentionTrialCreate,
    AttentionTrialResponse,
    AttentionStatsResponse, 
    VisitorResultCreate,
    VisitorResultResponse,
    VisitorStatsResponse, 
)
from uuid import UUID


app = FastAPI(
    title="Cognitive Trainer API",
    description="Backend для когнитивного тренажёра",
    version="0.2.0",
)


@app.get("/")
def home():
    return {
        "message": "Когнитивный тренажёр работает!",
        "status": "OK",
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


# Создание анонимного участника
@app.post(
    "/participants",
    response_model=ParticipantResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_participant(
    db: DBSession = Depends(get_db),
):
    participant = Participant()

    db.add(participant)
    db.commit()
    db.refresh(participant)

    return participant


# Создание сессии упражнения
@app.post(
    "/sessions",
    response_model=SessionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_session(
    session_data: SessionCreate,
    db: DBSession = Depends(get_db),
):
    participant = db.get(Participant, session_data.participant_id)

    if participant is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Участник не найден",
        )

    new_session = Session(
        participant_id=session_data.participant_id,
        exercise_type=session_data.exercise_type,
    )

    db.add(new_session)
    db.commit()
    db.refresh(new_session)

    return new_session


# Завершение сессии упражнения

@app.patch("/sessions/{session_id}/complete", response_model=SessionResponse)
def complete_session(
    session_id: UUID,
    db: DBSession = Depends(get_db),
):
    session = db.get(Session, session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Сессия не найдена",
        )

    if session.status != "in_progress":
        raise HTTPException(
            status_code=409,
            detail="Сессия уже завершена или недоступна",
        )

    # Проверяем полноту выполнения упражнения
    if session.exercise_type == "memory":
        result_count = db.query(MemoryRound).filter_by(
            session_id=session_id
        ).count()

        if result_count != 10:
            raise HTTPException(
                status_code=400,
                detail=f"Для завершения упражнения необходимо сохранить 10 раундов. Сейчас сохранено: {result_count}",
            )

    elif session.exercise_type == "faces":
        result_count = db.query(VisitorResult).filter_by(
            session_id=session_id
        ).count()

        if result_count != 3:
            raise HTTPException(
                status_code=400,
                detail=f"Для завершения упражнения необходимо сохранить результаты 3 посетителей. Сейчас сохранено: {result_count}",
            )

    # Завершаем сессию
    session.completed_at = datetime.now(timezone.utc)
    session.duration_seconds = int(
        (session.completed_at - session.started_at).total_seconds()
    )
    session.status = "completed"

    db.commit()
    db.refresh(session)

    return session

# Сохранение результата одного раунда упражнения «Запомни расположение»
@app.post(
    "/sessions/{session_id}/memory-rounds",
    response_model=MemoryRoundResponse,
    status_code=status.HTTP_201_CREATED,
)
def save_memory_round(
    session_id: UUID,
    round_data: MemoryRoundCreate,
    db: DBSession = Depends(get_db),
):
    # Проверяем существование сессии
    session = db.get(Session, session_id)

    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Сессия не найдена",
        )

    # Проверяем тип и статус сессии
    if session.exercise_type != "memory":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Эта сессия относится к другому упражнению",
        )

    if session.status != "in_progress":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Нельзя сохранять результаты в завершённую сессию",
        )

    # Проверяем номера ячеек
    target = round_data.target_cells
    selected = round_data.selected_cells

    if any(cell < 0 or cell > 24 for cell in target + selected):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Номера ячеек должны быть от 0 до 24",
        )

    # Проверяем отсутствие повторяющихся ячеек
    if len(set(target)) != len(target) or len(set(selected)) != len(selected):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Нельзя указывать одну ячейку несколько раз",
        )

    # В упражнении нужно выбрать ровно столько ячеек,
    # сколько было показано
    if len(selected) != len(target):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Количество выбранных ячеек должно совпадать с количеством показанных",
        )

    # Проверяем, не сохранён ли этот раунд ранее
    existing_round = db.query(MemoryRound).filter_by(
        session_id=session_id,
        round_number=round_data.round_number,
    ).first()

    if existing_round is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Этот раунд уже сохранён",
        )

    # Самостоятельно рассчитываем результаты
    target_set = set(target)
    selected_set = set(selected)

    correct_count = len(target_set & selected_set)
    incorrect_count = len(selected_set - target_set)
    missed_count = len(target_set - selected_set)

    accuracy = correct_count / len(target_set)

    # Создаём запись в базе данных
    memory_round = MemoryRound(
        session_id=session_id,
        round_number=round_data.round_number,
        target_cells=target,
        selected_cells=selected,
        target_count=len(target),
        selected_count=len(selected),
        correct_count=correct_count,
        incorrect_count=incorrect_count,
        missed_count=missed_count,
        accuracy=accuracy,
    )

    db.add(memory_round)
    db.commit()
    db.refresh(memory_round)

    return memory_round

# Получение всех результатов упражнения «Запомни расположение»
@app.get(
    "/sessions/{session_id}/memory-rounds",
    response_model=list[MemoryRoundResponse],
)
def get_memory_rounds(
    session_id: UUID,
    db: DBSession = Depends(get_db),
):
    session = db.get(Session, session_id)

    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Сессия не найдена",
        )

    if session.exercise_type != "memory":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Эта сессия относится к другому упражнению",
        )

    rounds = (
        db.query(MemoryRound)
        .filter(MemoryRound.session_id == session_id)
        .order_by(MemoryRound.round_number)
        .all()
    )

    return rounds

# Получение общей статистики упражнения
@app.get(
    "/sessions/{session_id}/memory-stats",
    response_model=MemoryStatsResponse,
)
def get_memory_stats(
    session_id: UUID,
    db: DBSession = Depends(get_db),
):
    session = db.get(Session, session_id)

    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Сессия не найдена",
        )

    if session.exercise_type != "memory":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Эта сессия относится к другому упражнению",
        )

    rounds = (
        db.query(MemoryRound)
        .filter(MemoryRound.session_id == session_id)
        .all()
    )

    total_rounds = len(rounds)

    if total_rounds == 0:
        return {
            "total_rounds": 0,
            "total_correct": 0,
            "total_incorrect": 0,
            "total_missed": 0,
            "average_accuracy": 0.0,
        }

    return {
        "total_rounds": total_rounds,
        "total_correct": sum(r.correct_count for r in rounds),
        "total_incorrect": sum(r.incorrect_count for r in rounds),
        "total_missed": sum(r.missed_count for r in rounds),
        "average_accuracy": sum(r.accuracy for r in rounds) / total_rounds,
    }
@app.post(
    "/sessions/{session_id}/attention-trials",
    response_model=AttentionTrialResponse,
    status_code=status.HTTP_201_CREATED
)
def create_attention_trial(
    session_id: UUID,
    trial_data: AttentionTrialCreate,
    db: DBSession = Depends(get_db)
):
    # Проверяем, существует ли сессия
    session = db.get(Session, session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Сессия не найдена"
        )

    # Проверяем тип упражнения
    if session.exercise_type != "attention":
        raise HTTPException(
            status_code=400,
            detail="Эта сессия не относится к упражнению «Внимание на дороге»"
        )

    # Проверяем статус сессии
    if session.status != "in_progress":
        raise HTTPException(
            status_code=400,
            detail="Нельзя сохранять результаты в завершённую сессию"
        )

    # Проверяем, не сохранена ли уже такая попытка
    existing_trial = db.query(AttentionTrial).filter_by(
        session_id=session_id,
        trial_number=trial_data.trial_number
    ).first()

    if existing_trial:
        raise HTTPException(
            status_code=409,
            detail="Эта попытка уже сохранена"
        )

    # Создаём запись
    new_trial = AttentionTrial(
        session_id=session_id,
        trial_number=trial_data.trial_number,
        stimulus_data=trial_data.stimulus_data,
        response_data=trial_data.response_data,
        central_correct=trial_data.central_correct,
        peripheral_correct=trial_data.peripheral_correct,
        response_time_ms=trial_data.response_time_ms
    )

    db.add(new_trial)
    db.commit()
    db.refresh(new_trial)

    return new_trial
@app.get(
    "/sessions/{session_id}/attention-trials",
    response_model=list[AttentionTrialResponse]
)
def get_attention_trials(
    session_id: UUID,
    db: DBSession = Depends(get_db)
):
    # Проверяем, существует ли сессия
    session = db.get(Session, session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Сессия не найдена"
        )

    # Проверяем тип упражнения
    if session.exercise_type != "attention":
        raise HTTPException(
            status_code=400,
            detail="Это не сессия упражнения «Внимание на дороге»"
        )

    # Получаем все попытки в порядке их выполнения
    trials = (
        db.query(AttentionTrial)
        .filter(AttentionTrial.session_id == session_id)
        .order_by(AttentionTrial.trial_number)
        .all()
    )

    return trials
@app.get(
    "/sessions/{session_id}/attention-stats",
    response_model=AttentionStatsResponse
)
def get_attention_stats(
    session_id: UUID,
    db: DBSession = Depends(get_db)
):
    session = db.get(Session, session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Сессия не найдена"
        )

    if session.exercise_type != "attention":
        raise HTTPException(
            status_code=400,
            detail="Это не сессия упражнения «Внимание на дороге»"
        )

    trials = db.query(AttentionTrial).filter(
        AttentionTrial.session_id == session_id
    ).all()

    total = len(trials)

    if total == 0:
        return AttentionStatsResponse(
            total_trials=0,
            central_correct=0,
            central_accuracy=0,
            peripheral_correct=0,
            peripheral_accuracy=0,
            average_response_time_ms=None
        )

    central_correct = sum(t.central_correct for t in trials)
    peripheral_correct = sum(t.peripheral_correct for t in trials)

    times = [
        t.response_time_ms
        for t in trials
        if t.response_time_ms is not None
    ]

    average_time = sum(times) / len(times) if times else None

    return AttentionStatsResponse(
        total_trials=total,
        central_correct=central_correct,
        central_accuracy=central_correct / total,
        peripheral_correct=peripheral_correct,
        peripheral_accuracy=peripheral_correct / total,
        average_response_time_ms=average_time
    )
@app.post(
    "/sessions/{session_id}/visitor-results",
    response_model=VisitorResultResponse,
    status_code=status.HTTP_201_CREATED
)
def create_visitor_result(
    session_id: UUID,
    result_data: VisitorResultCreate,
    db: DBSession = Depends(get_db)
):
    # Проверяем существование сессии
    session = db.get(Session, session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Сессия не найдена"
        )

    # Проверяем тип упражнения
    if session.exercise_type != "faces":
        raise HTTPException(
            status_code=400,
            detail="Это не сессия упражнения «Знакомые лица»"
        )

    # Проверяем статус сессии
    if session.status != "in_progress":
        raise HTTPException(
            status_code=400,
            detail="Нельзя сохранять результаты в завершённую сессию"
        )

    # Проверяем, не сохранён ли уже этот посетитель
    existing_result = db.query(VisitorResult).filter_by(
        session_id=session_id,
        visitor_number=result_data.visitor_number
    ).first()

    if existing_result:
        raise HTTPException(
            status_code=409,
            detail="Результат этого посетителя уже сохранён"
        )

    # Создаём запись
    new_result = VisitorResult(
        session_id=session_id,
        visitor_number=result_data.visitor_number,
        name_correct=result_data.name_correct,
        order_correct=result_data.order_correct,
        selected_name=result_data.selected_name,
        selected_order=result_data.selected_order,
        name_response_time_ms=result_data.name_response_time_ms,
        order_response_time_ms=result_data.order_response_time_ms
    )
    try:
        db.add(new_result)
        db.commit()
        db.refresh(new_result)
        return new_result
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Ошибка базы данных при сохранении результата"
    )
@app.get(
    "/sessions/{session_id}/visitor-results",
    response_model=list[VisitorResultResponse]
)
def get_visitor_results(
    session_id: UUID,
    db: DBSession = Depends(get_db)
):
    session = db.get(Session, session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Сессия не найдена"
        )

    if session.exercise_type != "faces":
        raise HTTPException(
            status_code=400,
            detail="Это не сессия упражнения «Знакомые лица»"
        )

    results = (
        db.query(VisitorResult)
        .filter(VisitorResult.session_id == session_id)
        .order_by(VisitorResult.visitor_number)
        .all()
    )

    return results
@app.get(
    "/sessions/{session_id}/visitor-stats",
    response_model=VisitorStatsResponse
)
def get_visitor_stats(
    session_id: UUID,
    db: DBSession = Depends(get_db)
):
    session = db.get(Session, session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Сессия не найдена"
        )

    if session.exercise_type != "faces":
        raise HTTPException(
            status_code=400,
            detail="Это не сессия упражнения «Знакомые лица»"
        )

    results = db.query(VisitorResult).filter(
        VisitorResult.session_id == session_id
    ).all()

    total = len(results)

    if total == 0:
        return VisitorStatsResponse(
            total_visitors=0,
            name_correct_count=0,
            name_accuracy=0,
            order_correct_count=0,
            order_accuracy=0,
            average_name_response_time_ms=None,
            average_order_response_time_ms=None
        )

    name_correct = sum(r.name_correct for r in results)
    order_correct = sum(r.order_correct for r in results)

    name_times = [
        r.name_response_time_ms
        for r in results
        if r.name_response_time_ms is not None
    ]

    order_times = [
        r.order_response_time_ms
        for r in results
        if r.order_response_time_ms is not None
    ]

    return VisitorStatsResponse(
        total_visitors=total,
        name_correct_count=name_correct,
        name_accuracy=name_correct / total,
        order_correct_count=order_correct,
        order_accuracy=order_correct / total,
        average_name_response_time_ms=(
            sum(name_times) / len(name_times) if name_times else None
        ),
        average_order_response_time_ms=(
            sum(order_times) / len(order_times) if order_times else None
        )
    )