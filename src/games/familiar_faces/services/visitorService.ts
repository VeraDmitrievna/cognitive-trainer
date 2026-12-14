import type { Visitor } from "../data/visitorTypes";
//Структура ответа от Node.js API
type FamiliarFacesTaskItem = {
    faceId: number;
    imagePath: string;
    nameId: number;
    name: string;
    orderId: number;
    order: string;
};
//Получение задания из PostgreSQL через API
export async function getVisitors(): Promise<Visitor[]> {
    const response = await fetch(
        "http://127.0.0.1:8000/api/familiar-faces/task" 
    );
    if (!response.ok) {
        throw new Error(
            `Ошибка загрузки задания: ${response.status}`
        );  
    }
    const task: FamiliarFacesTaskItem[] = await response.json();
    //Преобразование ответ сервера в формат Visitor
    const visitors: Visitor[] = task.map((item) => ({
        id: item.faceId,
        nameId: item.nameId,
        orderId: item.orderId,
        name: item.name,
        order: item.order,
        imageUrl: item.imagePath,
        isActive: true,
    }));
    return visitors;
}
// Данные результата одного посетителя для отправки на сервер
type VisitorResultData = {
    visitorNumber: number;
    nameCorrect: boolean;
    orderCorrect: boolean;
    selectedName: string;
    selectedOrderId: number;
    nameResponseTimeMs: number;
    orderResponseTimeMs: number;
};
// Сохранение результата посетителя в PostgreSQL через FastAPI
export async function saveVisitorResult(
    sessionId: string,
    result: VisitorResultData
) {
    const response = await fetch(
        `http://127.0.0.1:8000/sessions/${sessionId}/visitor-results`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                visitor_number: result.visitorNumber,
                name_correct: result.nameCorrect,
                order_correct: result.orderCorrect,
                selected_name: result.selectedName,
                selected_order: result.selectedOrderId,
                name_response_time_ms: result.nameResponseTimeMs,
                order_response_time_ms: result.orderResponseTimeMs,
            }),
        }
    );
    if (!response.ok) {
        throw new Error(
            `Ошибка сохранения результата: ${response.status}`
        );
    }
    return response.json();
}
