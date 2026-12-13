import "./Header.css";
type HeaderProps={
    currentPage: "home" | "dashboard";
    onNavigate: (page: "home" | "dashboard") => void;
};
function Header ({ currentPage, onNavigate }: HeaderProps) {
    return (
        <header className="header">
            <div className="header-container">
                <div className="header-logo">
                    Когнитивный тренажёр
                </div>
                <nav className="header-navigation">
                    <button
                    className={`header-link ${
                        currentPage === "home" ? "active" : ""
                    }`}
                    onClick={() => onNavigate("home")}
                    >
                        Главная
                    </button>
                    <button
                    className={`header-link ${
                        currentPage === "dashboard" ? "active" : ""
                    }`}
                    onClick={() => onNavigate("dashboard")}
                    >
                        Личный кабинет
                    </button>
                </nav>
            </div>
        </header>
    );
}
export default Header;