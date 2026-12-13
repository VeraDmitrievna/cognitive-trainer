/*
* Возвращает новую перемешенную копию массива. 
* Исходный массив не изменяется.
*/
export function shuffleArray<T>(items: T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const randomIndex = Math.floor(Math.random() * (i + 1));
        [result[i], result[randomIndex]] = [
            result[randomIndex],
            result[i],
        ];
    }
    return result;
}
/* 
* Выбирает случайное количество уникальных элементов
*/
export function getRandomItems<T>(
    items: T[],
    count: number
): T[] {
    if (count < 0) {
        throw new Error("Количество элементов не может быть отрицательным");
    }
    if (count > items.length) {
        throw new Error("Недостаточно данных для выбора");
    }
    return shuffleArray(items).slice(0, count);
}