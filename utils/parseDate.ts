import { parse as parseDateFns, isValid } from "date-fns";

export function parseDate(dateStr: string): string {
  if (!dateStr) {
    return new Date().toISOString().split("T")[0];
  }

  // Remove any extra whitespace
  const cleaned = dateStr.trim();

  // Try ISO format first (YYYY-MM-DD)
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
    const date = new Date(cleaned);
    if (isValid(date)) {
      return cleaned;
    }
  }

  // Try common Russian formats
  const formats = [
    "dd.MM.yyyy",
    "dd/MM/yyyy",
    "dd-MM-yyyy",
    "d.M.yyyy",
    "d/M/yyyy",
    "yyyy.MM.dd",
    "yyyy/MM/dd",
  ];

  for (const format of formats) {
    const parsed = parseDateFns(cleaned, format, new Date());
    if (isValid(parsed)) {
      return parsed.toISOString().split("T")[0];
    }
  }

  // Try to parse as native Date
  const nativeDate = new Date(cleaned);
  if (isValid(nativeDate)) {
    return nativeDate.toISOString().split("T")[0];
  }

  // Fallback to current date
  return new Date().toISOString().split("T")[0];
}