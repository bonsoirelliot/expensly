export const USE_API_PROVIDER = true;

// API URL для бэкенда FastAPI
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Яндекс карты API ключ
export const YANDEX_MAPS_API_KEY = process.env.NEXT_PUBLIC_YANDEX_MAPS_API_KEY || "";

// ID пользователя для изоляции данных (можно использовать дефолтный или из localStorage)
export const USER_ID = process.env.NEXT_PUBLIC_USER_ID || "default_user";