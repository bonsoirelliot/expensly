import { Transaction } from "@/types/transaction";
import { parseFileViaAPI } from "@/data/providers/apiProvider";

export async function parsePDF(file: File, sourceFileName: string): Promise<Transaction[]> {
  // PDF парсим через API бэкенда
  try {
    return await parseFileViaAPI(file);
  } catch (error) {
    throw new Error(`Ошибка парсинга PDF: ${error instanceof Error ? error.message : String(error)}`);
  }
}