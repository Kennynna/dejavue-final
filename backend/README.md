# Dejavue API

NestJS + PostgreSQL. Перенесены принципы grozzapchasti: публичная витрина,
закрытые изменения через JWT, bcrypt, лимит входов, фото на диске с проверкой
содержимого и обработкой в WebP. Предварительная Prisma Next заменена на `pg`
и версионируемые SQL-миграции. Базы двух проектов независимы.

## Локальный запуск

Из корня: `npm install`. Скопируйте `backend/.env.example` в `backend/.env`.
Задайте `JWT_SECRET` (случайная строка от 32 символов), `ADMIN_LOGIN`,
`ADMIN_PASSWORD` (от 10 символов, лучше сгенерированный). Если `.env` уже
создан в ходе настройки, используйте его: секреты не включены в Git.

```sh
docker compose -p dejavue -f backend/docker-compose.yml up -d --wait
npm run db:migrate
npm run db:seed
npm run db:set-admin
npm run dev:backend
```

В другом терминале: `npm run dev`. Витрина: http://localhost:5173,
админка: http://localhost:5173/admin, API: http://localhost:4070/api.
Vite проксирует `/api` и `/uploads`. Токен админки хранится в памяти:
после перезагрузки нужен повторный вход. Для смены пароля поменяйте
`ADMIN_PASSWORD` в `.env` и выполните `npm run db:set-admin`.
Ранее выданные JWT действуют до истечения 12 часов; смена `JWT_SECRET`
и перезапуск API завершат все сессии немедленно.

Seed импортирует 29 ароматов и копирует изображения с витрины в uploads.
Дублирующийся id получает новый номер. Повторный seed пропускает непустой
каталог и не перезаписывает правки. Массив Gel не импортируется: текущая
витрина и исходная спецификация описывают только ароматы.

## API

Все ответы JSON, ошибки `{statusCode,message,details?}`.

| Метод | Путь после /api | Доступ / назначение |
|---|---|---|
| POST | /auth/login | `{login,password}` → `{accessToken,admin}` |
| GET | /auth/me | JWT, текущий администратор |
| GET | /products | публичный каталог с пагинацией |
| GET | /products/featured | 6 избранных, формат списка |
| GET | /products/brands | `{data: string[]}` |
| GET | /products/:id | активный товар |
| GET | /admin/products | JWT, включая скрытые товары |
| GET | /admin/products/:id | JWT, включая скрытые |
| POST | /admin/products | JWT, создать |
| PATCH | /admin/products/:id | JWT, обновить |
| DELETE | /admin/products/:id | JWT, скрыть без удаления |
| POST | /admin/products/:id/images | JWT, multipart `images` |
| DELETE | /admin/products/:id/images/:imageId | JWT, удалить фото |
| PATCH | /admin/products/:id/images/reorder | JWT, `{imageIds:[...]}` |

Фильтры: `genders=male&genders=unisex` (или `genders[]`), `brands=chanel`,
`volume=30|50|75|100+|all`, `sortBy=default|price-asc|price-desc|rating|name`,
`featured=true|false`, `page=1`, `pageSize=16` (максимум 100).
30/50/75 означают объём до указанного включительно; 100+ — от 100.
Фильтры и сортировка применяются до пагинации.

Создание: `{name,brand,price,volumeMl,gender,rating?,description?,featured?,isActive?}`.
Цена — целые рубли ≥ 0, рейтинг — целое 0–5. Для PATCH любое подмножество.
`gender`: `male`, `female`, `unisex`. Ответ сохраняет тип витрины:
`volume` строкой, `images` массив URL-путей. Дополнительно `isActive` и
`imageDetails:[{id,url}]` для управления фотографиями.

Фото: максимум 3 на товар, 10 МБ на файл. JPEG/PNG/WebP преобразуются в
WebP до 1600 px и превью до 800 px; GIF сохраняется. Раздача `/uploads/...`.
Первое изображение — главное; reorder должен содержать все id фото товара.
Неактивный товар возвращает 404 на публичном API.

## Проверки

```sh
npm run build:backend
npm run build
npm run test:backend
```

Интеграционный тест требует настроенную БД и собранный бэкенд, сам запускает
API на 4071, проверяет JWT, валидацию, фильтры, пагинацию, CRUD, фото,
порядок и скрытие. Созданный тестовый товар и его фото удаляются.

## Деплой

API нужен постоянный Node.js процесс и PostgreSQL. Команда сборки из корня:
`npm ci && npm run build:backend`; запуск из `backend`: `npm run start:prod`.
Перед запуском применить миграции; seed — только для начального каталога.
Задайте `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`,
`FRONTEND_ORIGIN=https://ваш-домен` без завершающего слэша и `PORT`.
Для начального администратора отдельно выполнить `db:set-admin`.

`backend/uploads` должен находиться на постоянном диске. Резервировать
нужно и PostgreSQL, и uploads. Vercel для витрины можно оставить, а API
разместить на сервере с постоянным диском. Для отдельного домена API
задать `VITE_API_ORIGIN=https://api.ваш-домен` перед сборкой фронта,
либо проксировать `/api` и `/uploads` на сервере. PostgreSQL не открывать
в интернет. Для production заменить локальный пароль БД.

## Будущий AI-консультант

Чат пока не реализован. Источник актуальных товаров — ProductsService:
активные товары, цена, объём, пол и описание. Будущий серверный ChatModule
может использовать этот сервис без отдельного клиентского доступа к БД.
Ключ провайдера AI хранится только на сервере; выдача рекомендаций должна
проверять товар и цену через каталог, а не доверять памяти модели.

Следующий этап: добавить проверенные владельцем ноты, семейство ароматов,
сезонность и концентрацию; затем модуль чата с ограничением запросов,
лимитом расходов и потоковым ответом. Историю разговоров и сроки хранения
нужно определить перед добавлением таблиц. Непроверенные сведения из
описаний seed не следует превращать в факты о составе ароматов.
