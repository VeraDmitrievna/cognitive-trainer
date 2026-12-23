import { 
  getOrCreateParticipant, 
  createSession,
  saveAttentionTrial,
  completeSession,
} from "../../services/sessionService";
import { useEffect, useRef, useState } from "react";
import "./DoubleDecision.css";

//воможные центральные объекты
type CentralObject = "car" | "truck";

//положение периферического сигнала 
type Position = "left" | "right";

//данные одного игрового раунда 
type Trial = {
  central: CentralObject;
  position: Position;
};

//ответы пользователя 
type Answers = {
  central: CentralObject | null;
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
type PendingRound = {
    trialNumber: number;
    trial: Trial;
    answers: Answers;
    result: Result;
};

const TOTAL_ROUNDS = 10;
const STIMULUS_DURATION = 1500;
const RESPONSE_DURATION = 5000;

//создание случайных стимулов
const createTrial = (): Trial => {
  const objects: CentralObject[] = ["car", "truck"];
  const positions: Position[] = ["left", "right"];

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
type DoubleDecisionProps = {
    onSessionChange: (sessionId: string | null) => void;
};
function DoubleDecision({ onSessionChange }: DoubleDecisionProps) {
  const [phase, setPhase] = useState<
  "idle" | "stimulus" | "responding" | "feedback" | "complete"
  >("idle");

  const [trial, setTrial] = useState<Trial | null>(null);
  const [answers, setAnswers] = useState<Answers>(emptyAnswers);
  const [results, setResults] = useState<Result[]>([]);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pendingRound, setPendingRound] = useState<PendingRound | null>(null);

  //ссылки для хранения актуальных данных 
  const answersRef = useRef<Answers>(emptyAnswers());
  const responseStartRef = useRef(0);
  const finishedRef = useRef(false);

  //завершение раунда 
const finishRound = async (
    finalAnswers: Answers,
    currentTrial: Trial) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (!sessionId) {
        setSaveError("Не удалось определить сессию.");
        return;
    }
    const result: Result = {
        centralCorrect: finalAnswers.central === currentTrial.central,
        positionCorrect: finalAnswers.position === currentTrial.position,
        centralRT: finalAnswers.centralRT,
        positionRT: finalAnswers.positionRT,
    };
const updatedResults = [...results, result];
const trialNumber = updatedResults.length;
const pending: PendingRound = {
    trialNumber,
    trial: currentTrial,
    answers: finalAnswers,
    result,
};
setPendingRound(pending);
setIsSaving(true);
setSaveError(null);
    try {
        await saveAttentionTrial(
            sessionId,
            trialNumber,
            currentTrial,
            {
                central: finalAnswers.central,
                position: finalAnswers.position,
            },
            result.centralCorrect,
            result.positionCorrect,
            result.centralRT,
            result.positionRT
        );
        setResults(updatedResults);
        setPendingRound(null);
        if (updatedResults.length >= TOTAL_ROUNDS) {
            await completeSession(sessionId);
            setSessionId(null);
            onSessionChange(null);
            setPhase("complete");
        } else {
            setPhase("feedback");
        }
    } catch (error) {
        console.error("Ошибка сохранения раунда:", error);
        setSaveError(
            error instanceof Error
                ? error.message
                : "Не удалось сохранить результат."
        );
    } finally {
        setIsSaving(false);
    }
};
  const retrySaveRound = async () => {
    if (!pendingRound || !sessionId || isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    try {
        await saveAttentionTrial(
            sessionId,
            pendingRound.trialNumber,
            pendingRound.trial,
            {
                central: pendingRound.answers.central,
                position: pendingRound.answers.position,
            },
            pendingRound.result.centralCorrect,
            pendingRound.result.positionCorrect,
            pendingRound.result.centralRT,
            pendingRound.result.positionRT
        );
        const updatedResults = [...results, pendingRound.result];
        setResults(updatedResults);
        setPendingRound(null);

        if (updatedResults.length >= TOTAL_ROUNDS) {
            await completeSession(sessionId);
            setSessionId(null);
            onSessionChange(null);
            setPhase("complete");
        } else {
            setPhase("feedback");
        }
    } catch (error) {
        console.error("Ошибка повторного сохранения:", error);
        setSaveError(
            error instanceof Error
                ? error.message
                : "Не удалось сохранить результат."
        );
    } finally {
        setIsSaving(false);
    }
};
  //создание участника и сессии перед началом упражнения 
  const beginExercise = async () => {
    setIsStarting(true);
    setStartError(null);
    try {
      const participant = await getOrCreateParticipant();
      const session = await createSession(
        participant.id,
        "attention"
      );
      setSessionId(session.id);
      onSessionChange(session.id);
      startRound();
    } catch (error) {
      console.error("Ошибка запуска упражнения: ", error);
      setStartError("Не удалось начать тренировку. Попробуйте еще раз.");
    } finally {
      setIsStarting(false);
    }
  };
  //начало нового раунда 
  const startRound = () => {
    const nextTrial = createTrial();
    answersRef.current = emptyAnswers();
    setAnswers(emptyAnswers());

    finishedRef.current = false;

    setTrial(nextTrial);
    setPhase("stimulus");
  };
  //регистрация ответа на центральный объект
  const submitCentral = (value: CentralObject) => {
    if (phase !== "responding" || !trial) return;
    const current = answersRef.current;
    if (current.central !== null || finishedRef.current) return;
    const next = {
      ...current,
      central: value,
      centralRT: performance.now() - responseStartRef.current,
    };

    answersRef.current = next;
    setAnswers(next);

    if (next.position !== null){
      finishRound(next, trial);
    }
  };
  //регистрация ответа на периферический сигнал
  const submitPosition = (value: Position) => {
    if (phase !== "responding" || !trial) return;
    const current = answersRef.current;
    if (current.position !== null || finishedRef.current) return;
    const next = {
      ...current,
      position: value,
      positionRT: performance.now() - responseStartRef.current,
    };
    answersRef.current = next;
    setAnswers(next);
    if (next.central !== null) {
      finishRound(next, trial);
    }
  };
  //этап 1. предъявление стимулов в течение 1500 мс
  useEffect(() => {
    if (phase !== "stimulus") return;
    const timer = window.setTimeout(() => {
      responseStartRef.current = performance.now();
      setPhase("responding");
    }, STIMULUS_DURATION);
    return () => window.clearTimeout(timer);
  }, [phase]);
  //этап 2. обработка клавиатуры и ограничение времени ответа
  useEffect(() => {
    if (phase !== "responding" || !trial) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || finishedRef.current) return;
    const keyCode = event.code;
    if (keyCode === "KeyA") {
      submitCentral("car");
    } else if (keyCode === "KeyS") {
      submitCentral("truck");
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      submitPosition("left");
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      submitPosition("right");
    }
  };
    const timer = window.setTimeout(() => {
      finishRound(answersRef.current, trial);
    }, RESPONSE_DURATION);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [phase, trial]);
  // Управление переходами с клавиатуры
useEffect(() => {
    const handleNavigationKey = (event: KeyboardEvent) => {
        if (event.repeat || event.code !== "Space") return;
        if (phase === "idle") {
            if (isStarting) return;
            event.preventDefault();
            beginExercise();
        }
        if (phase === "feedback") {
            if (isSaving || saveError) return;

            event.preventDefault();
            startRound();
        }
    };
    window.addEventListener("keydown", handleNavigationKey);
    return () => {
        window.removeEventListener("keydown", handleNavigationKey);
    };
}, [phase, isStarting, isSaving, saveError]);
  //подсчет результатов
  const correctCount = results.filter(
    (results) => results.centralCorrect && results.positionCorrect
  ).length;
  const centralCorrectCount = results.filter(
    (results) => results.centralCorrect
  ).length;
  const positionCorrectCount = results.filter(
    (results) => results.positionCorrect
  ).length;
  const lastResult = results[results.length - 1];

  //расчет среднего времени реакции
  const centralTimes = results
  .map((result) => result.centralRT)
  .filter((time): time is number => time !== null);
  const positionTimes = results
  .map((result) => result.positionRT)
  .filter((time): time is number => time !== null);
  const averageCentralRT = 
   centralTimes.length > 0
   ? Math.round(
       centralTimes.reduce((sum, time) => sum + time, 0) /
        centralTimes.length
   )
   : null;
  const averagePositionRT =
  positionTimes.length > 0
    ? Math.round(
        positionTimes.reduce((sum, time) => sum + time, 0) / 
        positionTimes.length
      )
    : null;

   return (
    <main className="app">
      {phase === "idle" && (
        <section className="panel">
          <h2>Внимание на дороге</h2>
          <h3>Тренировка раздельного внимания</h3>
          <p>
            Сейчас на экране появится машина и дорожный знак. 
            Внимательно посмотрите, какая это машина и с какой стороны находится знак. 
          </p>
          <p> 
            Затем картинки исчезнут, и нужно будет ответить на 2 вопроса.
            Время ограничено на запоминание и ответ. Будьте внимательны. 
          </p>
          <div className="instructions">
            <p>клавиша<strong>A</strong> - автомобиль: "🚗"</p>
            <p>клавиша<strong>S</strong> - грузовик: "🚚"</p>
            <p><strong>←</strong> - знак слева</p>
            <p><strong>→</strong> - знак справа</p>
          </div>

          <p className="hint">
            Сначала стимулы будут показаны на экране, затем появятся варианты ответа. 
            Отвечать можно клавиатурой или мышкой.
          </p>
          <p className="hint">
            Всего 10 раундов. В каждом раунде стимулы показываются 1,5 секунды.
            После этого необходимо ответить на два вопроса в течение 5 секунд.
          </p>
          <button onClick={beginExercise} disabled={isStarting}>
            {isStarting ? "Подготовка..." : "Начать игру"}
          </button> 
          {startError && <p className="error">{startError}</p>}
        </section>
      )}
      {phase === "stimulus" && trial && (
        <section className="panel">
          <h2>Запомните увиденное</h2>
          <p className="hint">
            Одновременно обратите внимание на центральный объект и положение сигнала. 
          </p>
          <div className="stage">
            <div className={`peripheral ${trial.position}`}>
             <div className="stop-sign">
               STOP
             </div>
            </div>

            <div className="central">
              {trial.central === "car" ? "🚗" : "🚚"}
            </div>
          </div>
          <p className="hint">
            Предъявление стимулов
          </p>
        </section>
      )}

      {phase === "responding" && (
        <section className="panel">
          <h2>Выберите правильные ответы</h2>
           <p className="hint">
            Можно использовать клавиатуру или кнопки на экране.
           </p>
           <div className="answer-section">
            <h3>1. Какой объект был в центре?</h3>
            <div className="answer-buttons">
              <button
              onClick={() => submitCentral("car")}
              disabled={answers.central !== null}
              >
                <span className="key-label">A</span>
                🚗 Автомобиль
              </button>

              <button
              onClick={() => submitCentral("truck")}
              disabled={answers.central !== null}
              >
                <span className="key-label">S</span>
                🚚 Грузовик
              </button>
            </div>
            <p className="answer-status">
              {answers.central !== null
              ? "Ответ на центральную задачу принят"
              : "Ожидается ответ"}
            </p>
           </div>
           <div className="answer-section">
            <h3>2. Где находился дорожный знак?</h3>
            <div className="answer-buttons">
              <button
              onClick={() => submitPosition("left")}
              disabled={answers.position !== null}
              >
                <span className="key-label">←</span>
                Слева
              </button>
              <button
              onClick={() => submitPosition("right")}
              disabled={answers.position !== null}
              >
                <span className="key-label">→</span>
                Справа
              </button>
            </div>
            <p className="answer-status">
              {answers.position !== null
              ? "Ответ на периферическую задачу принят"
              : "Ожидается ответ"}
            </p>
           </div>
           <p className="hint">
            На ответ дается до 5 секунд.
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
              Периферическая задача:{" "}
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

            <p>
              Время реакции (периферическая задача):{" "}
              {lastResult.positionRT !== null
              ? `${Math.round(lastResult.positionRT)} мс`
              : "Нет ответа"}
            </p>
          </div>

          <div className="statistics">
            <p>Раунд: {results.length} из {TOTAL_ROUNDS}</p>
            <p>Полностью правильных раундов: {correctCount}</p>
          </div>
          <button onClick={startRound}>
            Следующий раунд
          </button>
        </section>
      )}

      {phase === "complete" && (
        <section className="panel">
          <h2>Тренировка завершена!</h2>
          <div className="statistics">
            <p>Всего раундов: {results.length}</p>
            <p>Оба ответа правильные: {correctCount}</p>
            <p>Правильные ответы на центральную задачу: {centralCorrectCount}</p>
            <p>Правильные ответы на периферическую задачу: {positionCorrectCount}</p>

            <p>
              Среднее время реакции (центральная задача): {" "}
              {averageCentralRT !== null 
              ? `${averageCentralRT} мс`
              : "Нет данных"}
            </p>
            <p>
              Среднее время реакции (периферическая задача):{" "}
              {averagePositionRT !== null
              ? `${averagePositionRT} мс`
            : "Нет данных"}
           </p>
          </div>
          <button
          onClick={() => {
            setResults([]);
            setTrial(null);
            setAnswers(emptyAnswers());
            answersRef.current = emptyAnswers();
            setPhase("idle");
          }}
          >
            Пройти еще раз
          </button>
        </section>
      )}
      {saveError && pendingRound && (
        <div className="save-error">
        <p>{saveError}</p>

        <button
            onClick={retrySaveRound}
            disabled={isSaving}
        >
            {isSaving ? "Сохранение..." : "Повторить сохранение"}
        </button>
        </div>
      )}
    </main>
   );
}
export default DoubleDecision;