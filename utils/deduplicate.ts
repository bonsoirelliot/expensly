import { Transaction } from "@/types/transaction";

export function deduplicate(transactions: Transaction[]): Transaction[] {
  const seen = new Set<string>();
  const result: Transaction[] = [];

  for (const transaction of transactions) {
    const key = `${transaction.date}-${transaction.amount}-${transaction.description}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(transaction);
    }
  }

  return result;
}