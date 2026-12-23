const API_URL = (
    import.meta.env.VITE_API_URL || "https://cognitive-trainer-keep3761-gvy8.onreza.app"
).replace(/\/+$/, "");
type ParticipantResponse = {
    id: string;
    created_at: string;
};
export type SessionResponse ={
    id: string;
    participant_id: string;
    exercise_type: "attention" | "memory" | "faces";
    started_at: string;
    completed_at: string | null;
    duration_seconds: number | null;
    status: string;
};
export type DashboardStatsResponse = {
    total_completed_sessions: number;
    attention_sessions: number;
    memory_sessions: number;
    faces_sessions: number;
    last_session_at: string | null;
};
// Подробная статистика одного прохождения Memory Matrix
export type MemoryStatsResponse = {
    total_rounds: number;
    total_correct: number;
    total_incorrect: number;
    total_missed: number;
    average_accuracy: number;
};
// Подробная статистика одного прохождения Double Decision
export type AttentionStatsResponse = {
    total_trials: number;
    central_correct: number;
    central_accuracy: number;
    peripheral_correct: number;
    peripheral_accuracy: number;
    average_central_rt: number | null;
    average_position_rt: number | null;
};
export type VisitorStatsResponse = {
    total_visitors: number;
    name_correct_count: number;
    name_accuracy: number;
    order_correct_count: number;
    order_accuracy: number;
    average_name_response_time_ms: number | null;
    average_order_response_time_ms: number | null;
};
//Создание анонимного участника
export async function createParticipant(): Promise<ParticipantResponse> {
    const response = await fetch(`${API_URL}/participants`, {
        method: "POST"
    });
    if (!response.ok) {
        throw new Error(`Ошибка создания участника: ${response.status}`);
    }
    return response.json();
}
//Получение единого анонимного участника
export async function getOrCreateParticipant(): Promise<ParticipantResponse> {
    const storageKey = "cognitive_trainer_participant_id_v1";
    const savedParticipantId = localStorage.getItem(storageKey);
    //Если участник уже создан, используем его 
    if (savedParticipantId) {
        return {
            id: savedParticipantId,
            created_at: "",
        };
    }    
    //Если идентификатора еще нет, создаем участника
    const participant = await createParticipant();
    localStorage.setItem(storageKey, participant.id);
    return participant;
}
// Получение общей статистики участника
export async function getParticipantDashboard(
    participantId: string
): Promise<DashboardStatsResponse> {
    const response = await fetch(
        `${API_URL}/participants/${participantId}/dashboard`
    );
    if (!response.ok) {
        throw new Error(
            `Ошибка получения статистики: ${response.status}`
        );
    }
    return response.json();
}
// Получение истории завершённых занятий участника
export async function getParticipantSessions(
    participantId: string
): Promise<SessionResponse[]> {
    const response = await fetch(
        `${API_URL}/participants/${participantId}/sessions`
    );
    if (!response.ok) {
        throw new Error(
            `Ошибка получения истории занятий: ${response.status}`
        );
    }
    return response.json();
}
// Получение подробной статистики Memory Matrix
export async function getMemorySessionStats(
    sessionId: string
): Promise<MemoryStatsResponse> {
    const response = await fetch(
        `${API_URL}/sessions/${sessionId}/memory-stats`
    );

    if (!response.ok) {
        throw new Error(
            `Ошибка получения результатов Memory Matrix: ${response.status}`
        );
    }
    return response.json();
}
// Получение подробной статистики Double Decision
export async function getAttentionSessionStats(
    sessionId: string
): Promise<AttentionStatsResponse> {
    const response = await fetch(
        `${API_URL}/sessions/${sessionId}/attention-stats`
    );
    if (!response.ok) {
        throw new Error(
            `Ошибка получения результатов Double Decision: ${response.status}`
        );
    }
    return response.json();
}
export async function getVisitorSessionStats(
    sessionId: string
): Promise<VisitorStatsResponse> {
    const response = await fetch(
        `${API_URL}/sessions/${sessionId}/visitor-stats`
    );
    if (!response.ok) {
        throw new Error("Не удалось загрузить результаты Familiar Faces");
    }
    return response.json();
}
//Создание сессии упражнения 
export async function createSession(
    participantId: string,
    exerciseType: "attention" | "memory" | "faces"
): Promise<SessionResponse> {
    const response = await fetch(`${API_URL}/sessions`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            participant_id: participantId,
            exercise_type: exerciseType,
        }),
    });
    if (!response.ok) {
        throw new Error(`Ошибка создания сессии: ${response.status}`);
    }
    return response.json();
}
// Завершение игровой сессии
export async function completeSession(
    sessionId: string
): Promise<SessionResponse> {
    const response = await fetch(
        `${API_URL}/sessions/${sessionId}/complete`,
        {
            method: "PATCH",
        }
    );
    if (!response.ok) {
        throw new Error(
            `Ошибка завершения сессии: ${response.status}`
        );
    }
    return response.json();
}
// Прерывание игровой сессии
export async function abandonSession(
    sessionId: string
): Promise<SessionResponse> {
    const response = await fetch(
        `${API_URL}/sessions/${sessionId}/abandon`,
        {
            method: "PATCH",
        }
    );
    if (!response.ok) {
        throw new Error(
            `Ошибка прерывания сессии: ${response.status}`
        );
    }
    return response.json();
}
// Сохранение результата одного раунда Memory Matrix
export async function saveMemoryRound(
    sessionId: string,
    roundNumber: number,
    targetCells: number[],
    selectedCells: number[]
) {
    const response = await fetch(
        `${API_URL}/sessions/${sessionId}/memory-rounds`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                round_number: roundNumber,
                target_cells: targetCells,
                selected_cells: selectedCells,
            }),
        }
    );
    if (!response.ok) {
        throw new Error(
            `Ошибка сохранения раунда ${roundNumber}: ${response.status}`
        );
    }
    return response.json();
}
// Сохранение результата одного раунда Double Decision
export async function saveAttentionTrial(
    sessionId: string,
    trialNumber: number,
    stimulus: {
        central: "car" | "truck";
        position: "left" | "right";
    },
    response: {
        central: "car" | "truck" | null;
        position: "left" | "right" | null;
    },
    centralCorrect: boolean,
    positionCorrect: boolean,
    centralRT: number | null,
    positionRT: number | null
) {
    const responseData = await fetch(
        `${API_URL}/sessions/${sessionId}/attention-trials`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                trial_number: trialNumber,
                stimulus_data: stimulus,
                response_data: response,
                central_correct: centralCorrect,
                peripheral_correct: positionCorrect,
                central_rt: centralRT !== null
                    ? Math.round(centralRT)
                    : null,
                position_rt: positionRT !== null
                    ? Math.round(positionRT)
                    : null,
            }),
        }
    );
    if (!responseData.ok) {
        throw new Error(
            `Ошибка сохранения раунда ${trialNumber}: ${responseData.status}`
        );
    }
    return responseData.json();
}