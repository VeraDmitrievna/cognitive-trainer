
from database import engine, Base
import models

print("Создаём таблицы базы данных...")

Base.metadata.create_all(bind=engine)

print("Все таблицы успешно созданы!")
