import { useEffect, useState } from "react";

import Header from "./components/Header";
import HomePage from "./pages/HomePage";
import Dashboard from "./pages/Dashboard";
import DoubleDecision from "./games/double_decision/DoubleDecision";
import MemoryMatrix from "./games/memory_matrix/MemoryMatrix";
import FamiliarFaces from "./games/familiar_faces/FamiliarFaces";

import { abandonSession } from "./services/sessionService";
import "./App.css";
type Page = "home" | "dashboard";
type Exercise =
    | "double_decision"
    | "memory_matrix"
    | "familiar_faces";
function App() {
    const [currentPage, setCurrentPage] = useState<Page>("home");
    const [currentExercise, setCurrentExercise] =
        useState<Exercise | null>(null);
    // ID текущей активной сессии
    const [activeSessionId, setActiveSessionId] =
        useState<string | null>(null);
    // Предупреждение при обновлении страницы или закрытия вкладки 
    useEffect(() => {
      const handleBeforeUnload = (event: BeforeUnloadEvent) => {
        if (!activeSessionId) {
          return;
        }
        event.preventDefault();
         event.returnValue = "";
      };
      window.addEventListener("beforeunload", handleBeforeUnload);
      return () => {
        window.removeEventListener("beforeunload", handleBeforeUnload);
      };
    }, [activeSessionId]);
    // Страница, на которую пользователь хочет перейти
    const [pendingPage, setPendingPage] = useState<Page | null>(null);
    const [isAbandoning, setIsAbandoning] = useState(false);
    const [abandonError, setAbandonError] = useState("");
    // Переход на другую страницу
    const handleNavigate = (page: Page) => {
        if (activeSessionId) {
            setPendingPage(page);
            setAbandonError("");
            return;
        }
        setCurrentPage(page);
        setCurrentExercise(null);
    };
    // Подтверждение прерывания упражнения
    const handleConfirmLeave = async () => {
        if (!activeSessionId || pendingPage === null || isAbandoning) {
            return;
        }
        setIsAbandoning(true);
        setAbandonError("");
        try {
            await abandonSession(activeSessionId);
            setActiveSessionId(null);
            setCurrentPage(pendingPage);
            setCurrentExercise(null);
            setPendingPage(null);
        } catch (error) {
            console.error("Ошибка прерывания сессии:", error);
            setAbandonError(
                error instanceof Error
                    ? error.message
                    : "Не удалось прервать тренировку. Попробуйте ещё раз."
            );
        } finally {
            setIsAbandoning(false);
        }
    };
    // Отмена перехода
    const handleCancelLeave = () => {
        if (isAbandoning) return;
        setPendingPage(null);
        setAbandonError("");
    };
    // Запуск упражнения
    const handleStartExercise = (exercise: Exercise) => {
        setCurrentExercise(exercise);
    };
    // Передача ID сессии от упражнения в App
    const handleSessionChange = (sessionId: string | null) => {
        setActiveSessionId(sessionId);
    };
    const renderExercise = () => {
        switch (currentExercise) {
            case "double_decision":
                return (
                    <DoubleDecision
                        onSessionChange={handleSessionChange}
                    />
                );
            case "memory_matrix":
                return (
                    <MemoryMatrix
                        onSessionChange={handleSessionChange}
                    />
                );
            case "familiar_faces":
                return (
                    <FamiliarFaces
                        onSessionChange={handleSessionChange}
                    />
                );

            default:
                return null;
        }
    };
    return (
        <div className="app-container">
            <Header
                currentPage={currentPage}
                onNavigate={handleNavigate}
            />
            {currentExercise ? (
                renderExercise()
            ) : currentPage === "home" ? (
                <HomePage onStartExercise={handleStartExercise} />
            ) : (
                <Dashboard />
            )}
            {/* Предупреждение о прерывании упражнения */}
            {pendingPage !== null && (
                <div
                    role="presentation"
                    style={{
                        position: "fixed",
                        inset: 0,
                        zIndex: 10000,
                        backgroundColor: "rgba(0, 0, 0, 0.55)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "20px",
                    }}
                >
                    <section
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="leave-dialog-title"
                        style={{
                            width: "100%",
                            maxWidth: "440px",
                            padding: "28px",
                            borderRadius: "16px",
                            backgroundColor: "#ffffff",
                            color: "#333333",
                            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.2)",
                            textAlign: "center",
                        }}
                    >
                        <h2 id="leave-dialog-title">
                            Прервать тренировку?
                        </h2>
                        <p>
                            Текущая тренировка будет прервана.
                            Сохранённые результаты останутся в базе данных,
                            но продолжить упражнение с того же места
                            не получится.
                        </p>
                        {abandonError && (
                            <p
                                role="alert"
                                style={{
                                    color: "#c62828",
                                    marginTop: "12px",
                                }}
                            >
                                {abandonError}
                            </p>
                        )}
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "center",
                                gap: "12px",
                                flexWrap: "wrap",
                                marginTop: "24px",
                            }}
                        >
                            <button
                                onClick={handleCancelLeave}
                                disabled={isAbandoning}
                            >
                                Остаться
                            </button>
                            <button
                                onClick={handleConfirmLeave}
                                disabled={isAbandoning}
                            >
                                {isAbandoning
                                    ? "Прерывание..."
                                    : "Прервать и перейти"}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
}
export default App;
