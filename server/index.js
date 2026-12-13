const express = require("express");
const cors = require("cors");
require("dotenv").config();
const pool = require("./db");
const app = express();
const PORT = process.env.PORT || 5000;
//Подключение необходимых настроек
app.use(cors());
app.use(express.json());
//Проверочный маршрут 
app.get("/", (req, res) => {
    res.send("Cognitive Trainer API работает!");
});
//Проверка подключения к PostgreSQL
app.get("/db-test", async (req, res) => {
    try {
        const result = await pool.query("SELECT current_database()");
        res.send(`Подклчение успешно! База данных: ${result.rows[0].current_database}`);
    } catch (error) {
        console.error("Ошибка подключения к БД:", error);
        res.status(500).json ({
            message: error.message,
            code: error.code
        });
    }
});
//Получение случайного задания для упражнения "Знакомые лица"
app.get("/api/familiar-faces/task", async (req, res) => {
    try {
        //Выбираем 3 случайных портрета
        const facesResult = await pool.query(`
            SELECT id, image_path
            FROM familiar_faces
            WHERE is_active = TRUE
            ORDER BY RANDOM()
            LIMIT 3
            `);
        //Выбираем 3 случайных имени 
        const namesResult = await pool.query(`
            SELECT id, person_name 
            FROM familiar_names
            WHERE is_active = TRUE
            ORDER BY RANDOM()
            LIMIT 3
            `);
        //Выбираем 3 случайных заказа
        const ordersResult = await pool.query(`
            SELECT id, order_description
            FROM familiar_orders
            WHERE is_active = TRUE
            ORDER BY RANDOM()
            LIMIT 3
            `);
        //проверяем достаточно ли данных для задания 
        if (
            facesResult.rows.length !== 3 ||
            namesResult.rows.length !== 3 ||
            ordersResult.rows.length !== 3
        ) {
            return res.status(400).json({
                message: "Недостаточо данных для формирования задания"
            });
        }
        //Независимо перемешиваем имена и заказы
        const shuffle = (array) => {
            const result = [...array];
            for (let i = result.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [result[i], result[j]] = [result[j], result[i]];
            }
            return result;
        };
        const shuffledNames = shuffle(namesResult.rows);
        const shuffledOrders = shuffle(ordersResult.rows);
        //Формируем три персонажа 
        const task = facesResult.rows.map((face, index) => ({
            faceId: face.id,
            imagePath: face.image_path,
            nameId: shuffledNames[index].id,
            name: shuffledNames[index].person_name,
            orderId: shuffledOrders[index].id,
            order: shuffledOrders[index].order_description
        }));
        res.json(task);
    } catch (error) {
        console.error("Ошибка формирования задания:", error);
        res.status(500).json({
            message:"Не удалось сформировать задание"
        });
    }
});
//Запускаем сервер 
app.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
});