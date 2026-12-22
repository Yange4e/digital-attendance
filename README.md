# Digital Attendance — Қорқыт ата университеті

Система контроля посещаемости студентов: динамический QR, GPS-геозона, статусы по времени, роли (RBAC + JWT), аналитика и экспорт.
Один код работает как **адаптивный сайт**, **PWA** (установка на телефон) и **нативный Android APK** (Capacitor).

```
digital-attendance/
├── backend/    Node.js + Express + TypeScript + Prisma (PostgreSQL)
├── frontend/   React + TypeScript + Vite + Tailwind + Capacitor (android/ уже создан)
└── docker-compose.yml   PostgreSQL для режима DATA_MODE=prisma
```

Первый администратор создаётся командой `npm run db:seed` из `backend/`. Его адрес и пароль задаются в `backend/.env` как `ADMIN_EMAIL` и `ADMIN_PASSWORD`. Студенты регистрируются сами; группы и сотрудников создаёт Деканат.

---

## 1. Запуск на Windows

Нужен Node.js 18+, Docker Desktop и Java 17 для Android. В Windows PowerShell используйте `npm.cmd`, чтобы запускать npm без ошибки Execution Policy.

```bash
# окно 1 — PostgreSQL и API
docker compose up -d
cd backend
npm.cmd run dev

# окно 2 — сайт на :5173
cd frontend
npm.cmd run dev
```

Откройте http://localhost:5173. Запросы `/api` Vite проксирует на бэкенд (`VITE_PROXY_TARGET`).

Для телефона браузером используйте `npm.cmd run dev:https`; подтвердите предупреждение о локальном сертификате.

## 2. Бэкенд с PostgreSQL + Prisma (один шаг)

```bash
docker compose up -d postgres          # из корня репозитория
cd backend
# в .env: DATA_MODE=prisma   (DATABASE_URL уже указывает на docker-compose)
npm run db:setup                       # prisma generate + migrate dev --name init + seed
npm run dev
```

`db:setup` генерирует Prisma Client, применяет миграции и создаёт только системного администратора. `db:reset-clean` намеренно очищает все таблицы и заново создаёт единственного администратора. Не запускайте его после начала реальной эксплуатации.

Архитектура данных: сервисы (`src/services/*`) работают только с интерфейсом `Repository` (`src/types.ts`). Реализации: `repositories/memory.ts` и `repositories/prisma.ts`, выбор — `DATA_MODE` в `.env`. Схема БД — `backend/prisma/schema.prisma` (пользователи/роли, группы, дисциплины, корпуса с координатами, аудитории, занятия, QR-сессии, записи посещаемости с `@@unique([sessionId, studentId])`).

## 3. PWA

`npm run build && npm run preview` в `frontend/` — собранная версия на :4173 с `manifest.json` и service worker (`public/sw.js`, оболочка кэшируется, `/api` — никогда).

> **Камера и GPS в браузере телефона работают только по HTTPS** (или на `localhost`). Для проверки с телефона по Wi‑Fi:
> `cd frontend && npm run dev:https` (самоподписанный сертификат — подтвердите предупреждение) и откройте `https://<IP-компьютера>:5173`.
> В продакшне разверните сайт и API за HTTPS.

## 4. Android APK (Capacitor)

Нужны Android Studio (JDK 17+) и телефон/эмулятор. Папка `frontend/android` уже создана и содержит разрешения камеры и геолокации.

1. В `frontend/.env.apk` задайте **абсолютный адрес API** (в APK нет прокси):
   `VITE_API_URL=http://192.168.1.50:4000/api` (IP компьютера с бэкендом; телефон и ПК в одной сети).
2. Соберите и синхронизируйте, откройте проект:
   ```bash
   cd frontend
   npm.cmd run cap:android  # build + cap sync + открывает Android Studio
   ```
3. В Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**. Либо из консоли:
   ```bash
   npm.cmd run cap:apk      # → android/app/build/outputs/apk/debug/app-debug.apk
   ```
4. Если папки `android/` нет: `npm run cap:add`, затем снова `npm run cap:android` и добавьте в `AndroidManifest.xml` разрешения `CAMERA`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`.

В APK GPS идёт через `@capacitor/geolocation`, камера — через `@capacitor/camera` (запрос разрешения) и сканер `html5-qrcode`. Экспорт файлов в APK сохраняет файл в кэш и открывает системное окно «Поделиться/Сохранить».
Для продакшна используйте `https://`-адрес API (в `capacitor.config.ts` для разработки разрешён http: `cleartext`, `allowMixedContent`).

---

## Как работают 6 функций

1. **Динамический QR.** Преподаватель выбирает занятие, аудиторию, срок жизни (1–120 мин), период обновления токена (10–60 с), радиус и порог опоздания. Токен `KA1.<сессия>.<окно>.<подпись>` подписан HMAC секретом сессии; принимаются текущее и предыдущее окно, поэтому пересланный скриншот перестаёт работать через ~2 периода. Экран преподавателя опрашивает сервер каждые 2 с (реальное время без WebSocket).
2. **GPS.** При отметке клиент берёт координаты (Capacitor/браузер), сервер считает расстояние по формуле Хаверсина до центра корпуса; дальше радиуса — отказ с расстоянием. Клиент показывает то же расстояние заранее. Погрешность GPS больше `GPS_MAX_ACCURACY_M` (150 м) отклоняется. Повторная отметка блокируется на уровне сервиса и уникальным индексом БД.
3. **Время.** Обратный отсчёт сессии и токена на экране преподавателя. «Қатысты» — до порога, «Кешікті» — после, «Қатыспады» — проставляется при закрытии сессии (вручную или по истечении срока; фоновая проверка каждые 10 с).
4. **RBAC + JWT.** Администратор: пользователи, группы, дисциплины, корпуса-геозоны, аудитории, расписание, общая статистика. Оқытушы: свои сессии, список в реальном времени, ручная правка статуса, ведомости. Студент: сканер, статус позиции, своя история и процент по предметам. Роли проверяются на сервере.
5. **Аналитика.** Динамика по дням/неделям, круговая диаграмма статусов, рейтинг групп, студенты в зоне риска (<75 %), фильтры по группе/дисциплине/датам.
6. **Экспорт.** Excel, CSV (UTF-8 с BOM, разделитель `;`) и PDF с шапкой «Қорқыт ата атындағы Қызылорда университеті» (встроенный шрифт DejaVu — корректно печатает қазақ әріптері).

Интерфейс: ҚАЗ (по умолчанию) / РУС / ENG, выбор сохраняется. Мобильная навигация снизу, боковое меню на ПК.

## Настройка и безопасность

- `backend/.env`: `JWT_SECRET` и `ADMIN_PASSWORD` локальные, не публикуйте их. При изменении Wi-Fi IP обновите CORS origins и `frontend/.env.apk`; на экране входа APK есть настройки API URL.
- Корпуса и группы создаёт Деканат; он же назначает преподавателей-кураторов. Координаты задаются в «Управление → Корпуса».
- Часовой пояс отчётов — `TZ_OFFSET_HOURS` (Қызылорда = 5).
- Ограничение попыток входа — простое, в памяти процесса; за балансировщиком/несколькими инстансами используйте общий лимитер.
- Отметка проверяет координаты, присланные устройством; от целенаправленной подмены GPS на рутованном телефоне это не защищает — для строгих сценариев добавьте проверку mock-location на стороне нативного приложения.

## API (кратко)

`POST /api/auth/login`, `GET /api/auth/me` · `GET /api/lookup` · `/api/admin/{users|groups|subjects|buildings|rooms|lessons}` (CRUD, ADMIN) ·
`POST /api/sessions`, `GET /api/sessions[/:id]`, `POST /api/sessions/:id/end|manual` (TEACHER/ADMIN) ·
`POST /api/attendance/mark`, `GET /api/attendance/active|me` (STUDENT) · `GET /api/stats/overview`, `GET /api/reports/rows` (TEACHER/ADMIN).
