import { useState } from "react";

import Header from "./components/Header";
import HomePage from "./pages/HomePage";

import DoubleDecision from "./games/double_decision/DoubleDecision";
import MemoryMatrix from "./games/memory_matrix/MemoryMatrix";
import FamiliarFaces from "./games/familiar_faces/FamiliarFaces";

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
  const handleNavigate = (page: Page) => {
    setCurrentPage(page);
    setCurrentExercise(null);
  };
  const handleStartExercise = (exercise: Exercise) => {
    setCurrentExercise(exercise);
  };
  const renderExercise = () => {
    switch (currentExercise) {
      case "double_decision":
        return <DoubleDecision />;
      case "memory_matrix":
        return <MemoryMatrix />;
      case "familiar_faces":
        return <FamiliarFaces />
      default: 
      return null;
    }
  };
  return (
    <div className="app-container">
      <Header
        currentPage={
          currentPage === "dashboard" ? "dashboard" : "home"
        }
        onNavigate={handleNavigate}
        />
        {currentExercise ? (
          renderExercise()
        ) : currentPage === "home" ? (
          <HomePage onStartExercise={handleStartExercise} />
        ) : (
          <main className="dashboard-placeholder">
            <h1>Личный кабинет</h1>
            <p>Здесь будут отображаться результаты Ваших занятий.</p>
          </main>
        )}
    </div>
  );
}
export default App;