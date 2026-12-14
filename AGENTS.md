# Контекст Dejavue

Dejavue — магазин парфюмерии. Витрина и админка находятся в React/Vite SPA в `frontend/`, каталог обслуживает NestJS с PostgreSQL в `backend/`. Корневой [README](README.md) описывает запуск и npm workspaces. Различия веток витрины и полного приложения описаны в [BRANCHES](docs/BRANCHES.md).

## Оформление витрины

- В [storefront.css](frontend/src/components/storefront.css) оболочка задаёт кремовую бумагу `#f7f1e7`, винный `#561222`, глубокий бордовый `#340a16` и золото `#e7cd99`. Узнаваемые детали — бумажная фактура, бордовый рельеф главного баннера, тонкие золотистые линии, картуши заголовков и скошенные углы кнопок.
- [index.css](frontend/src/index.css) содержит семантические токены Tailwind, варианты светлой и тёмной темы и шрифты. Основная антиква — Cormorant Garamond. Для изменений админки смотреть её отдельный [admin.css](frontend/src/components/admin/admin.css).
- Каталог и подборки главной используют ProductCard с фиксированными зонами названия, цены и кнопки. ProductPhoto оформляет снимки 4:5 в карточках и галерее. Координаты кадрирования позволяют выровнять размер флаконов без изменения оригиналов. Ленты скидки и NEW лежат снаружи области обрезки. Правила фотографий, мобильной галереи и прокрутки описаны в [CATALOG-UX](docs/CATALOG-UX.md).
- На /categories состояние фильтров хранится в URL. Полоса выбранных фильтров сохраняет высоту. При смене запроса сетка сохраняет положение, пока TanStack Query подгружает результат.

## Каталог и API

[Клиент каталога](frontend/src/lib/catalogRepository.ts) собирает адрес из VITE_API_ORIGIN, префикса /api и пути ресурса. По умолчанию запрос идёт на тот же origin. Адреса изображений обрабатывает imageSrc.

| Сценарий | Контракт относительно /api |
| --- | --- |
| Каталог | GET /products. Ответ содержит data и meta.pagination с page, pageSize, pageCount, total. Множественные genders и brands передаются повторением параметра. Поддерживаются volume, sortBy, search, sale и new. |
| Карточка и бренды | GET /products/:id возвращает активный товар. GET /products/brands возвращает объект с массивом data. |
| Главная | GET /products/featured, GET /products/sale и GET /products?new=true&pageSize=6. Акционная подборка содержит до шести уникальных активных товаров. |
| Администратор | POST /auth/login принимает login и password, возвращает accessToken и admin. GET /auth/me и /admin/products используют JWT. Админский список включает скрытые товары. |
| Управление каталогом | Под /admin/products доступны создание, чтение, PATCH и DELETE по ID. Изображения загружаются через POST /:id/images с multipart-полем images. Для удаления и сортировки служат DELETE /:id/images/:imageId и PATCH /:id/images/reorder. |

Цены задаются в целых рублях. salePrice допускает null или положительное значение строго ниже price. isNew выставляется вручную. Витрина и сервер используют [общую логику цены](backend/src/domain/product-pricing.ts). Корзина хранится в localStorage, у старых записей скидка может отсутствовать.

Профиль аромата хранится в API: обязательные `notes.top`, `notes.heart`, `notes.base` и `longevity` (`low|medium|high`). React и Flutter читают эти поля из ответа товара; не подменять их моками по ID. Массовое управление идёт одним защищённым `PATCH /admin/products/bulk` с транзакцией. Контракты и проверки описаны в [ADMIN-CATALOG](docs/ADMIN-CATALOG.md).

[Спецификация](docs/product-api-spec.md) описывает исходную модель. Для текущей задачи сверять её с [контроллерами товаров](backend/src/products.controller.ts), [README API](backend/README.md) и [правилами акций](docs/PROMOTIONS.md). Обзор клиентского приложения приведён в [README витрины](frontend/README.md).
