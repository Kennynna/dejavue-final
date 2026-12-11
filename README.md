# Dejavue

Монорепозиторий интернет-магазина парфюмерии.

```
dejavue/
├── frontend/   # React + Vite (витрина)
├── backend/    # NestJS API + PostgreSQL
└── docs/       # Спецификации
```

## Быстрый старт

```bash
# из корня репозитория
npm install
npm run dev
```

Фронтенд: http://localhost:5173

## Скрипты (из корня)

| Команда | Описание |
|---------|----------|
| `npm run dev` | Dev-сервер фронтенда |
| `npm run build` | Production-сборка фронтенда |
| `npm run lint` | ESLint фронтенда |
| `npm run preview` | Preview production-сборки |

## Workspaces

- `@dejavue/frontend` — React 19, Vite, Tailwind, PWA
- `@dejavue/backend` — NestJS + PostgreSQL, JWT, каталог и фотографии

## Ветки

| Ветка | Назначение |
|-------|------------|
| **`Lending-version`** | Лендинг / витрина → деплой на Vercel |
| **`fullstack`** | Frontend + backend, интеграция с API |

Подробнее: [`docs/BRANCHES.md`](docs/BRANCHES.md)

```bash
git checkout Lending-version   # только витрина
git checkout fullstack         # фулстэк-разработка
```

## Деплой (Vercel)

В настройках проекта указать **Root Directory: `frontend`**.

## Бэкенд и база данных

Реализованы API каталога и админка `/admin`. Настройка, запуск, API и план AI-консультанта: [backend/README.md](backend/README.md). После настройки базы запустите `npm run dev:backend` и `npm run dev` в разных терминалах.

Акции, новые поступления, ленточки товаров, единая логика цен и проверки:
[docs/PROMOTIONS.md](docs/PROMOTIONS.md).
