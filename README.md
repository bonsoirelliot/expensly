# Expense Aggregator

MVP веб-приложения для агрегации банковских выписок.

## Возможности

- Загрузка банковских выписок (CSV, XLS, XLSX, PDF)
- Единый список операций
- Компактный список операций с сортировкой и пагинацией
- Фильтры: поиск, дата, сумма, тип операции, категория, валюта, счет, файл
- Итоги: расходы, доходы, чистый баланс, количество операций, средний чек
- Общая и фильтрованная статистика
- Экспорт отфильтрованных операций в CSV
- Просмотр деталей операции в модальном окне
- Оспаривание категорий транзакций
- Интеграция с FastAPI бэкендом (PDF парсится через API)

## Технологии

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS + shadcn/ui
- TanStack Table
- papaparse (CSV parsing)
- xlsx/SheetJS (XLS/XLSX parsing)

## Установка

```bash
npm install
```

## Запуск

```bash
npm run dev
```

Приложение будет доступно по адресу http://localhost:3000

## Архитектура

### Data Layer

Архитектура спроектирована для легкой замены клиентского парсинга на API:

- `data/transactionsProvider.ts` - интерфейс провайдера
- `data/providers/localParsingProvider.ts` - клиентский парсинг (CSV/XLSX локально, PDF через API)
- `data/providers/apiProvider.ts` - провайдер для работы с FastAPI бэкендом

Переключение между провайдерами происходит через флаг в `config/appConfig.ts`:

```typescript
export const USE_API_PROVIDER = false; // true для использования API для всех файлов
```

**Режимы работы:**
- `USE_API_PROVIDER = false` (по умолчанию): CSV/XLSX парсятся локально, PDF через API
- `USE_API_PROVIDER = true`: все файлы парсятся через API

### Парсеры

- `parsers/csvParser.ts` - парсинг CSV файлов (клиентский)
- `parsers/xlsxParser.ts` - парсинг XLS/XLSX файлов (клиентский)
- `parsers/pdfParser.ts` - использует API для парсинга PDF (бэкенд)

### Утилиты

- `utils/normalizeHeaders.ts` - нормализация заголовков и mapping полей
- `utils/parseDate.ts` - парсинг дат в различных форматах
- `utils/hashTransaction.ts` - генерация ID для транзакций
- `utils/deduplicate.ts` - удаление дубликатов

### Storage

- `storage/transactionsStorage.ts` - работа с localStorage

## FastAPI Backend

Бэкенд готов и интегрирован! 

**Конфигурация:**
- API URL настраивается через переменную окружения `NEXT_PUBLIC_API_URL` или используется по умолчанию `http://localhost:8000`
- Endpoint: `POST /api/parse-statements`
- Принимает `FormData` с файлами (ключ `files`)
- Возвращает `Transaction[]`

**Режимы работы:**
1. **Гибридный режим** (по умолчанию): CSV/XLSX парсятся локально, PDF через API
2. **Полный API режим**: установите `USE_API_PROVIDER = true` в `config/appConfig.ts` для парсинга всех файлов через API

**Запуск бэкенда:**
Убедитесь, что FastAPI сервер запущен на `http://localhost:8000`. Документация API доступна по адресу `http://localhost:8000/docs`.

## Формат транзакции

```typescript
type Transaction = {
  id: string;
  date: string; // ISO YYYY-MM-DD
  time?: string;
  amount: number; // negative = expense, positive = income
  currency: string; // default RUB
  description: string;
  merchant?: string;
  category?: string;
  account?: string;
  sourceFile: string;
};
```