# Когнитивный тренажёр

MVP веб-приложения для тренировки когнитивных функций.

## Упражнения

1. **Внимание на дороге (Double Decision)** — тренировка распределения внимания и скорости реакции.
2. **Запомни расположение (Memory Matrix)** — тренировка зрительно-пространственной памяти.
3. **Знакомые лица (Familiar Faces)** — запоминание лиц, имён и заказов.

## Технологии

- Frontend: React, TypeScript, Vite.
- Backend: Python, FastAPI, SQLAlchemy.
- База данных: PostgreSQL.

## Требования

Для запуска необходимы:
- Node.js
- Python
- PostgreSQL

## Установка и запуск

### 1. Скачать проект

```bash
git clone ССЫЛКА_НА_GITHUB
cd cognitive-trainer
```

### 2. Настроить базу данных

Создать PostgreSQL-базу `familiar_faces_db`.

Создать файл `server/.env` по образцу `server/.env.example` и указать свои параметры подключения.

### 3. Установить Python-зависимости

Из корневой папки проекта:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r server/requirements.txt
```

### 4. Создать таблицы и загрузить начальные данные

```powershell
.\.venv\Scripts\python.exe create_tables.py
```

Затем импортировать `familiar_faces_seed.sql` в базу `familiar_faces_db`.

### 5. Запустить Backend

```powershell
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

API: http://127.0.0.1:8000

Документация API: http://127.0.0.1:8000/docs

### 6. Запустить Frontend

Открыть второй терминал в папке проекта:

```bash
npm install
npm run dev
```

Приложение: http://localhost:5173

## Важно

- Backend и Frontend должны работать одновременно.
- PostgreSQL должен быть запущен.
- Файл `server/.env` содержит пароли и не должен публиковаться.
- Файл `familiar_faces_seed.sql` передаётся отдельно от GitHub-репозитория.
- Изображения упражнения «Знакомые лица» находятся в `public/images/familiar-faces`.
