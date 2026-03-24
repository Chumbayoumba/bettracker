# 🎯 Bet Tracker — Платформа учёта и анализа ставок

Аналитическая платформа для бетторов, позволяющая вести детализированный журнал пари, автоматически получать актуальные матчи и коэффициенты из реальных API, а также анализировать свою эффективность с помощью продвинутого дашборда.

**🌐 Демо:** [bet.egor-dev.ru](https://bet.egor-dev.ru)

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite)

---

## 📸 Возможности

### 🔐 Авторизация
- Регистрация и вход по email + пароль
- Хеширование паролей (bcryptjs), JWT-сессии (Auth.js v5)
- Показ/скрытие пароля (глазик), live-индикатор требований к паролю
- Поддержка кириллицы в паролях
- Полная русская локализация ошибок

### 🏟 Новая ставка — Sportsbook-стиль
- **6 видов спорта:** Футбол, Баскетбол, Хоккей, Теннис, MMA/Бокс, Бейсбол
- Левая панель дисциплин с кнопкой «Все» и «Ближайшие»
- Матчи с логотипами команд (Football-Data.org)
- **3 рынка коэффициентов:** Победитель (П1/X/П2), Фора, Тотал (Б/М)
- Inline-форма ставки прямо под матчем — клик по кэфу → ввод суммы → «Поставить»
- Кнопка «Обновить» для свежих коэффициентов (сброс серверного кеша)
- LIVE-статус (пульсирующая точка) и обратный отсчёт до начала матча
- Время в московском часовом поясе (MSK)
- Ручной ввод ставки (вкладка «Вручную») с авто-датой
- Fallback при недоступности API: «Добавить ставку вручную»

### 📋 Мои ставки — Журнал
- Таблица с сортировкой (TanStack Table) + мобильные карточки
- Глобальный поиск с debounce (300мс) и кнопкой очистки (✕)
- Иконки спортов, бейджи статусов (цветовое кодирование)
- LIVE/countdown статус для pending ставок
- Кнопка «Рассчитать ставки» — авто-расчёт результатов через API
- Фильтры: спорт, тип ставки, статус, диапазон дат
- Пресеты периодов: Сегодня / Неделя / Месяц / Всё время
- Кнопка «Сбросить все фильтры»
- CRUD: редактирование, удаление с подтверждением

### 📊 Дашборд — Аналитика
- **KPI-карточки:** Всего ставок, Общая сумма, Профит/Убыток, ROI%, Винрейт%, Средний кэф, В ожидании, В игре ($), Победы/Поражения
- **Графики (Recharts):**
  - Динамика профита по дням (Line Chart, smooth)
  - Распределение по видам спорта (Pie/Doughnut Chart)
  - Серии побед и поражений (Bar Chart)
- Последние 5 ставок с быстрым доступом
- Те же фильтры что и в «Мои ставки» — статистика пересчитывается

### ⚡ Авто-расчёт ставок
- При входе в систему автоматически проверяет завершённые матчи
- Футбол: результаты через Football-Data.org
- Остальные спорты: результаты через Odds API `/scores`
- Toast-уведомление: «Рассчитано N ставок»
- Ручной запуск кнопкой «Рассчитать ставки»

### 📱 Адаптивный дизайн
- Десктоп: sidebar + таблица
- Мобильные: гамбургер-меню + карточный вид ставок
- Тёмная/светлая тема

---

## 🛠 Технологический стек

| Слой | Технология |
|------|-----------|
| Фреймворк | Next.js 16 (App Router, Server Components, Server Actions) |
| Язык | TypeScript 5 |
| Стили | Tailwind CSS 4 |
| UI-компоненты | shadcn/ui (24 компонента) |
| База данных | SQLite + Prisma 6 |
| Авторизация | Auth.js v5 (Credentials, JWT) |
| Графики | Recharts |
| Таблицы | TanStack Table |
| API матчей | Football-Data.org (12 лиг, логотипы) |
| API коэффициентов | The Odds API (h2h, spreads, totals) |
| Деплой | VPS, PM2, Nginx |

---

## 🚀 Запуск локально

```bash
# Клонировать
git clone https://github.com/yourusername/bettracker.git
cd bettracker

# Установить зависимости
npm install

# Настроить переменные окружения
cp .env.example .env
# Заполнить: DATABASE_URL, AUTH_SECRET, FOOTBALL_DATA_API_KEY, ODDS_API_KEY

# Создать БД
npx prisma migrate dev

# Запустить
npm run dev
```

Открыть [http://localhost:3000](http://localhost:3000)

### Переменные окружения

```env
DATABASE_URL="file:./dev.db"
AUTH_SECRET="your-secret-key"
AUTH_URL="http://localhost:3000"
FOOTBALL_DATA_API_KEY="ваш-ключ-от-football-data.org"
ODDS_API_KEY="ваш-ключ-от-the-odds-api.com"
```

---

## 📁 Структура проекта

```
src/
├── app/
│   ├── (auth)/          # Страницы входа и регистрации
│   ├── (dashboard)/     # Дашборд, ставки, новая ставка
│   └── api/             # API routes (matches, odds, settle)
├── actions/             # Server Actions (auth, bets CRUD)
├── components/
│   ├── bets/            # BetForm, BetsTable, Filters, SettleButton
│   ├── dashboard/       # StatsCards, ProfitChart, SportDistribution, StreakChart
│   ├── layout/          # AppSidebar, AppHeader
│   └── ui/              # shadcn/ui компоненты
├── lib/
│   ├── api/             # Football-Data.org, Odds API клиенты
│   ├── auth.ts          # Auth.js конфигурация
│   └── db.ts            # Prisma клиент
└── types/               # TypeScript интерфейсы
```

---

## 🔌 API интеграции

### Football-Data.org
- 12 бесплатных лиг (Премьер-лига, Бундеслига, Серия А, Ла Лига, Лига 1, Лига чемпионов и др.)
- Матчи на 10 дней вперёд + текущие LIVE
- Логотипы команд и турниров
- Результаты завершённых матчей для авто-расчёта
- Кеш: 10 минут

### The Odds API
- 6 видов спорта, 20+ лиг
- 3 рынка: h2h (победитель), spreads (фора), totals (тотал)
- Средние коэффициенты по всем букмекерам
- Endpoint `/scores` для результатов (авто-расчёт)
- Кеш: 15 минут (с возможностью принудительного обновления)

---

## 📦 Деплой

```bash
# Сборка
npm run build

# PM2
pm2 start npm --name bettracker -- start

# Nginx reverse proxy → localhost:3002
```

---

## 📄 Лицензия

MIT
