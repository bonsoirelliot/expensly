export function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/_/g, "")
    .replace(/-/g, "");
}

export function findFieldMapping(
  normalizedHeader: string,
  fieldMappings: string[][]
): string | null {
  for (const mapping of fieldMappings) {
    if (mapping.some((field) => normalizeHeader(field) === normalizedHeader)) {
      return mapping[0];
    }
  }
  return null;
}

export const FIELD_MAPPINGS = {
  date: ["date", "operationdate", "transactiondate", "дата", "датаоперации"],
  amount: ["amount", "sum", "сумма", "итог"],
  currency: ["currency", "валюта"],
  description: ["description", "details", "comment", "назначение", "описание"],
  merchant: ["merchant", "shop", "получатель", "контрагент"],
  account: ["account", "card", "счет", "карта"],
  category: ["category", "категория"],
  time: ["time", "время"],
};