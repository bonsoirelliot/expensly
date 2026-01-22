import { Transaction, AmountData } from "@/types/transaction";

// Получает числовое значение суммы из транзакции
export function getTransactionAmount(transaction: Transaction): number {
  if (typeof transaction.amount === "number") {
    return transaction.amount;
  }
  if (typeof transaction.amount === "object" && transaction.amount !== null) {
    return transaction.amount.parsedValue || 0;
  }
  return 0;
}

// Получает sourceFile (поддерживает оба варианта названия)
export function getSourceFile(transaction: Transaction): string {
  return transaction.sourceFile || transaction.source_file || "";
}

// Проверяет, есть ли у транзакции координаты
export function hasCoordinates(transaction: Transaction): boolean {
  return !!(
    transaction.place_info?.latitude &&
    transaction.place_info?.longitude
  );
}

// Получает координаты транзакции
export function getCoordinates(transaction: Transaction): [number, number] | null {
  if (!hasCoordinates(transaction)) {
    return null;
  }
  return [
    transaction.place_info!.latitude!,
    transaction.place_info!.longitude!,
  ];
}