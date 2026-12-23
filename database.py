
import os

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv("server/.env")


class Base(DeclarativeBase):
    """Базовый класс для всех моделей базы данных."""
    pass


db_user = os.getenv("DB_USER")
db_password = os.getenv("DB_PASSWORD")
db_host = os.getenv("DB_HOST")
db_port = os.getenv("DB_PORT")
db_name = os.getenv("DB_NAME")

required_settings = {
    "DB_USER": db_user,
    "DB_PASSWORD": db_password,
    "DB_HOST": db_host,
    "DB_PORT": db_port,
    "DB_NAME": db_name,
}

missing = [
    name for name, value in required_settings.items()
    if not value
]

if missing:
    raise RuntimeError(
        f"Не заполнены настройки подключения: {', '.join(missing)}"
    )

database_url = URL.create(
    drivername="postgresql+psycopg",
    username=db_user,
    password=db_password,
    host=db_host,
    port=int(db_port),
    database=db_name,
)

db_sslmode = os.getenv("DB_SSLMODE")

engine = create_engine(
    database_url,
    pool_pre_ping=True,
    connect_args={"sslmode": db_sslmode} if db_sslmode else {},
)
# Фабрика подключений к базе данных
SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False
)


# Зависимость для получения подключения в API
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def test_connection():
    """Проверяет подключение к PostgreSQL."""

    with engine.connect() as connection:
        result = connection.execute(text("SELECT version()"))

        print("Подключение к PostgreSQL успешно!")
        print(result.scalar())


if __name__ == "__main__":
    test_connection()
