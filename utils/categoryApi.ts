import { API_BASE_URL, USER_ID } from "@/config/appConfig";
import { Transaction } from "@/types/transaction";

/**
 * Оспорить категорию транзакции и предложить новую
 * Отправляет feedback на бэкенд согласно схеме CategoryFeedback
 */
export async function disputeCategory(
  transaction: Transaction,
  correctCategory: string
): Promise<void> {
  const feedback = {
    transaction_id: transaction.id,
    merchant: transaction.merchant || null,
    description: transaction.description || null,
    current_category: transaction.category || null,
    correct_category: correctCategory,
    user_id: USER_ID,
    timestamp: new Date().toISOString(),
  };

  const response = await fetch(`${API_BASE_URL}/api/feedback/category`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(feedback),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `Ошибка API: ${response.statusText}`;
    try {
      const errorJson = JSON.parse(errorText);
      errorMessage = errorJson.detail || errorJson.message || errorMessage;
    } catch {
      errorMessage = errorText || errorMessage;
    }
    throw new Error(errorMessage);
  }
}

/**
 * Получить список доступных категорий с бэкенда
 */
export async function getAvailableCategories(): Promise<string[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/categories`, {
      method: "GET",
    });

    if (!response.ok) {
      // Если эндпоинт не существует, возвращаем пустой массив
      return [];
    }

    const data = await response.json();
    
    // Поддерживаем разные форматы ответа
    if (Array.isArray(data)) {
      return data;
    } else if (data && Array.isArray(data.categories)) {
      return data.categories;
    } else if (data && Array.isArray(data.items)) {
      return data.items;
    }
    
    return [];
  } catch (error) {
    console.warn("Не удалось получить список категорий:", error);
    return [];
  }
}
