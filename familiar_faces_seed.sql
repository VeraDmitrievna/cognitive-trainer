--
-- PostgreSQL database dump
--

\restrict ITrHnxiCJIrpx8PRWshFcnhKWU6bj3JVzhU3aTDKhAcYELUWEYTUqyahcQ7OgQk

-- Dumped from database version 18.7
-- Dumped by pg_dump version 18.7

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: familiar_faces; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (1, '/images/familiar-faces/face_001.png', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (2, '/images/familiar-faces/face_002.png', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (3, '/images/familiar-faces/face_003.png', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (4, '/images/familiar-faces/face_004.png', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (5, '/images/familiar-faces/face_005.png', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (6, '/images/familiar-faces/face_006.png', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (7, '/images/familiar-faces/face_007.png', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (8, '/images/familiar-faces/face_008.png', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (9, '/images/familiar-faces/face_009.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (10, '/images/familiar-faces/face_010.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (11, '/images/familiar-faces/face_011.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (12, '/images/familiar-faces/face_012.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (13, '/images/familiar-faces/face_013.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (14, '/images/familiar-faces/face_014.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (15, '/images/familiar-faces/face_015.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (16, '/images/familiar-faces/face_016.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (17, '/images/familiar-faces/face_017.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (18, '/images/familiar-faces/face_018.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (19, '/images/familiar-faces/face_019.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (20, '/images/familiar-faces/face_020.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (21, '/images/familiar-faces/face_021.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (22, '/images/familiar-faces/face_022.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (23, '/images/familiar-faces/face_023.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (24, '/images/familiar-faces/face_024.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (25, '/images/familiar-faces/face_025.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (26, '/images/familiar-faces/face_026.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (27, '/images/familiar-faces/face_027.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (28, '/images/familiar-faces/face_028.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (29, '/images/familiar-faces/face_029.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (30, '/images/familiar-faces/face_030.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (31, '/images/familiar-faces/face_031.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (32, '/images/familiar-faces/face_032.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (33, '/images/familiar-faces/face_033.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (34, '/images/familiar-faces/face_034.jpg', true);
INSERT INTO public.familiar_faces (id, image_path, is_active) VALUES (35, '/images/familiar-faces/face_035.jpeg', true);


--
-- Data for Name: familiar_names; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (1, 'Александр', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (2, 'Иван', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (3, 'Михаил', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (4, 'Дмитрий', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (5, 'Сергей', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (6, 'Андрей', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (7, 'Алексей', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (8, 'Максим', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (9, 'Артём', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (10, 'Кирилл', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (11, 'Егор', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (12, 'Никита', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (13, 'Роман', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (14, 'Павел', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (15, 'Денис', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (16, 'Антон', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (17, 'Илья', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (18, 'Матвей', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (19, 'Тимофей', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (20, 'Владислав', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (21, 'Владимир', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (22, 'Николай', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (23, 'Константин', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (24, 'Виктор', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (25, 'Евгений', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (26, 'Глеб', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (27, 'Фёдор', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (28, 'Ярослав', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (29, 'Даниил', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (30, 'Арсений', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (31, 'Степан', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (32, 'Борис', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (33, 'Олег', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (34, 'Валерий', true);
INSERT INTO public.familiar_names (id, person_name, is_active) VALUES (35, 'Руслан', true);


--
-- Data for Name: familiar_orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (1, 'Кофе с круассаном', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (2, 'Чёрный чай с эклером', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (3, 'Морс и овощной салат', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (4, 'Капучино с чизкейком', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (5, 'Зелёный чай с бутербродом', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (6, 'Апельсиновый сок и сырники', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (7, 'Какао с печеньем', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (8, 'Латте с яблочным пирогом', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (9, 'Компот и блинчики', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (10, 'Чёрный чай с шоколадным кексом', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (11, 'Кофе с творожной запеканкой', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (12, 'Ягодный морс с сэндвичем', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (13, 'Какао с ватрушкой', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (14, 'Зелёный чай с овсяным печеньем', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (15, 'Апельсиновый сок с омлетом', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (16, 'Американо с пончиком', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (17, 'Клубничный коктейль с сырниками', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (18, 'Чай с лимоном и пирожком', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (19, 'Морс с куриным салатом', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (20, 'Капучино с маффином', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (21, 'Кисель с запеканкой', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (22, 'Кофе с бутербродом', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (23, 'Чёрный чай с бубликом', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (24, 'Яблочный сок с творожником', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (25, 'Латте с овсяным печеньем', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (26, 'Компот с ватрушкой', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (27, 'Какао с блинчиками', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (28, 'Зелёный чай с сырным пирогом', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (29, 'Морс с фруктовым салатом', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (30, 'Американо с круассаном', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (31, 'Чай с мёдом и пряником', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (32, 'Клубничный морс с пирожком', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (33, 'Капучино с творожной запеканкой', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (34, 'Апельсиновый сок с сэндвичем', true);
INSERT INTO public.familiar_orders (id, order_description, is_active) VALUES (35, 'Чёрный чай с ватрушкой', true);


--
-- Name: familiar_faces_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.familiar_faces_id_seq', 35, true);


--
-- Name: familiar_names_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.familiar_names_id_seq', 35, true);


--
-- Name: familiar_orders_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.familiar_orders_id_seq', 35, true);


--
-- PostgreSQL database dump complete
--

\unrestrict ITrHnxiCJIrpx8PRWshFcnhKWU6bj3JVzhU3aTDKhAcYELUWEYTUqyahcQ7OgQk

