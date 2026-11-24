import { useEffect, useRef, useState } from "react";
import "./App.css";

//возможные положения перефирического сигнала
type Position = "left" | "right" | "up" | "down";

//возможные центральные объекты 
type CenteralObject = "car" | "truck";

//данные одного игрового раунда 
type Trial = {
  central: CenteralObject;
  position: Position;
};

//ответы пользователя
type Answers = {
  central: CenteralObject | null;
  position: Position | null;
  centralRT: number | null;
  positionRT: number | null;
};

//результаты одного раунда 
type Result = {
  centralCorrect: boolean;
  positionCorrect: boolean;
  centralRT: number | null;
  positionRT: number | null;
};

//случайное создание стимулов
const createTrial = (): Trial => {
  const objects: CenteralObject[] = ["car", "truck"];
  const positions: Position[] = ["left", "right", "up", "down"];

  return {
    central: objects[Math.floor(Math.random() * objects.length)],
    position: positions[Math.floor(Math.random() * positions.length)],
  };
};

//начальное состояние ответов
const emptyAnswers = (): Answers => ({
  central: null,
  position: null,
  centralRT: null,
  positionRT: null,
});
function App() {
  const [phase, setPhase] = useState<
  "idle" | "playing" | "feedback"
  >("idle");
  const [trial, setTrial] = useState<Trial | null>(null);
  const [answers, setAnswers] = useState<Answers>(emptyAnswers);
  const [results, setResults] = useState<Result[]>([]);

  //ссылки для хранения актуальых данных
  const answersRef = useRef<Answers>(emptyAnswers());
  const startTimeRef = useRef(0);
  const finishedRef = useRef(false);

  //запуск нового раунда 
  const startRound = () => {
    const nextTrial = createTrial();

    answersRef.current = emptyAnswers();
    setAnswers(emptyAnswers());

    finishedRef.current = false;
    startTimeRef.current = performance.now();

    setTrial(nextTrial);
    setPhase("playing");
  };

  //обработка клавиатуры и завершение раунда 
  useEffect(() => {
    if (phase !== "playing" || !trial) {
      return;
    }
    const finishRound = (finalAnswers: Answers) => {
      if (finishedRef.current) return;

      finishedRef.current = true;
      const result: Result = {
        centralCorrect: finalAnswers.central === trial.central,
        positionCorrect: finalAnswers.position === trial.position, 
        centralRT: finalAnswers.centralRT,
        positionRT: finalAnswers.positionRT,
      };
      setResults((previous) => [...previous, result]);
      setPhase("feedback");
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || finishedRef.current) return;
      const keys: Record<string, Position> = {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "up",
        ArrowDown: "down",
      };
      const key = event.key.toLowerCase();
      const current = answersRef.current;
      const next = {...current};
      let changed = false;

      //ответ на центральную задачу
      if (key === "a" && current.central === null){
        next.central = "car";
        next.centralRT = performance.now() - startTimeRef.current;
        changed = true;
      }
      if (key === "s" && current.central === null){
        next.central = "truck";
        next.centralRT = performance.now() - startTimeRef.current;
        changed = true;
      }
      //ответ на перефирическую задачу
      if (keys[event.key] && current.position === null) {
        next.position = keys[event.key];
        next.positionRT = performance.now() - startTimeRef.current;
        changed = true;
        event.preventDefault();
      }
      //игнорируем все неподходящие клавиши
      if (!changed) return;
      answersRef.current = next;
      setAnswers(next);
      //завершаем раунд, когда получены оба ответа
      if (next.central !== null && next.position !== null){
        finishRound(next);
      }
    };
    //максимальное время ответа - 3 секунды 
    const timer = window.setTimeout(() => {
      finishRound(answersRef.current);
    }, 3000);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [phase, trial]);
  //подсчет полностью правильных раундов 
  const correctCount = results.filter (
    (result) =>
      result.centralCorrect && result.positionCorrect
  ).length;
  const lastResult = results[results.length - 1];
  return(
    <main className="app">
      <header className="header">
        <h1>Double Decision</h1>
        <p>Тренировка разделенного внимания</p>
        </header>
        {phase === "idle" && (
          <section className="panel">
            <h2>Добро пожаловать!</h2>
            <p>
              В этом упражнении необходимо одновременно определить центральный объект
              и положение перефирического сигнала
            </p>
            <div className="instructions">
              <p><strong>A</strong> - автомобиль</p>
              <p><strong>S</strong> - грузовик</p>
              <p><strong>Стрелки</strong> - положение сигнала</p>
            </div>
            <p className="hint">
              На выполнение одного раунда дается 3 секунды.
            </p>
            <button onClick={startRound}>
              Начать игру
            </button>
          </section>
        )}
        {phase === "playing" && trial && (
          <section className="panel">
            <h2>Смотрите на экран и отвечайте</h2>
            <div className="stage">
              <div className={`peripheral ${trial.position}`}>
                 ●
              </div>
              <div className="central">
                {trial.central === "car" ? "🚗" : "🚚"}
              </div>
            </div>

            <div className="answer-status">
              <p>
                Центральный ответ:{" "}
                <strong>{answers.central ?? "Ожидается"}</strong>
              </p>

              <p>
                Перефирический ответ:{" "}
                <strong>{answers.position ?? "Ожидается"}</strong>
              </p>
            </div>

            <p className="hint">
              Время на ответы: 3 секунды
            </p>
          </section>
        )}
        {phase === "feedback" && lastResult && (
          <section className="panel">
            <h2>Раунд завершен</h2>

            <div className="results">
              <p>
                Центральная задача:{" "}
                <strong>
                  {lastResult.centralCorrect
                  ? "Верно"
                  : "Неверно или нет ответа"}
                </strong>
              </p>

              <p>
                Перефирическая задача:{" "}
                <strong>
                  {lastResult.positionCorrect
                  ? "Верно"
                  : "Неверно или нет ответа"}
                </strong>
              </p>

              <p>
                Время реакции (центральная задача):{" "}
                {lastResult.centralRT !== null
                ? `${Math.round(lastResult.centralRT)} мс`
                : "Нет ответа"}
              </p>
            </div>

            <div className="statistics">
              <p>Всего раундов: {results.length}</p>
              <p>Оба ответа правильные: {correctCount}</p>
            </div>

            <button onClick={startRound}>
              Следующий раунд
            </button>
          </section>
        )}
        </main>
  );
}
export default App;