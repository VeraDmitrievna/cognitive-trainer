    import { useEffect, useState } from "react";
    import "./MemoryMatrix.css";
    import {
    getOrCreateParticipant,
    createSession,
    completeSession,
    saveMemoryRound,
    } from "../../services/sessionService";

    // Настройка упражнения 
    const GRID_SIZE = 5;
    const CELLS_PER_TASK = 5;
    const TOTAL_TASKS = 8;
    const MEMORIZATION_TIME = 3000;

    // Этапы упражнения 
    type GamePhase = 
    | "instructions"
    | "memorizing"
    | "answering"
    | "feedback"
    | "summary";

    // Результат одного задания 
    type TaskResult = {
        correct: number;
        extra: number;
        targetCells: number[];
        selectedCells: number[];
    };

    // Создание случайного расположения клеток
    function generateCells(): number[] {
        const cells = Array.from(
            { length: GRID_SIZE * GRID_SIZE },
            (_, index) => index
        );
    // Перемешиваем клетки 
    for (let i = cells.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    return cells.slice(0, CELLS_PER_TASK);
    }
    type MemoryMatrixProps = {
    onSessionChange: (sessionId: string | null) => void;
    };
    function MemoryMatrix({ onSessionChange }: MemoryMatrixProps) {
        const [phase, setPhase] = useState<GamePhase>("instructions");

        const [taskNumber, setTaskNumber] = useState(1);
        const [correctCells, setCorrectCells] = useState<number[]>([]);
        const [selectedCells, setSelectedCells] = useState<number[]>([]);

        const [taskResults, setTaskResults] = useState<TaskResult[]>([]);
        const [isPaused, setIsPaused] = useState(false);

        const [sessionId, setSessionId] = useState<string | null>(null);
        const [isLoading, setIsLoading] = useState(false);
        const [errorMessage, setErrorMessage] = useState("");

    // Запускаем этап запоминания
    const startTask = () => {
        const newCells = generateCells();

        setCorrectCells(newCells);
        setSelectedCells([]);
        setIsPaused(false);
        setPhase("memorizing");
    };
    // После показа подсветки переходим к выбору клеток
    useEffect(() => {
        if (phase !== "memorizing" || isPaused) {
            return;
        }
        const timer = window.setTimeout(() => {
            setPhase("answering");
        }, MEMORIZATION_TIME);
        return () => window.clearTimeout(timer);
    }, [phase, isPaused]);
    // Управление переходами с клавиатуры
useEffect(() => {
    const handleNavigationKey = (event: KeyboardEvent) => {
    const isSpace =
        event.code === "Space" ||
        event.key === " " ||
        event.key === "Spacebar";
    if (event.repeat || !isSpace) return;
        if (phase === "instructions") {
            if (isLoading) return;
            event.preventDefault();
            startExercise();
        }
        if (phase === "feedback") {
            if (isLoading) return;
            event.preventDefault();
            nextTask();
        }
        if (phase === "summary") {
            event.preventDefault();
            restartExercise();
        }
    };
    window.addEventListener("keydown", handleNavigationKey);
    return () => {
        window.removeEventListener("keydown", handleNavigationKey);
    };
}, [phase, isLoading]);
    // Начало упражнения
    const startExercise = async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
        const participant = await getOrCreateParticipant();
        //Создаем новую игровую сессию
        const session = await createSession(
            participant.id,
            "memory"
        );
        setSessionId(session.id);
        onSessionChange(session.id);
        // Подготавливаем первое задание
        setTaskNumber(1);
        setTaskResults([]);
        startTask();
    } catch (error) {
        setErrorMessage(
            "Не удалось создать игровую сессию. Попробуйте ещё раз."
        );
    } finally {
        setIsLoading(false);
    }
};
    // Выбор клетки участником
    const handleCellClick = (cellIndex: number) => {
        if (phase !== "answering" || isPaused) {
            return;
        }
        setSelectedCells((previous) => {
            if (previous.includes(cellIndex)) {
                return previous.filter((cell) => cell !== cellIndex);
            }
            return [...previous, cellIndex];
        });
    };
    // Проверка ответа
    const checkAnswer = async () => {
    if (!sessionId) return;
    const correct = selectedCells.filter((cell) =>
        correctCells.includes(cell)
    ).length;
    const extra = selectedCells.filter(
        (cell) => !correctCells.includes(cell)
    ).length;
    const result: TaskResult = {
        correct,
        extra,
        targetCells: [...correctCells],
        selectedCells: [...selectedCells],
    };
    setIsLoading(true);
    setErrorMessage("");
    try {
        await saveMemoryRound(
            sessionId,
            taskNumber,
            result.targetCells,
            result.selectedCells
        );
        setTaskResults((previous) => [
            ...previous,
            result,
        ]);
        setPhase("feedback");
    } catch (error) {
    console.log("3. Ошибка при сохранении результата");
        console.error("Ошибка сохранения раунда:", error);
        setErrorMessage(
            "Не удалось сохранить результат. Попробуйте ещё раз."
        );
    } finally {
        setIsLoading(false);
    }
  }
    // Переход к следующему заданию
    const nextTask = async () => {
    if (taskNumber >= TOTAL_TASKS) {
        if (!sessionId) return;
        setIsLoading(true);
        setErrorMessage("");
        try {
            await completeSession(sessionId);
            setSessionId(null);
            onSessionChange(null);
            setPhase("summary");
        } catch (error) {
            console.error("Ошибка завершения сессии:", error);

            setErrorMessage(
                "Не удалось завершить сессию. Попробуйте ещё раз."
            );
        } finally {
            setIsLoading(false);
        }
        return;
    }
    setTaskNumber((previous) => previous + 1);
    startTask();
    };
    // Повторное прохождение упражнения
    const restartExercise = () => {
        setTaskNumber(1);
        setTaskResults([]);
        setCorrectCells([]);
        setSelectedCells([]);
        setIsPaused(false);
        setPhase("instructions");
    };
    // Общая статистика 
    const totalCorrect = taskResults.reduce(
        (sum, result) => sum + result.correct,
        0
    );
    const totalExtra = taskResults.reduce(
        (sum, result) => sum + result.extra,
        0
    );
    const totalCells = TOTAL_TASKS * CELLS_PER_TASK;
    const accuracy = Math.round(
        (totalCorrect / totalCells) * 100
    );
    // Проверяем правильно ли выбрана клетка 
    const getFeedbackClass = (cellIndex: number) => {
        const isCorrectCell = correctCells.includes(cellIndex);
        const isSelected = selectedCells.includes(cellIndex);
        if (isCorrectCell && isSelected) {
            return "cell-correct";
        }
        if (!isCorrectCell && isSelected) {
            return "cell-extra";
        }
        if (isCorrectCell && !isSelected) {
            return "cell-missed";
        }
        return "";
    };
    return (
        <main className="memory-app">
            {errorMessage && (
                <div className="error-message">
                    {errorMessage}
                </div>
            )}
            {isLoading && (
                <div className="loading-message">
                   Сохранение данных...
                </div>
            )}
            <header className="memory-header">
                <div className="memory-heading">
                    <h1>Когнитивный тренажер</h1>
                    <p>Упражнение 2 - Запомни расположение</p>
                </div>
                <button 
                className="pause-button"
                onClick={() => setIsPaused((previous) => !previous)}
                disabled={
                    phase === "instructions" || phase === "summary"
                }
                >
                    {isPaused ? "▶ Продолжить" : "Ⅱ Пауза"}
                </button>
            </header>
            <div className="progress-track">
                <div
                className="progress-value"
                style={{
                    width: `${
                        ((taskNumber - 1 +(phase === "feedback" ? 1 : 0)) / 
                        TOTAL_TASKS) * 100
                    }%`,
                }}
                />
            </div>
            {phase === "instructions" && (
                <section className="instruction-panel">
                    <h2>Инструкция</h2>
                    <p>
                        Перед Вами сетка 5×5 с квадратами. 
                        В каждом задании 5 клеток ненадолго подстветятся другим цветом. 
                    </p>
                    <p>
                        Постарайтесь запомнить, где они находились. 
                        Когда подсветка исчезнет, выберите те же квадраты, которые горели. 
                        После того, как выберите все нужные квадраты, нажмите кнопку "Подтвердить".
                    </p>
                    <p>
                        На запоминание расположения отводится 3 секунды.
                        Всего необходимо выполнить 8 заданий. 
                    </p>
                    <div className="legend">
                        <div className="legend-items">
                            <span className="legend-cell" />
                            <span>Обычная ячейка</span>
                        </div>
                        <div className="legend-items">
                            <span className="legend-cell highlighted" />
                            <span>Подсвеченная ячейка</span>
                        </div>
                    </div>
                    <div className="memory-tip">
                        <strong>Совет:</strong>
                        <p>
                            Попробуйте запомнить не каждую клетку отдельно, 
                            а объединить их в фигуры или знакомый узор.
                        </p>
                    </div>
                    <button
                    className="primary-button"
                    onClick={startExercise}
                    >
                        Начать упражнение
                    </button>
                </section>
            )}
            {(phase === "memorizing" || 
                phase === "answering" ||
                phase === "feedback") && (
                <section className="game-panel">
                    <div className="task-information">
                        <span>
                            Задание {taskNumber} из {TOTAL_TASKS}
                        </span>
                        <span>
                            {phase === "memorizing" && "Запомните расположение"}
                            {phase === "answering" && "Выберите нужные клетки"}
                            {phase === "feedback" && "Результат задания"}
                        </span>
                    </div>
                    {isPaused ? (
                        <div className="pause-message">
                            <h2>Упражнение приостановлено</h2>
                            <p>Нажмите "Продолжить", чтобы вернуться к заданию.</p>
                        </div>
                    ) : (
                        <>
                        <div className="memory-grid">
                            {Array.from(
                                { length: GRID_SIZE * GRID_SIZE },
                                (_, index) => {
                                    const isHighlighted = 
                                    phase === "memorizing" && 
                                    correctCells.includes(index);
                                    const isSelected = selectedCells.includes(index);
                                    return (
                                        <button
                                        key={index}
                                        className={[
                                            "memory-cell",
                                            isHighlighted ? "cell-highlighted" : "",
                                            isSelected ? "cell-selected" : "",
                                            phase === "feedback"
                                            ? getFeedbackClass(index)
                                            : "",
                                        ].join(" ")}
                                        onClick={() => handleCellClick(index)}
                                        disabled={
                                            phase !== "answering" || isPaused
                                        }
                                        aria-label={`Клетка ${index + 1}`}
                                    >
                                        {phase === "feedback" && 
                                        correctCells.includes(index) &&
                                        selectedCells.includes(index) && "✓"}
                                        {phase === "feedback" &&
                                        selectedCells.includes(index) &&
                                        !correctCells.includes(index) && "×"}
                                        {phase === "feedback" &&
                                        correctCells.includes(index) &&
                                        !selectedCells.includes(index) && "○"}
                                    </button>                                
                                    );
                                }
                            )}
                        </div>
                        {phase === "answering" && (
                            <div className="answer-information">
                                Выбрано клеток: {selectedCells.length}
                            </div>
                        )}
                        {phase === "feedback" && (
                            <div className="feedback-information">
                                Вы правильно запомнили{" "}
                                {selectedCells.filter((cell) =>
                                correctCells.includes(cell)
                                ).length}{" "}
                                из {CELLS_PER_TASK} клеток
                            </div>
                        )}
                        {phase === "feedback" && (
                            <div className="feedback-legend">
                                <span>✓ — правильно выбранная клетка</span>
                                <span>× — лишняя выбранная клетка</span>
                                <span>○ — пропущенная клетка</span>
                            </div>
                        )}
                        {phase === "answering" && (
                            <button
                            className="primary-button"
                            onClick={checkAnswer}
                            disabled={selectedCells.length === 0 || isLoading}
                            >
                            {isLoading ? "Сохранение..." : "Проверить ответы"}
                            </button>
                        )}
                        {phase === "feedback" && (
                            <button
                            className="primary-button"
                            onClick={nextTask}
                            disabled={isLoading}
                            >
                                {isLoading
                                ? "Завершение..."
                                : taskNumber === TOTAL_TASKS
                                ? "Завершить упражнение"
                                : "Следующее задание"}
                            </button>
                        )}
                        </>
                    )}
                </section>
            )}
            {phase === "summary" && (
                <section className="summary-panel">
                    <h2>Тренировка завершена!</h2>
                    <p>Вы выполнили все задания</p>
                    <div className="statistics">
                        <div className="statistic-card">
                            <span>Правильно воспроизведено</span>
                            <strong>
                                {totalCorrect} из {totalCells}
                            </strong>
                            <span>{accuracy}%</span>
                        </div>
                        <div className="statistic-card">
                            <span>Лишние выборы</span>
                            <strong>{totalExtra}</strong>
                            <span>клеток</span>
                        </div>
                    </div>
                    <button
                    className="primary-button"
                    onClick={restartExercise}
                    >
                        Завершить
                    </button>
                </section>
            )}
        </main>
    );
    }
    export default MemoryMatrix;    