import logging
import os
import secrets

from fastapi import Header
from database import Base, engine
from datetime import datetime, timezone
from uuid import UUID
from sqlalchemy import func, text
from fastapi import FastAPI, Depends, HTTPException, status
from sqlalchemy.orm import Session as DBSession
from sqlalchemy.exc import SQLAlchemyError
from fastapi.middleware.cors import CORSMiddleware

from database import get_db, engine
from models import (
    Participant,
    Session as GameSession,
    MemoryRound,
    AttentionTrial,
    VisitorResult,
    FamiliarFace,
    FamiliarName,
    FamiliarOrder,
)
from schemas import (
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
    DashboardStatsResponse,
)

app = FastAPI(title="Cognitive Trainer API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
def get_session_or_404(session_id: UUID, db: DBSession):
    session = db.query(GameSession).filter(
        GameSession.id == session_id
    ).first()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Сессия не найдена",
        )

    return session

def check_exercise_session(session, exercise_type: str):
    if session.exercise_type != exercise_type:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Сессия относится к другому упражнению",
        )

    if session.status != "in_progress":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Сессия уже завершена или не активна",
        )

@app.get("/")
def root():
    return {"message": "Cognitive Trainer API is running"}

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/admin/setup-database")
def setup_database(
    x_db_setup_token: str = Header(default=None, alias="X-DB-Setup-Token")
):
    expected_token = os.getenv("DB_SETUP_TOKEN")
    if not expected_token:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="DB_SETUP_TOKEN не настроен"
        )
    if not x_db_setup_token or not secrets.compare_digest(
        x_db_setup_token, expected_token
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Недействительный токен"
        )
    try:
        Base.metadata.create_all(bind=engine)
        return {
            "status": "ok",
            "message": "Таблицы базы данных успешно созданы",
            "tables": list(Base.metadata.tables.keys())
        }
    except SQLAlchemyError:
        logging.exception("Ошибка создания таблиц")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Не удалось создать таблицы базы данных"
        )

@app.get("/diagnostics/db")
def check_database_connection():
    try:
        with engine.connect() as connection:
            result = connection.execute(text("SELECT 1"))
            value = result.scalar()
            return {
                "status": "ok",
                "database": "connected",
                "test_query": value,
            }
    except SQLAlchemyError:
        logging.exception("Ошибка подключения к PostgreSQL")

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Не удалось подключиться к базе данных",
        )

@app.get("/api/familiar-faces/task")
def get_familiar_faces_task(
    db: DBSession = Depends(get_db),
):
    # Получаем 3 случайных активных лица
    faces = (
        db.query(FamiliarFace)
        .filter(FamiliarFace.is_active == True)
        .order_by(func.random())
        .limit(3)
        .all()
    )

    # Получаем 3 случайных активных имени
    names = (
        db.query(FamiliarName)
        .filter(FamiliarName.is_active == True)
        .order_by(func.random())
        .limit(3)
        .all()
    )

    # Получаем 3 случайных активных заказа
    orders = (
        db.query(FamiliarOrder)
        .filter(FamiliarOrder.is_active == True)
        .order_by(func.random())
        .limit(3)
        .all()
    )

    # Проверяем, достаточно ли данных
    if len(faces) < 3 or len(names) < 3 or len(orders) < 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Недостаточно активных лиц, имён или заказов. Необходимо минимум по 3 записи."
        )

    # Объединяем данные в три задания
    task = []

    for face, name, order in zip(faces, names, orders):
        task.append({
            "faceId": face.id,
            "imagePath": face.image_path,
            "nameId": name.id,
            "name": name.person_name,
            "orderId": order.id,
            "order": order.order_description,
        })

    return task

@app.post(
    "/participants",
    response_model=ParticipantResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_participant(db: DBSession = Depends(get_db)):
    participant = Participant()
    db.add(participant)
    db.commit()
    db.refresh(participant)

    return participant

@app.post(
    "/sessions",
    response_model=SessionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_session(
    session_data: SessionCreate,
    db: DBSession = Depends(get_db),
):
    participant = db.query(Participant).filter(
        Participant.id == session_data.participant_id
    ).first()

    if not participant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Участник не найден",
        )

    if session_data.exercise_type not in ("attention", "memory", "faces"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Неизвестный тип упражнения",
        )

    new_session = GameSession(
        participant_id=session_data.participant_id,
        exercise_type=session_data.exercise_type,
        started_at=datetime.now(timezone.utc),
        status="in_progress",
    )

    db.add(new_session)
    db.commit()
    db.refresh(new_session)

    return new_session

@app.get(
    "/participants/{participant_id}/sessions",
    response_model=list[SessionResponse],
)
def get_participant_sessions(
    participant_id: UUID,
    db: DBSession = Depends(get_db),
) : 
    participant = db.query(Participant).filter(
        Participant.id == participant_id
    ).first()
    if not participant: 
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Участник не найден",
        )
    sessions = (
        db.query(GameSession)
        .filter(
            GameSession.participant_id == participant_id,
            GameSession.status == "completed",
        )
        .order_by(GameSession.completed_at.desc())
        .all()
    )
    return sessions
@app.get(
    "/participants/{participant_id}/dashboard",
    response_model=DashboardStatsResponse,
)
def get_participant_dashboard(
    participant_id: UUID,
    db: DBSession = Depends(get_db),
):
    participant = db.query(Participant).filter(
        Participant.id == participant_id
    ).first()

    if not participant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Участник не найден",
        )

    completed_sessions = db.query(GameSession).filter(
        GameSession.participant_id == participant_id,
        GameSession.status == "completed",
    )

    total_completed = completed_sessions.count()

    attention_count = completed_sessions.filter(
        GameSession.exercise_type == "attention"
    ).count()

    memory_count = completed_sessions.filter(
        GameSession.exercise_type == "memory"
    ).count()

    faces_count = completed_sessions.filter(
        GameSession.exercise_type == "faces"
    ).count()

    last_session_at = db.query(
        func.max(GameSession.completed_at)
    ).filter(
        GameSession.participant_id == participant_id,
        GameSession.status == "completed",
    ).scalar()

    return DashboardStatsResponse(
        total_completed_sessions=total_completed,
        attention_sessions=attention_count,
        memory_sessions=memory_count,
        faces_sessions=faces_count,
        last_session_at=last_session_at,
    )
@app.patch(
    "/sessions/{session_id}/complete",
    response_model=SessionResponse,
)
def complete_session(
    session_id: UUID,
    db: DBSession = Depends(get_db),
):
    session = get_session_or_404(session_id, db)
    if session.status != "in_progress":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Сессия уже завершена",
        )
    if session.exercise_type == "memory":
        rounds_count = db.query(MemoryRound).filter(
            MemoryRound.session_id == session_id
        ).count()

        if rounds_count != 8:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Для завершения упражнения необходимо сохранить 8 раундов",
            )

    elif session.exercise_type == "faces":
        visitors_count = db.query(VisitorResult).filter(
            VisitorResult.session_id == session_id
        ).count()

        if visitors_count != 3:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Для завершения упражнения необходимо сохранить 3 результата",
            )

    completed_at = datetime.now(timezone.utc)

    session.completed_at = completed_at
    session.duration_seconds = int(
        (completed_at - session.started_at).total_seconds()
    )
    session.status = "completed"
    db.commit()
    db.refresh(session)
    return session
@app.patch(
    "/sessions/{session_id}/abandon",
    response_model=SessionResponse,
)
def abandon_session(
    session_id: UUID,
    db: DBSession = Depends(get_db),
):
    session = get_session_or_404(session_id, db)
    if session.status != "in_progress":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Сессию нельзя прервать: она уже не активна",
        )
    abandoned_at = datetime.now(timezone.utc)
    session.status = "abandoned"
    session.duration_seconds = int(
        (abandoned_at - session.started_at).total_seconds()
    )
    db.commit()
    db.refresh(session)
    return session
@app.post(
    "/sessions/{session_id}/memory-rounds",
    response_model=MemoryRoundResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_memory_round(
    session_id: UUID,
    round_data: MemoryRoundCreate,
    db: DBSession = Depends(get_db),
):
    session = get_session_or_404(session_id, db)
    check_exercise_session(session, "memory")

    target_cells = round_data.target_cells
    selected_cells = round_data.selected_cells

    if not target_cells:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Список целевых ячеек не может быть пустым",
        )

    if len(set(target_cells)) != len(target_cells):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="В целевых ячейках есть повторы",
        )

    if len(set(selected_cells)) != len(selected_cells):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="В выбранных ячейках есть повторы",
        )

    if any(cell < 0 or cell > 24 for cell in target_cells + selected_cells):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Индекс ячейки должен быть от 0 до 24",
        )

    existing_round = db.query(MemoryRound).filter(
        MemoryRound.session_id == session_id,
        MemoryRound.round_number == round_data.round_number,
    ).first()

    if existing_round:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Этот раунд уже сохранён",
        )

    target_set = set(target_cells)
    selected_set = set(selected_cells)

    correct_count = len(target_set & selected_set)
    incorrect_count = len(selected_set - target_set)
    missed_count = len(target_set - selected_set)

    accuracy = correct_count / len(target_set)

    memory_round = MemoryRound(
        session_id=session_id,
        round_number=round_data.round_number,
        target_cells=target_cells,
        selected_cells=selected_cells,
        target_count=len(target_cells),
        selected_count=len(selected_cells),
        correct_count=correct_count,
        incorrect_count=incorrect_count,
        missed_count=missed_count,
        accuracy=accuracy,
    )

    db.add(memory_round)
    db.commit()
    db.refresh(memory_round)

    return memory_round


@app.get(
    "/sessions/{session_id}/memory-rounds",
    response_model=list[MemoryRoundResponse],
)
def get_memory_rounds(
    session_id: UUID,
    db: DBSession = Depends(get_db),
):
    session = get_session_or_404(session_id, db)

    if session.exercise_type != "memory":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Сессия относится к другому упражнению",
        )

    return (
        db.query(MemoryRound)
        .filter(MemoryRound.session_id == session_id)
        .order_by(MemoryRound.round_number)
        .all()
    )

@app.get(
    "/sessions/{session_id}/memory-stats",
    response_model=MemoryStatsResponse,
)
def get_memory_stats(
    session_id: UUID,
    db: DBSession = Depends(get_db),
):
    session = get_session_or_404(session_id, db)

    if session.exercise_type != "memory":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Сессия относится к другому упражнению",
        )

    rounds = db.query(MemoryRound).filter(
        MemoryRound.session_id == session_id
    ).all()

    total_rounds = len(rounds)
    total_correct = sum(item.correct_count for item in rounds)
    total_incorrect = sum(item.incorrect_count for item in rounds)
    total_missed = sum(item.missed_count for item in rounds)

    average_accuracy = (
        sum(item.accuracy for item in rounds) / total_rounds
        if total_rounds > 0
        else 0.0
    )

    return MemoryStatsResponse(
        total_rounds=total_rounds,
        total_correct=total_correct,
        total_incorrect=total_incorrect,
        total_missed=total_missed,
        average_accuracy=average_accuracy,
    )

@app.post(
    "/sessions/{session_id}/attention-trials",
    response_model=AttentionTrialResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_attention_trial(
    session_id: UUID,
    trial_data: AttentionTrialCreate,
    db: DBSession = Depends(get_db),
):
    session = get_session_or_404(session_id, db)
    check_exercise_session(session, "attention")

    existing_trial = db.query(AttentionTrial).filter(
        AttentionTrial.session_id == session_id,
        AttentionTrial.trial_number == trial_data.trial_number,
    ).first()

    if existing_trial:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Это испытание уже сохранено",
        )

    trial = AttentionTrial(
        session_id=session_id,
        trial_number=trial_data.trial_number,
        stimulus_data=trial_data.stimulus_data,
        response_data=trial_data.response_data,
        central_correct=trial_data.central_correct,
        peripheral_correct=trial_data.peripheral_correct,
        central_rt=trial_data.central_rt,
        position_rt=trial_data.position_rt,
    )

    db.add(trial)
    db.commit()
    db.refresh(trial)

    return trial

@app.get(
    "/sessions/{session_id}/attention-trials",
    response_model=list[AttentionTrialResponse],
)
def get_attention_trials(
    session_id: UUID,
    db: DBSession = Depends(get_db),
):
    session = get_session_or_404(session_id, db)

    if session.exercise_type != "attention":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Сессия относится к другому упражнению",
        )

    return (
        db.query(AttentionTrial)
        .filter(AttentionTrial.session_id == session_id)
        .order_by(AttentionTrial.trial_number)
        .all()
    )

@app.get(
    "/sessions/{session_id}/attention-stats",
    response_model=AttentionStatsResponse,
)
def get_attention_stats(
    session_id: UUID,
    db: DBSession = Depends(get_db),
):
    session = get_session_or_404(session_id, db)

    if session.exercise_type != "attention":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Сессия относится к другому упражнению",
        )

    trials = db.query(AttentionTrial).filter(
        AttentionTrial.session_id == session_id
    ).all()

    total_trials = len(trials)

    central_correct = sum(
        1 for item in trials if item.central_correct
    )
    peripheral_correct = sum(
        1 for item in trials if item.peripheral_correct
    )

    central_accuracy = (
        central_correct / total_trials
        if total_trials > 0
        else 0.0
    )

    peripheral_accuracy = (
        peripheral_correct / total_trials
        if total_trials > 0
        else 0.0
    )

    central_times = [
        item.central_rt for item in trials
        if item.central_rt is not None
    ]

    position_times = [
        item.position_rt for item in trials
        if item.position_rt is not None
    ]

    average_central_rt = (
        sum(central_times) / len(central_times)
        if central_times
        else None
    )

    average_position_rt = (
        sum(position_times) / len(position_times)
        if position_times
        else None
    )

    return AttentionStatsResponse(
        total_trials=total_trials,
        central_correct=central_correct,
        central_accuracy=central_accuracy,
        peripheral_correct=peripheral_correct,
        peripheral_accuracy=peripheral_accuracy,
        average_central_rt=average_central_rt,
        average_position_rt=average_position_rt,
    )

@app.post(
    "/sessions/{session_id}/visitor-results",
    response_model=VisitorResultResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_visitor_result(
    session_id: UUID,
    result_data: VisitorResultCreate,
    db: DBSession = Depends(get_db),
):
    session = get_session_or_404(session_id, db)
    check_exercise_session(session, "faces")

    existing_result = db.query(VisitorResult).filter(
        VisitorResult.session_id == session_id,
        VisitorResult.visitor_number == result_data.visitor_number,
    ).first()

    if existing_result:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Результат этого посетителя уже сохранён",
        )

    visitor_result = VisitorResult(
        session_id=session_id,
        visitor_number=result_data.visitor_number,
        name_correct=result_data.name_correct,
        order_correct=result_data.order_correct,
        selected_name=result_data.selected_name,
        selected_order=result_data.selected_order,
        name_response_time_ms=result_data.name_response_time_ms,
        order_response_time_ms=result_data.order_response_time_ms,
    )

    try:
        db.add(visitor_result)
        db.commit()
        db.refresh(visitor_result)

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Не удалось сохранить результат",
        )

    return visitor_result

@app.get(
    "/sessions/{session_id}/visitor-results",
    response_model=list[VisitorResultResponse],
)
def get_visitor_results(
    session_id: UUID,
    db: DBSession = Depends(get_db),
):
    session = get_session_or_404(session_id, db)

    if session.exercise_type != "faces":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Сессия относится к другому упражнению",
        )

    return (
        db.query(VisitorResult)
        .filter(VisitorResult.session_id == session_id)
        .order_by(VisitorResult.visitor_number)
        .all()
    )

@app.get(
    "/sessions/{session_id}/visitor-stats",
    response_model=VisitorStatsResponse,
)
def get_visitor_stats(
    session_id: UUID,
    db: DBSession = Depends(get_db),
):
    session = get_session_or_404(session_id, db)

    if session.exercise_type != "faces":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Сессия относится к другому упражнению",
        )

    results = db.query(VisitorResult).filter(
        VisitorResult.session_id == session_id
    ).all()

    total_visitors = len(results)

    name_correct_count = sum(
        1 for item in results if item.name_correct
    )

    order_correct_count = sum(
        1 for item in results if item.order_correct
    )

    name_accuracy = (
        name_correct_count / total_visitors
        if total_visitors > 0
        else 0.0
    )

    order_accuracy = (
        order_correct_count / total_visitors
        if total_visitors > 0
        else 0.0
    )

    name_times = [
        item.name_response_time_ms for item in results
        if item.name_response_time_ms is not None
    ]

    order_times = [
        item.order_response_time_ms for item in results
        if item.order_response_time_ms is not None
    ]

    average_name_response_time_ms = (
        sum(name_times) / len(name_times)
        if name_times
        else None
    )

    average_order_response_time_ms = (
        sum(order_times) / len(order_times)
        if order_times
        else None
    )

    return VisitorStatsResponse(
        total_visitors=total_visitors,
        name_correct_count=name_correct_count,
        name_accuracy=name_accuracy,
        order_correct_count=order_correct_count,
        order_accuracy=order_accuracy,
        average_name_response_time_ms=average_name_response_time_ms,
        average_order_response_time_ms=average_order_response_time_ms,
    )
