import { useEffect,useState } from "react";
import type { Visitor } from "./data/visitorTypes";
import { getVisitors,
         saveVisitorResult,
 } from "./services/visitorService";
import { getRandomItems, shuffleArray } from "./untils/shuffle";
import "./FamiliarFaces.css";
import {
    getOrCreateParticipant,
    createSession,
    completeSession,
} from "../../services/sessionService";
type Phase = "instructions" | "learning" | "recall" | "feedback" | "summary";
type RecallOptions = {
    names: string[];
    orders: string[];
};
type VisitorResult = {
    visitorId: number;
    visitorNumber: number;
    nameCorrect: boolean;
    orderCorrect: boolean;
    selectedName: string;
    selectedOrderId: number;
    nameResponseTimeMs: number;
    orderResponseTimeMs: number;
};
const VISITORS_PER_ROUND = 3;
type FamiliarFacesProps = {
    onSessionChange: (sessionId: string | null) => void;
};
function FamiliarFaces({ onSessionChange }: FamiliarFacesProps) {
    const [phase, setPhase] = useState<Phase>("instructions");
    const [visitors, setVisitors] = useState<Visitor[]>([]);
    const [recallOptions, setRecallOptions] = useState<RecallOptions[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedName, setSelectedName] = useState("");
    const [selectedOrder, setSelectedOrder] = useState("");
    const [results, setResults] = useState<VisitorResult[]>([]);
    const [recallStartedAt, setRecallStartedAt] = useState<number | null>(null);
    const [nameResponseTimeMs, setNameResponseTimeMs] = useState<number | null>(null);
    const [orderResponseTimeMs, setOrderResponseTimeMs] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState("");
    const currentVisitor = visitors[currentIndex];
    const currentOptions = recallOptions[currentIndex];
// Подготовка вариантов ответов для каждого посетителя 
function prepareRecallOptions(selectedVisitors: Visitor[]): RecallOptions[] {
    return selectedVisitors.map((visitor) => {
        const otherVisitors = selectedVisitors.filter(
            (item) => item.id !== visitor.id
        );
        return {
            names: shuffleArray([
                visitor.name,
                ...otherVisitors.map((item) => item.name),
            ]),
            orders: shuffleArray([
                visitor.order,
                ...otherVisitors.map((item) => item.order),
            ]),
        };
    });
}
// Управление переходами с клавиатуры
useEffect(() => {
    const handleNavigationKey = (event: KeyboardEvent) => {
        if (event.repeat || event.code !== "Space") return;
        // Не перехватываем пробел при работе с полями выбора
        if (
            event.target instanceof HTMLInputElement ||
            event.target instanceof HTMLTextAreaElement
        ) {
            return;
        }
        if (phase === "instructions") {
            if (isLoading) return;
            event.preventDefault();
            startExercise();
        }
        if (phase === "learning") {
            event.preventDefault();
            beginRecall();
        }
        if (phase === "recall") {
            if (!selectedName || !selectedOrder || isLoading) return;
            event.preventDefault();
            checkAnswersAndContinue();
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
}, [phase, isLoading, selectedName, selectedOrder]);
// Начало упражнения 
async function startExercise() {
    setIsLoading(true);
    setErrorMessage("");
    try {
        const allVisitors = await getVisitors();
        if (allVisitors.length < VISITORS_PER_ROUND) {
            setErrorMessage(
                "Недостаточно посетителей для начала упражнения. Необходимо минимум 3."
            );
            return;
        }
        const participant = await getOrCreateParticipant();
        const session = await createSession(
            participant.id,
            "faces"
        );
        setSessionId(session.id);
        onSessionChange(session.id);
        const selectedVisitors = getRandomItems(
            allVisitors,
            VISITORS_PER_ROUND
        );
        setVisitors(selectedVisitors);
        setRecallOptions(prepareRecallOptions(selectedVisitors));
        setCurrentIndex(0);
        setSelectedName("");
        setSelectedOrder("");
        setResults([]);
        setPhase("learning");
    } catch (error) {
        console.error("Ошибка запуска упражнения:", error);
        setErrorMessage(
            "Не удалось загрузить данные или создать игровую сессию. Попробуйте еще раз."
        );
    } finally {
        setIsLoading(false);
    }
}
// Переход к воспроизведению 
function beginRecall() {
    setSelectedName("");
    setSelectedOrder("");
    setNameResponseTimeMs(null);
    setOrderResponseTimeMs(null);
    setRecallStartedAt(Date.now());
    setPhase("recall");
}
function handleNameSelect(name: string) {
    setSelectedName(name);
    if (nameResponseTimeMs === null && recallStartedAt !== null) {
        setNameResponseTimeMs(Date.now() - recallStartedAt);
    }
}
function handleOrderSelect(order: string) {
    setSelectedOrder(order);
    if (orderResponseTimeMs === null && recallStartedAt !== null) {
        setOrderResponseTimeMs(Date.now() - recallStartedAt);
    }
}
// Проверка ответа текущего посетителя и переход дальше
async function checkAnswersAndContinue() {
    if (!currentVisitor || !sessionId) return;
    const selectedOrderVisitor = visitors.find(
        (visitor) => visitor.order === selectedOrder
    );
    if (!selectedOrderVisitor) return;
    const result: VisitorResult = {
        visitorId: currentVisitor.id,
        visitorNumber: currentIndex + 1,
        nameCorrect: selectedName === currentVisitor.name,
        orderCorrect: selectedOrder === currentVisitor.order,
        selectedName,
        selectedOrderId: selectedOrderVisitor.orderId,
        nameResponseTimeMs: nameResponseTimeMs ?? 0,
        orderResponseTimeMs: orderResponseTimeMs ?? 0,
    };
    const updatedResults = [...results, result];
    setResults(updatedResults);
    if (currentIndex + 1 < visitors.length) {
        setCurrentIndex((previousIndex) => previousIndex + 1);
        setSelectedName("");
        setSelectedOrder("");
        setNameResponseTimeMs(null);
        setOrderResponseTimeMs(null);
        setRecallStartedAt(Date.now());
    } else {
        setIsLoading(true);
        setErrorMessage("");
        try {
            // Сохраняем результаты всех трёх посетителей
            for (const visitorResult of updatedResults) {
                await saveVisitorResult(sessionId, visitorResult);
            }
            // Завершаем игровую сессию
            await completeSession(sessionId);
            setSessionId(null);
            onSessionChange(null);
            setPhase("summary");
        } catch (error) {
            console.error("Ошибка сохранения результатов:", error);
            setErrorMessage(
                "Не удалось сохранить результаты. Попробуйте ещё раз."
            );
        } finally {
            setIsLoading(false);
        }
    }
}
// Возвращение к началу упражнения 
function restartExercise() {
    setVisitors([]);
    setRecallOptions([]);
    setResults([]);
    setCurrentIndex(0);
    setSelectedName("");
    setSelectedOrder("");
    setErrorMessage("");
    setPhase("instructions");
}
const correctNames = results.filter(
    (result) => result.nameCorrect
).length;
const correctOrders = results.filter(
    (result) => result.orderCorrect
).length;
//Хелпер для отображения фото
function renderFace(visitor: Visitor, className: string) {
    if (visitor.imageUrl) {
        return (
            <img
               src={visitor.imageUrl}
               alt={`Посетитель ${visitor.name}`}
               className={className}
            />
        );
    }
    return (
        <div 
        className={`familiar-faces_face-placeholder ${className}`}
        style={{ display: "flex"}}
        >
            {visitor.name.charAt(0).toUpperCase()}
        </div>
    );
}
return (
    <main className="familiar-faces">
        <div className="familiar-faces_screen">
            {phase === "instructions" && (
                  <section className="familiar-faces_screen">
                    <div className="familiar-faces_instruction-card">
                                <h1>Знакомые лица</h1>
            <p>
                Представьте, что Вы работаете официантом. Вам предстоит познакомиться
                с посетителями, запомнить их имена и заказы, а затем вспомнить 
                эту информацию по лицам.
            </p>
            <p>
                Одновременно на экане появится 3 фотографии, у каждой будет свое имя и заказ.
                Постарайтесь запомнить лица, имена и заказы. 
                После этого на экране поочередно появятся лица и Вам нужно будет выбрать 
                правильное имя и заказ. 
            </p>
            <p>
                Время на запоминание и ответы не ограничено.  
            </p>
            <p>
                Результаты будут показаны в конце.
            </p>
            <div className="familiar-faces_visitors-actions">
            <button
              className="familiar-faces_button"
              onClick={startExercise}
              disabled={isLoading}
            >
                {isLoading ? "Подготовка..." : "Начать игру"}
            </button>
            </div>
            {errorMessage && (
                <p className="familiar-faces_error">
                    {errorMessage}
                </p>
            )}
                  </div>
                </section>
            )}
            {phase === "learning" && visitors.length > 0 && (
                <section className="familiar-faces_screen familiar-faces_learning-screen">
                    <h1>Запомните посетителей</h1>
                    <p>
                        Внимательно изучите лица, имена и заказы всех трех посетителей.
                    </p>
                    <div className="familiar-faces_visitors-list">
                        {visitors.map((visitor, index) => (
                            <div className="familiar-faces_visitors-row" key={visitor.id}>
                                <div className="familiar-faces_visitors-photo">
                                    {renderFace(
                                        visitor, "familiar-faces_face-large")}
                                </div>
                                <div className="familiar-faces_visitors-info">
                                    <div className="familiar-faces_visitors-number">
                                        <b>Посетитель №</b> {index + 1}
                                    </div> 
                                    <div>
                                        <b>Имя: </b> {visitor.name}
                                    </div>
                                    <div>
                                        <b>Заказ: </b> {visitor.order}
                                    </div>  
                                </div>
                            </div>
                        ))} 
                        </div>
                        <div className="familiar-faces_visitors-actions">
                        <button
                        className="familiar-faces_button"
                        onClick={beginRecall}
                        >
                            Я запомнил, перейти к проверке
                        </button>
                        </div>
                        </section>
            )}
            {phase === "recall" && currentVisitor && currentOptions && (
                <section className="familiar-faces_screen">
                    <h1>Вспомните посетителя</h1>
                    <p>
                        Посетитель {currentIndex + 1} из {visitors.length}
                    </p>
                    <div className="familiar-faces_recall-layout">
                        <div className="familiar-faces_recall-photo">
                            {renderFace(currentVisitor, "familiar-faces_face-large")}
                        </div>
                        <div className="familiar-faces_recall-options">
                            <div className="familiar-faces_question">
                                <h2>Как зовут посетителя?</h2>
                                {currentOptions.names.map((name) => (
                                    <label key={name} className="familiar-faces_option">
                                        <input
                                          type="radio"
                                          name="visitor-name"
                                          value={name}
                                          checked={selectedName === name}
                                          onChange={() => handleNameSelect(name)}
                                        />
                                        {name}
                                    </label>
                                ))}
                            </div>
                    <div className="familiar-faces_question">
                        <h2>Что он заказал?</h2>
                        {currentOptions.orders.map((order) => (
                            <label key={order} className="familiar-faces_option">
                                <input
                                  type="radio"
                                  name="visitor-order"
                                  value={order}
                                  checked={selectedOrder === order}
                                  onChange={() => handleOrderSelect(order)}
                                  />
                                  {order}
                            </label>
                        ))}
                    </div>
                    </div>
                </div>
                    <div className="familiar-faces_visitors-actions">
                    <button
                    className="familiar-faces_button"
                    onClick={checkAnswersAndContinue}
                    disabled={!selectedName || !selectedOrder || isLoading}
                    >
                        {isLoading ? "Сохранение..." : "Ответить"}
                    </button>
                    </div>
                </section>
            )}
            {phase === "summary" && (
                <section className="familiar-faces_screen">
                    <h1>Упражнение завершено</h1>
                    <p>
                        Правильно вспомнили имена: {correctNames} из {" "}
                        {visitors.length}
                    </p>
                    <p>
                        Правильно вспомнили заказы: {correctOrders} из {" "} 
                        {visitors.length}
                    </p>
                    <p>
                        Сколько всего правильных ответов:{" "} 
                        {correctNames + correctOrders} из {" "}
                        {visitors.length * 2}
                    </p>
                    <h2>Результаты по посетителям</h2>
                    <div className="familiar-faces_visitors-list">
                        {visitors.map((visitor, index) => {
                            const result = results.find(
                                (r) => r.visitorId === visitor.id
                            );
                            return (
                                <div
                                className="familiar-faces_visitors-row"
                                key={visitor.id} >
                                <div 
                                className="familiar-faces_visitors-photo">
                                    {renderFace(
                                        visitor, "familiar-faces_face-large"
                                    )}
                                </div>
                                <div className="familiar-faces_visitors-info">
                                    <div className="familiar-faces_visitors-number">
                                        <b>Посетитель №</b> {index +1}
                                    </div>
                                    <div>
                                        <b>Имя: </b> {visitor.name}{" "}
                                        <span
                                        className={
                                            result?.nameCorrect
                                              ? "familiar-faces_correct"
                                              : "familiar-faces_wrong"
                                        } >
                                            {result?.nameCorrect
                                                ? "✓"
                                                : "✗"}
                                        </span>
                                    </div>
                                    <div>
                                        <b>Заказ: </b> {visitor.order}{" "}
                                        <span
                                        className={
                                            result?.orderCorrect
                                                ? "familiar-faces_correct"
                                                : "familiar-faces_wrong"
                                        } >
                                            {result?.orderCorrect
                                            ? "✓"
                                            : "✗"}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            );
                        })}
                    </div>
                    <div className="familiar-faces_visitors-actions">
                    <button
                    className="familiar-faces_button"
                    onClick={restartExercise}
                    >
                        Завершить
                    </button>
                    <button
                    className="familiar-faces_button"
                    onClick={startExercise}
                    disabled={isLoading}
                    >
                        Повторить упражнение
                    </button>
                    </div>
                </section>
            )}
        </div>
    </main>
);
}
export default FamiliarFaces;