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
        "http://localhost:5000/api/familiar-faces/task"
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
        name: item.name,
        order: item.order,
        imageUrl: item.imagePath,
        isActive: true,
    }));
    return visitors;
}
