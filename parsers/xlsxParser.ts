import * as XLSX from "xlsx";
import { normalizeHeader, findFieldMapping, FIELD_MAPPINGS } from "@/utils/normalizeHeaders";
import { parseDate } from "@/utils/parseDate";
import { hashTransaction } from "@/utils/hashTransaction";
import { Transaction } from "@/types/transaction";

export async function parseXLSX(file: File, sourceFileName: string): Promise<Transaction[]> {
  return new Promise((resolve, reject) => {
    try {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: "array" });

          // Get first sheet
          const firstSheetName = workbook.SheetNames[0];
          if (!firstSheetName) {
            resolve([]);
            return;
          }

          const worksheet = workbook.Sheets[firstSheetName];
          // Используем raw: false для получения форматированных строк, но с сохранением полного содержимого
          const jsonData = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, {
            raw: false, // Получаем форматированные строки
            defval: "",
            blankrows: false,
          });

          if (jsonData.length === 0) {
            resolve([]);
            return;
          }

          // Normalize headers
          const firstRow = jsonData[0];
          const headers = Object.keys(firstRow);
          const headerMap: Record<string, string> = {};

          for (const header of headers) {
            const normalized = normalizeHeader(header);
            headerMap[normalized] = header;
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

          const transactions: Transaction[] = [];

          // Parse rows
          for (const row of jsonData) {
            const dateStr = dateHeader ? String(row[dateHeader] || "") : "";
            const amountStr = amountHeader ? String(row[amountHeader] || "") : "";
            
            // Получаем описание - проверяем несколько вариантов полей, так как длинное описание может быть разбито
            // Преобразуем значение в строку более надежным способом
            const getCellValue = (value: any): string => {
              if (value == null) return "";
              if (typeof value === "string") return value;
              if (typeof value === "number") return String(value);
              if (value.toString) return String(value.toString());
              return String(value);
            };
            
            let descriptionStr = descriptionHeader ? getCellValue(row[descriptionHeader]) : "";
            
            // Если описание может быть в нескольких колонках, объединяем их
            // Проверяем альтернативные названия полей для описания
            const descriptionVariants = [
              descriptionHeader,
              ...Object.keys(row).filter(key => 
                normalizeHeader(key).includes("описание") || 
                normalizeHeader(key).includes("назначение") ||
                normalizeHeader(key).includes("comment") ||
                normalizeHeader(key).includes("details")
              )
            ].filter(Boolean);
            
            // Объединяем все найденные варианты описания через пробел
            const descriptionParts = descriptionVariants
              .map(key => getCellValue(row[key as string]).trim())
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
            const amount = parseFloat(String(amountStr).replace(/,/g, ".").replace(/\s/g, "") || "0");
            const currency = (currencyHeader ? String(row[currencyHeader] || "") : "").trim() || "RUB";
            // Не обрезаем описание - сохраняем полностью
            const description = descriptionStr || "(no description)";
            const merchantValue = merchantHeader ? String(row[merchantHeader] || "").trim() : "";
            const accountValue = accountHeader ? String(row[accountHeader] || "").trim() : "";
            const categoryValue = categoryHeader ? String(row[categoryHeader] || "").trim() : "";
            const timeValue = timeHeader ? String(row[timeHeader] || "").trim() : "";

            const id = hashTransaction(date, amount, description);

            const transaction: Transaction = {
              id,
              date,
              amount,
              currency,
              description,
              sourceFile: sourceFileName,
            };

            if (timeValue) {
              transaction.time = timeValue;
            }
            if (merchantValue) {
              transaction.merchant = merchantValue;
            }
            if (categoryValue) {
              transaction.category = categoryValue;
            }
            if (accountValue) {
              transaction.account = accountValue;
            }

            transactions.push(transaction);
          }

          resolve(transactions);
        } catch (error) {
          reject(new Error(`Failed to parse XLSX: ${error instanceof Error ? error.message : String(error)}`));
        }
      };

      reader.onerror = () => {
        reject(new Error("Failed to read file"));
      };

      reader.readAsArrayBuffer(file);
    } catch (error) {
      reject(new Error(`XLSX parsing error: ${error instanceof Error ? error.message : String(error)}`));
    }
  });
}