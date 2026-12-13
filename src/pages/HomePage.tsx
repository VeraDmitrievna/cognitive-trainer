import "./HomePage.css";
import ExerciseCard from "../components/ExerciseCard";
type ExerciseId = 
  | "double_decision"
  | "memory_matrix"
  | "familiar_faces";
type HomePageProps = { 
    onStartExercise: (exercise: ExerciseId) => void;
};
function HomePage({ onStartExercise }: HomePageProps) {
    return (
        <main className="home-page">
            <section className="welcome-section">
                <h1>Добро пожаловать!</h1>
                <p>
                    Выберите упражнение и начните тренировку.
                    Занимайтесь в удобном для Вас темпе.
                </p>
            </section>
            <section className="exercise-section">
                <div className="exercise-grid">
                    <ExerciseCard
                    title="Внимание на дороге"
                    description="Тренировка внимания и скорости обработки информации."
                    color="green"
                    illustration="road"
                    onStart={() => onStartExercise("double_decision")}
                    />
                    <ExerciseCard 
                    title="Запомни расположение"
                    description="Тренировка зрительно-пространственной памяти."
                    color="blue"
                    illustration="memory"
                    onStart={() => onStartExercise("memory_matrix")}
                    />
                    <ExerciseCard
                    title="Знакомые лица"
                    description="Тренировка зрительной памяти на лица, имена и заказы."
                    color="peach"
                    illustration="faces"
                    onStart={() => onStartExercise("familiar_faces")}
                    />
                </div>
            </section>
            <section className="last-training-section">
                <h2>Последняя тренировка</h2>
                <div className="last-training-card">
                    <p className="last-training-title">
                        Знакомые лица - завершена
                    </p>
                    <p className="last-training-description">
                        Вы можете продолжить занятия с любого упражнения.
                    </p>
                </div>
            </section>
        </main>
    );
}
export default HomePage;