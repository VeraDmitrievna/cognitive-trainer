import { useEffect, useState } from "react";
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from "recharts";
import {
    getOrCreateParticipant,
    getParticipantDashboard,
    getParticipantSessions,
    getMemorySessionStats,
    getAttentionSessionStats,
    getVisitorSessionStats,
    type VisitorStatsResponse,
    type AttentionStatsResponse,
    type DashboardStatsResponse,
    type SessionResponse,
    type MemoryStatsResponse,
} from "../services/sessionService";
import "./Dashboard.css";
const exerciseNames: Record<SessionResponse["exercise_type"], string> = {
    attention: "Double Decision",
    memory: "Memory Matrix",
    faces: "Familiar Faces",
};
const exerciseDescriptions: Record<SessionResponse["exercise_type"], string> = {
    attention: "Тренировка внимания",
    memory: "Тренировка зрительной памяти",
    faces: "Память на лица и информацию",
};
function formatDate(date: string | null): string {
    if (!date) return "Нет данных";
    return new Date(date).toLocaleString("ru-RU", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}
function formatDuration(seconds: number | null): string {
    if (seconds === null) return "Продолжительность неизвестна";
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes === 0) {
        return `${remainingSeconds} сек.`;
    }
    return `${minutes} мин. ${remainingSeconds} сек.`;
}
function Dashboard() {
    const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
    const [sessions, setSessions] = useState<SessionResponse[]>([]);
    const [recentSessionSummaries, setRecentSessionSummaries] = useState<Record<string,
            {
               firstLabel: string;
               firstValue: string;
               secondLabel: string;
               secondValue: string;
            }
        >
    >({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedSession, setSelectedSession] = useState<SessionResponse | null>(null);
    const [selectedExercise, setSelectedExercise] = useState<SessionResponse["exercise_type"] | null>(null);
    const [memoryStats, setMemoryStats] = useState<MemoryStatsResponse | null>(null);
    const [attentionStats, setAttentionStats] = useState<AttentionStatsResponse | null>(null);
    const [visitorStats, setVisitorStats] = useState<VisitorStatsResponse | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState<string | null>(null);
    const [attentionHistoryData, setAttentionHistoryData] = useState<Array<{
           date: string;
           centralAccuracy: number;
           peripheralAccuracy: number;
           centralRT: number | null;
           peripheralRT: number | null;
        }>
    >([]);
    const [memoryHistoryData, setMemoryHistoryData] = useState<Array<{
           date: string;
           accuracy: number;
           correct: number;
           incorrect: number;
           missed: number;
        }>
    >([]);
    const [facesHistoryData, setFacesHistoryData] = useState<Array<{
           date: string;
           nameAccuracy: number;
           orderAccuracy: number;
        }>
    >([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState<string | null>(null);
    useEffect(() => {
        let isActive = true;
        async function loadDashboard() {
            try {
                setLoading(true);
                setError(null);
                const participant = await getOrCreateParticipant();
                const [dashboardData, sessionsData] = await Promise.all([
                    getParticipantDashboard(participant.id),
                    getParticipantSessions(participant.id),
                ]);
                const recentSessions = sessionsData.slice(0, 5);
const summaries = await Promise.all(
    recentSessions.map(async (session) => {
        if (session.exercise_type === "attention") {
            const result = await getAttentionSessionStats(session.id);
            return {
                sessionId: session.id,
                firstLabel: "Точность центральных ответов",
                firstValue: `${(result.central_accuracy * 100).toFixed(1)}%`,
                secondLabel: "Точность периферических ответов",
                secondValue: `${(result.peripheral_accuracy * 100).toFixed(1)}%`,
            };
        }
        if (session.exercise_type === "memory") {
            const result = await getMemorySessionStats(session.id);
            return {
                sessionId: session.id,
                firstLabel: "Средняя точность",
                firstValue: `${(result.average_accuracy * 100).toFixed(1)}%`,
                secondLabel: "Правильно выбранных ячеек",
                secondValue: String(result.total_correct),
            };
        }
        if (session.exercise_type === "faces") {
            const result = await getVisitorSessionStats(session.id);
            return {
                sessionId: session.id,
                firstLabel: "Правильно запомнены имена",
                firstValue: `${(result.name_accuracy * 100).toFixed(1)}%`,
                secondLabel: "Правильно запомнены заказы",
                secondValue: `${(result.order_accuracy * 100).toFixed(1)}%`,
            };
        }
        return null;
    })
);
if (!isActive) return;
setRecentSessionSummaries(
    Object.fromEntries(
        summaries
            .filter((summary) => summary !== null)
            .map(({ sessionId, ...summary }) => [sessionId, summary])
    )
);
                if (!isActive) return;
                setStats(dashboardData);
                setSessions(sessionsData);
            } catch (err) {
                console.error("Ошибка загрузки личного кабинета:", err);
                if (isActive) {
                    setError(
                        "Не удалось загрузить данные. Попробуйте обновить страницу."
                    );
                }
            } finally {
                if (isActive) {
                    setLoading(false);
                }
            }
        }
        loadDashboard();
        return () => {
            isActive = false;
        };
    }, []);
    async function openExerciseHistory(
    exerciseType: SessionResponse["exercise_type"]
    ) {
    setSelectedExercise(exerciseType);
    setHistoryError(null);
    setAttentionHistoryData([]);
    setMemoryHistoryData([]);
    setFacesHistoryData([]);
    if (exerciseType === "memory") {
    try {
        setHistoryLoading(true);
        const memorySessions = sessions.filter(
            (session) => session.exercise_type === "memory"
        );
        const results = await Promise.all(
            memorySessions.map(async (session) => {
                const stats = await getMemorySessionStats(session.id);
                return {
                    session,
                    stats,
                };
            })
        );
        const chartData = results
            .sort(
                (a, b) =>
                    new Date(a.session.completed_at ?? a.session.started_at).getTime() -
                    new Date(b.session.completed_at ?? b.session.started_at).getTime()
            )
            .map(({ session, stats }) => ({
                date: formatDate(session.completed_at),
                accuracy: Number((stats.average_accuracy * 100).toFixed(1)),
                correct: stats.total_correct,
                incorrect: stats.total_incorrect,
                missed: stats.total_missed,
            }));
        setMemoryHistoryData(chartData);
    } catch (err) {
        console.error("Ошибка загрузки истории Memory Matrix:", err);
        setHistoryError("Не удалось загрузить динамику результатов.");
    } finally {
        setHistoryLoading(false);
    }
    return;
}
if (exerciseType === "faces") {
    try {
        setHistoryLoading(true);
        const facesSessions = sessions.filter(
            (session) => session.exercise_type === "faces"
        );
        const results = await Promise.all(
            facesSessions.map(async (session) => {
                const stats = await getVisitorSessionStats(session.id);
                return {
                    session,
                    stats,
                };
            })
        );
        const chartData = results
            .sort(
                (a, b) =>
                    new Date(a.session.completed_at ?? a.session.started_at).getTime() -
                    new Date(b.session.completed_at ?? b.session.started_at).getTime()
            )
            .map(({ session, stats }) => ({
                date: formatDate(session.completed_at),
                nameAccuracy: Number((stats.name_accuracy * 100).toFixed(1)),
                orderAccuracy: Number((stats.order_accuracy * 100).toFixed(1)),
            }));
        setFacesHistoryData(chartData);
    } catch (err) {
        console.error("Ошибка загрузки истории Familiar Faces:", err);
        setHistoryError("Не удалось загрузить динамику результатов.");
    } finally {
        setHistoryLoading(false);
    }
    return;
}
   if (exerciseType !== "attention") {
    return;
   }
    try {
        setHistoryLoading(true);
        const attentionSessions = sessions.filter(
            (session) => session.exercise_type === "attention"
        );
        const results = await Promise.all(
            attentionSessions.map(async (session) => {
                const stats = await getAttentionSessionStats(session.id);
                return {
                    session,
                    stats,
                };
            })
        );
        const chartData = results
            .sort(
                (a, b) =>
                    new Date(a.session.completed_at ?? a.session.started_at).getTime() -
                    new Date(b.session.completed_at ?? b.session.started_at).getTime()
            )
            .map(({ session, stats }) => ({
                date: formatDate(session.completed_at),
                centralAccuracy: Number((stats.central_accuracy * 100).toFixed(1)),
                peripheralAccuracy: Number((stats.peripheral_accuracy * 100).toFixed(1)),
                centralRT: stats.average_central_rt,
                peripheralRT: stats.average_position_rt,
            }));

        setAttentionHistoryData(chartData);
    } catch (err) {
        console.error("Ошибка загрузки истории Double Decision:", err);
        setHistoryError("Не удалось загрузить динамику результатов.");
    } finally {
        setHistoryLoading(false);
    }
 }
    async function openSessionDetails(session: SessionResponse) {
    try {
        setSelectedSession(session);
        setMemoryStats(null);
        setAttentionStats(null);
        setVisitorStats(null);
        setDetailError(null);
        setDetailLoading(true);
        if (session.exercise_type === "memory") {
            const result = await getMemorySessionStats(session.id);
            setMemoryStats(result);
        } else if (session.exercise_type === "attention") {
            const result = await getAttentionSessionStats(session.id);
            setAttentionStats(result);
        } else if (session.exercise_type === "faces") {
            const result = await getVisitorSessionStats(session.id);
            setVisitorStats(result);
        }
    } catch (err) {
        console.error("Ошибка загрузки результатов:", err);
        setDetailError(
            "Не удалось загрузить результаты занятия."
        );
    } finally {
        setDetailLoading(false);
    }
}
if (selectedSession) {
    return (
        <main className="dashboard">
            <button
                type="button"
                onClick={() => {
                    setSelectedSession(null);
                    setMemoryStats(null);
                    setAttentionStats(null);
                    setVisitorStats(null);
                    setDetailError(null);
                }}
            >
                ← Назад
            </button>

            <section className="dashboard-heading">
                <h1>
                  {selectedSession.exercise_type === "attention"
                  ? "Результаты Double Decision"
                  : selectedSession.exercise_type === "memory"
                  ? "Результаты Memory Matrix"
                  : "Результаты Familiar Faces"}
                </h1>
                <p>
                    Дата занятия: {formatDate(selectedSession.completed_at)}
                </p>
                <p>
                    Продолжительность:{" "}
                    {formatDuration(selectedSession.duration_seconds)}
                </p>
            </section>

            {detailLoading && (
                <p className="dashboard-message">
                    Загружаем результаты...
                </p>
            )}

            {detailError && (
                <p className="dashboard-error">{detailError}</p>
            )}

            {memoryStats && (
                <section className="dashboard-statistics">
                    <h2>Результаты занятия</h2>

                    <div className="statistics-grid">
                        <article className="statistic-card">
                            <span className="statistic-value">
                                {memoryStats.total_rounds} из 8
                            </span>
                            <span className="statistic-label">
                                Пройдено раундов
                            </span>
                        </article>

                        <article className="statistic-card">
                            <span className="statistic-value">
                                {memoryStats.average_accuracy.toLocaleString(
                                    "ru-RU",
                                    { style: "percent", maximumFractionDigits: 1 }
                                )}
                            </span>
                            <span className="statistic-label">
                                Средняя точность
                            </span>
                        </article>
                        <article className="statistic-card">
                            <span className="statistic-value">
                                {memoryStats.total_correct}
                            </span>
                            <span className="statistic-label">
                                Правильно найдено ячеек
                            </span>
                        </article>

                        <article className="statistic-card">
                            <span className="statistic-value">
                                {memoryStats.total_incorrect}
                            </span>
                            <span className="statistic-label">
                                Ошибочно выбранных ячеек
                            </span>
                        </article>

                        <article className="statistic-card">
                            <span className="statistic-value">
                                {memoryStats.total_missed}
                            </span>
                            <span className="statistic-label">
                                Пропущено ячеек
                            </span>
                        </article>
                    </div>
                </section>
            )}
            {attentionStats && (
    <section className="dashboard-statistics">
        <h2>Результаты занятия</h2>

        <div className="statistics-grid">
            <article className="statistic-card">
                <span className="statistic-value">
                    {attentionStats.total_trials}
                </span>
                <span className="statistic-label">
                    Всего попыток
                </span>
            </article>

            <article className="statistic-card">
                <span className="statistic-value">
                    {attentionStats.central_correct} из {attentionStats.total_trials}
                </span>
                <span className="statistic-label">
                    Правильные центральные ответы
                </span>
            </article>

            <article className="statistic-card">
                <span className="statistic-value">
                    {(attentionStats.central_accuracy * 100).toLocaleString("ru-RU")}%
                </span>
                <span className="statistic-label">
                    Точность центральных ответов
                </span>
            </article>

            <article className="statistic-card">
                <span className="statistic-value">
                    {attentionStats.peripheral_correct} из {attentionStats.total_trials}
                </span>
                <span className="statistic-label">
                    Правильные периферические ответы
                </span>
            </article>

            <article className="statistic-card">
                <span className="statistic-value">
                    {(attentionStats.peripheral_accuracy * 100).toLocaleString("ru-RU")}%
                </span>
                <span className="statistic-label">
                    Точность периферических ответов
                </span>
            </article>

            <article className="statistic-card">
                <span className="statistic-value">
                    {attentionStats.average_central_rt !== null
                        ? `${attentionStats.average_central_rt.toLocaleString("ru-RU")} мс`
                        : "Нет данных"}
                </span>
                <span className="statistic-label">
                    Среднее время центральной реакции
                </span>
            </article>

            <article className="statistic-card">
                <span className="statistic-value">
                    {attentionStats.average_position_rt !== null
                        ? `${attentionStats.average_position_rt.toLocaleString("ru-RU")} мс`
                        : "Нет данных"}
                </span>
                <span className="statistic-label">
                    Среднее время реакции на положение
                </span>
            </article>
        </div>
    </section>
)}
{visitorStats && (
    <section className="dashboard-statistics">
        <h2>Результаты занятия</h2>

        <div className="statistics-grid">
            <article className="statistic-card">
                <span className="statistic-value">
                    {visitorStats.total_visitors}
                </span>
                <span className="statistic-label">
                    Всего посетителей
                </span>
            </article>

            <article className="statistic-card">
                <span className="statistic-value">
                    {visitorStats.name_correct_count} из {visitorStats.total_visitors}
                </span>
                <span className="statistic-label">
                    Правильно запомненные имена
                </span>
            </article>

            <article className="statistic-card">
                <span className="statistic-value">
                    {(visitorStats.name_accuracy * 100).toLocaleString("ru-RU", {
                        maximumFractionDigits: 1
                    })}%
                </span>
                <span className="statistic-label">
                    Точность запоминания имён
                </span>
            </article>

            <article className="statistic-card">
                <span className="statistic-value">
                    {visitorStats.order_correct_count} из {visitorStats.total_visitors}
                </span>
                <span className="statistic-label">
                    Правильно запомненные заказы
                </span>
            </article>

            <article className="statistic-card">
                <span className="statistic-value">
                    {(visitorStats.order_accuracy * 100).toLocaleString("ru-RU", {
                        maximumFractionDigits: 1
                    })}%
                </span>
                <span className="statistic-label">
                    Точность запоминания заказов
                </span>
            </article>

            <article className="statistic-card">
                <span className="statistic-value">
                    {visitorStats.average_name_response_time_ms !== null
                        ? `${Math.round(visitorStats.average_name_response_time_ms).toLocaleString("ru-RU")} мс`
                        : "Нет данных"}
                </span>
                <span className="statistic-label">
                    Среднее время ответа при выборе имени
                </span>
            </article>

            <article className="statistic-card">
                <span className="statistic-value">
                    {visitorStats.average_order_response_time_ms !== null
                        ? `${Math.round(visitorStats.average_order_response_time_ms).toLocaleString("ru-RU")} мс`
                        : "Нет данных"}
                </span>
                <span className="statistic-label">
                    Среднее время ответа при выборе заказа
                </span>
            </article>
        </div>
    </section>
)}
        </main>
    );
}
    if (selectedExercise) {
        const exerciseSessions = sessions.filter(
            (session) => session.exercise_type === selectedExercise
        );
        const exerciseTitles = {
            attention: "Double Decision",
            memory: "Memory Matrix",
            faces: "Familiar Faces",
        };
        return (
            <main className="dashboard">
                <button
                  type="button"
                  onClick={() => setSelectedExercise(null)}
                >
                    ← Назад
                </button>
                <section className="dashboard-heading">
                    <h1>История: {exerciseTitles[selectedExercise]}</h1>
                    <p>Все завершенные занятия по выбранному упражнению.</p>
                </section>
                <section className="dashboard-statistics">
                    <h2>История занятий</h2>
                    {selectedExercise === "attention" && (
                       <div className="history-chart">
                          <h3>Динамика точности ответов</h3>
                              {historyLoading ? (
                          <p>Загружаем данные графика...</p>
                               ) : historyError ? (
                               <p>{historyError}</p>
                               ) : attentionHistoryData.length === 0 ? (
                               <p>Пока недостаточно данных для построения графика.</p>
                               ) : (
                               <ResponsiveContainer width="100%" height={320}>
                               <LineChart data={attentionHistoryData}>
                               <CartesianGrid strokeDasharray="3 3" />
                               <XAxis dataKey="date" />
                               <YAxis
                                  domain={[0, 100]}
                                  tickFormatter={(value) => `${value}%`}
                                />
                               <Tooltip formatter={(value) => `${value}%`} />
                               <Legend />
                               <Line
                                  type="linear"
                                  dataKey="centralAccuracy"
                                  name="Центральные ответы"
                                  stroke="#35646B"
                                  strokeWidth={3}
                                />
                               <Line
                                  type="linear"
                                  dataKey="peripheralAccuracy"
                                  name="Периферические ответы"
                                  stroke="#D49A62"
                                  strokeWidth={3}
                                />
                                </LineChart>
                                </ResponsiveContainer>
                            )}
                       </div>
                    )}
    {selectedExercise === "attention" && (
    <div className="history-chart">
        <h3>Динамика времени реакции</h3>
        {historyLoading ? (
            <p>Загружаем данные графика...</p>
        ) : historyError ? (
            <p>{historyError}</p>
        ) : attentionHistoryData.length === 0 ? (
            <p>Пока недостаточно данных для построения графика.</p>
        ) : (
            <ResponsiveContainer width="100%" height={320}>
                <LineChart data={attentionHistoryData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis
                        domain={["auto", "auto"]}
                        tickFormatter={(value) => `${value} мс`}
                    />
                    <Tooltip
                        formatter={(value) =>
                            value !== null && value !== undefined
                                ? `${value} мс`
                                : "Нет данных"
                        }
                    />
                    <Legend />
                    <Line
                        type="linear"
                        dataKey="centralRT"
                        name="Центральные ответы"
                        stroke="#35646B"
                        strokeWidth={3}
                        connectNulls={false}
                    />
                    <Line
                        type="linear"
                        dataKey="peripheralRT"
                        name="Периферические ответы"
                        stroke="#D49A62"
                        strokeWidth={3}
                        connectNulls={false}
                    />
                </LineChart>
            </ResponsiveContainer>
        )}
    </div>
)}
{selectedExercise === "memory" && (
    <div className="history-chart">
        <h3>Динамика точности выполнения</h3>
        {historyLoading ? (
            <p>Загружаем данные графика...</p>
        ) : historyError ? (
            <p>{historyError}</p>
        ) : memoryHistoryData.length === 0 ? (
            <p>Пока нет данных для построения графика.</p>
        ) : (
            <ResponsiveContainer width="100%" height={320}>
                <LineChart data={memoryHistoryData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis
                        domain={[0, 100]}
                        tickFormatter={(value) => `${value}%`}
                    />
                    <Tooltip
                        formatter={(value) => `${value}%`}
                    />
                    <Legend />
                    <Line
                        type="linear"
                        dataKey="accuracy"
                        name="Средняя точность"
                        stroke="#35646B"
                        strokeWidth={3}
                    />
                </LineChart>
            </ResponsiveContainer>
        )}
    </div>
)}
{selectedExercise === "memory" && (
    <div className="history-chart">
        <h3>Динамика результатов по ячейкам</h3>

        {historyLoading ? (
            <p>Загружаем данные графика...</p>
        ) : historyError ? (
            <p>{historyError}</p>
        ) : memoryHistoryData.length === 0 ? (
            <p>Пока нет данных для построения графика.</p>
        ) : (
            <ResponsiveContainer width="100%" height={320}>
                <LineChart data={memoryHistoryData}>
                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis dataKey="date" />

                    <YAxis allowDecimals={false} />

                    <Tooltip />

                    <Legend />

                    <Line
                        type="linear"
                        dataKey="correct"
                        name="Правильно"
                        stroke="#35646B"
                        strokeWidth={3}
                    />

                    <Line
                        type="linear"
                        dataKey="incorrect"
                        name="Ошибочно"
                        stroke="#D49A62"
                        strokeWidth={3}
                    />

                    <Line
                        type="linear"
                        dataKey="missed"
                        name="Пропущено"
                        stroke="#A66B6B"
                        strokeWidth={3}
                    />
                </LineChart>
            </ResponsiveContainer>
        )}
    </div>
)}
{selectedExercise === "faces" && (
    <div className="history-chart">
        <h3>Динамика запоминания имён</h3>
        {historyLoading ? (
            <p>Загружаем данные графика...</p>
        ) : historyError ? (
            <p>{historyError}</p>
        ) : facesHistoryData.length === 0 ? (
            <p>Пока нет данных для построения графика.</p>
        ) : (
            <ResponsiveContainer width="100%" height={320}>
                <LineChart data={facesHistoryData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis
                        domain={[0, 100]}
                        tickFormatter={(value) => `${value}%`}
                    />
                    <Tooltip
                        formatter={(value) => `${value}%`}
                    />
                    <Legend />
                    <Line
                        type="linear"
                        dataKey="nameAccuracy"
                        name="Правильность имён"
                        stroke="#35646B"
                        strokeWidth={3}
                    />
                </LineChart>
            </ResponsiveContainer>
        )}
    </div>
)}
{selectedExercise === "faces" && (
    <div className="history-chart">
        <h3>Динамика запоминания заказов</h3>
        {historyLoading ? (
            <p>Загружаем данные графика...</p>
        ) : historyError ? (
            <p>{historyError}</p>
        ) : facesHistoryData.length === 0 ? (
            <p>Пока нет данных для построения графика.</p>
        ) : (
            <ResponsiveContainer width="100%" height={320}>
                <LineChart data={facesHistoryData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis
                        domain={[0, 100]}
                        tickFormatter={(value) => `${value}%`}
                    />
                    <Tooltip
                        formatter={(value) => `${value}%`}
                    />
                    <Legend />
                    <Line
                        type="linear"
                        dataKey="orderAccuracy"
                        name="Правильность заказов"
                        stroke="#D49A62"
                        strokeWidth={3}
                    />
                </LineChart>
            </ResponsiveContainer>
        )}
    </div>
)}
                    {exerciseSessions.length === 0 ? (
                        <p className="dashboard-message">
                            Пока нет завершенных занятий.
                        </p>
                    ) : (
                        <div className="session-list">
                            {exerciseSessions.map((session) => (
                                <article
                                className="session-card"
                                key={session.id}
                                >
                                    <div>
                                        <h3>{exerciseTitles[selectedExercise]}</h3>
                                        <p>
                                            Дата: {formatDate(session.completed_at)}
                                        </p>
                                        <p>
                                            Продолжительность:{" "}
                                            {formatDuration(session.duration_seconds)}
                                        </p>
                                    </div>
                                    <button
                                    type="button"
                                    onClick={() => openSessionDetails(session)}
                                    >
                                        Посмотреть результаты
                                    </button>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        );
    }
    if (loading) {
        return (
            <main className="dashboard">
                <p className="dashboard-message">
                    Загружаем Ваши результаты...
                </p>
            </main>
        );
    }
    if (error || !stats) {
        return (
            <main className="dashboard">
                <h1>Личный кабинет</h1>
                <p className="dashboard-error">{error}</p>
            </main>
        );
    }
    return (
        <main className="dashboard">
            <section className="dashboard-heading">
                <h1>Личный кабинет</h1>
                <p>
                    Здесь Вы можете посмотреть историю занятий
                    и результаты тренировок.
                </p>
            </section>
            <section className="dashboard-statistics">
                <h2>Общая статистика</h2>
                <div className="statistics-grid">
                    <article className="statistic-card">
                        <span className="statistic-value">
                            {stats.total_completed_sessions}
                        </span>
                        <span className="statistic-label">
                            Завершённых занятий
                        </span>
                    </article>
                    <article className="statistic-card">
                        <span className="statistic-value">
                            {formatDate(stats.last_session_at)}
                        </span>
                        <span className="statistic-label">
                            Последнее занятие
                        </span>
                    </article>
                </div>
            </section>
            <section className="dashboard-exercises">
                <h2>Мои упражнения</h2>
                <div className="exercise-statistics">
                    <article className="exercise-statistic-card"
                    onClick={() => openExerciseHistory("attention")}>
                        <div>
                            <h3>Double Decision</h3>
                            <p>{exerciseDescriptions.attention}</p>
                        </div>
                        <span className="exercise-count">
                            {stats.attention_sessions}
                        </span>
                    </article>
                    <article className="exercise-statistic-card"
                    onClick={() => openExerciseHistory("memory")}>
                        <div>
                            <h3>Memory Matrix</h3>
                            <p>{exerciseDescriptions.memory}</p>
                        </div>
                        <span className="exercise-count">
                            {stats.memory_sessions}
                        </span>
                    </article>
                    <article className="exercise-statistic-card"
                    onClick={() => openExerciseHistory("faces")}>
                        <div>
                            <h3>Familiar Faces</h3>
                            <p>{exerciseDescriptions.faces}</p>
                        </div>
                        <span className="exercise-count">
                            {stats.faces_sessions}
                        </span>
                    </article>
                </div>
            </section>
            <section className="dashboard-history">
                <h2>Последние занятия</h2>
                {sessions.length === 0 ? (
                    <p className="dashboard-empty">
                        У Вас пока нет завершённых занятий.
                        Начните тренировку, и здесь появится Ваша история.
                    </p>
                ) : (
                    <div className="session-list">
                        {sessions.slice(0, 5).map((session) => (
                            <article
                                className="session-card"
                                key={session.id}
                            >
                                <div className="session-info">
                                    <h3>
                                        {exerciseNames[session.exercise_type]}
                                    </h3>
                                    <p>
                                        {formatDate(session.completed_at)}
                                    </p>
                                    <p>
                                        {formatDuration(session.duration_seconds)}
                                    </p>
                                    {recentSessionSummaries[session.id] && (
                                       <div className="session-summary">
                                          <p>
                                            {recentSessionSummaries[session.id].firstLabel}:{" "}
                                              <strong>
                                                 {recentSessionSummaries[session.id].firstValue}
                                              </strong>
                                          </p>
                                          <p>
                                             {recentSessionSummaries[session.id].secondLabel}:{" "}
                                               <strong>
                                                  {recentSessionSummaries[session.id].secondValue}
                                               </strong>
                                          </p>
                                     </div>
                                    )}
                                    {(session.exercise_type === "memory" ||
                                       session.exercise_type === "attention" ||
                                       session.exercise_type === "faces") && (
                                    <button
                                        type="button"
                                        className="session-details-button"
                                        onClick={() => openSessionDetails(session)}
                                    >
                                    Посмотреть результаты
                                    </button>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}
export default Dashboard;
