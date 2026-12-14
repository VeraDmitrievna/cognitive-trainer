const API_URL = "http://127.0.0.1:8000";
type ParticipantResponse = {
    id: string;
    created_at: string;
};
type SessionResponse ={
    id: string;
    participant_id: string;
    exercise_type: "attention" | "memory" | "faces";
    started_at: string;
    completed_at: string | null;
    duration_seconds: number | null;
    status: string;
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