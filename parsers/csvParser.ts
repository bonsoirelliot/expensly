import Papa from "papaparse";
import { normalizeHeader, FIELD_MAPPINGS } from "@/utils/normalizeHeaders";
import { parseDate } from "@/utils/parseDate";
import { hashTransaction } from "@/utils/hashTransaction";
import { Transaction } from "@/types/transaction";

export async function parseCSV(file: File, sourceFileName: string): Promise<Transaction[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: "", // auto-detect
      transform: (value: string) => {
        // Сохраняем полные значения без обрезки
        return value || "";
      },
      complete: (results) => {
        try {
          const transactions: Transaction[] = [];
          const rows = results.data as Record<string, string>[];

          if (rows.length === 0) {
            resolve([]);
            return;
          }

          // Get headers and normalize them
          const firstRow = rows[0];
          const headerMap: Record<string, string> = {};
          
          for (const key of Object.keys(firstRow)) {
            const normalized = normalizeHeader(key);
            headerMap[normalized] = key;
          }

          // Helper to find field in header map
          const findField = (fieldMappings: string[]): string | null => {
            for (const mapping of fieldMappings) {
              const normalized = normalizeHeader(mapping);
              if (headerMap[normalized]) {
                return headerMap[normalized];
              }
            }
            return null;
          };

          const dateHeader = findField(FIELD_MAPPINGS.date);
          const amountHeader = findField(FIELD_MAPPINGS.amount);
          const currencyHeader = findField(FIELD_MAPPINGS.currency);
          const descriptionHeader = findField(FIELD_MAPPINGS.description);
          const merchantHeader = findField(FIELD_MAPPINGS.merchant);
          const accountHeader = findField(FIELD_MAPPINGS.account);
          const categoryHeader = findField(FIELD_MAPPINGS.category);
          const timeHeader = findField(FIELD_MAPPINGS.time);

          // Parse rows
          for (const row of rows) {
            const dateStr = dateHeader ? (row[dateHeader] || "") : "";
            const amountStr = amountHeader ? (row[amountHeader] || "") : "";
            
            // Получаем описание - проверяем несколько вариантов, так как длинное описание может быть разбито
            let descriptionStr = descriptionHeader ? (row[descriptionHeader] || "") : "";
            
            // Если описание может быть в нескольких колонках, объединяем их
            const descriptionVariants = [
              descriptionHeader,
              ...Object.keys(row).filter(key => 
                normalizeHeader(key).includes("описание") || 
                normalizeHeader(key).includes("назначение") ||
                normalizeHeader(key).includes("comment") ||
                normalizeHeader(key).includes("details")
              )
            ].filter(Boolean) as string[];
            
            // Объединяем все найденные варианты описания через пробел
            const descriptionParts = descriptionVariants
              .map(key => (row[key] || "").trim())
              .filter(part => part.length > 0);
            
            if (descriptionParts.length > 1) {
              descriptionStr = descriptionParts.join(" ");
            } else if (descriptionParts.length === 1) {
              descriptionStr = descriptionParts[0];
            }

            if (!dateStr && !amountStr) {
              continue; // Skip empty rows
            }

            const date = parseDate(dateStr);
            const amount = parseFloat(amountStr?.replace(/,/g, ".").replace(/\s/g, "") || "0");
            const currency = (currencyHeader ? (row[currencyHeader] || "") : "").trim() || "RUB";
            // Не обрезаем описание - сохраняем полностью, только убираем начальные/конечные пробелы
            const description = descriptionStr.trim() || "(no description)";
            const merchant = merchantHeader ? (row[merchantHeader]?.trim() || undefined) : undefined;
            const account = accountHeader ? (row[accountHeader]?.trim() || undefined) : undefined;
            const category = categoryHeader ? (row[categoryHeader]?.trim() || undefined) : undefined;
            const time = timeHeader ? (row[timeHeader]?.trim() || undefined) : undefined;

            const id = hashTransaction(date, amount, description);

            const transaction: Transaction = {
              id,
              date,
              amount,
              currency,
              description,
              sourceFile: sourceFileName,
            };

            if (time) {
              transaction.time = time;
            }
            if (merchant) {
              transaction.merchant = merchant;
            }
            if (category) {
              transaction.category = category;
            }
            if (account) {
              transaction.account = account;
            }

            transactions.push(transaction);
          }

          resolve(transactions);
        } catch (error) {
          reject(new Error(`Failed to parse CSV: ${error instanceof Error ? error.message : String(error)}`));
        }
      },
      error: (error) => {
        reject(new Error(`CSV parsing error: ${error.message}`));
      },
    });
  });
}