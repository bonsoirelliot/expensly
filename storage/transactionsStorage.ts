import { Transaction } from "@/types/transaction";

const STORAGE_KEY = "expensly_transactions";

export function saveTransactions(transactions: Transaction[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    console.error("Failed to save transactions to localStorage:", error);
  }
}

export function loadTransactions(): Transaction[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      return [];
    }
    const parsed = JSON.parse(data);
    // Убеждаемся, что это массив
    if (Array.isArray(parsed)) {
      return parsed as Transaction[];
    }
    // Если API вернул объект с transactions, извлекаем массив
    if (parsed && typeof parsed === "object") {
      if (Array.isArray(parsed.transactions)) {
        console.warn("Found transactions in nested 'transactions' field, extracting...");
        return parsed.transactions as Transaction[];
      }
      if (Array.isArray(parsed.items)) {
        console.warn("Found transactions in nested 'items' field, extracting...");
        return parsed.items as Transaction[];
      }
      if (Array.isArray(parsed.data)) {
        console.warn("Found transactions in nested 'data' field, extracting...");
        return parsed.data as Transaction[];
      }
    }
    console.warn("Loaded data is not an array, returning empty array. Data type:", typeof parsed, "Data:", parsed);
    return [];
  } catch (error) {
    console.error("Failed to load transactions from localStorage:", error);
    return [];
  }
}

export function clearTransactions(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("Failed to clear transactions from localStorage:", error);
  }
}