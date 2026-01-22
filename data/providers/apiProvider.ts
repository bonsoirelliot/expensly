import { TransactionsProvider, ParseInputFile } from "@/data/transactionsProvider";
import { Transaction } from "@/types/transaction";
import { API_BASE_URL } from "@/config/appConfig";
import { v4 as uuidv4 } from "uuid";

export class ApiProvider implements TransactionsProvider {
  private apiUrl: string;

  constructor(apiUrl?: string) {
    this.apiUrl = apiUrl || `${API_BASE_URL}/api/parse-statements`;
  }

  async parseFiles(files: ParseInputFile[]): Promise<Transaction[]> {
    const formData = new FormData();

    for (const { file } of files) {
      formData.append("files", file);
    }

    try {
      const response = await fetch(this.apiUrl, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = `API error: ${response.statusText}`;
        try {
          const errorJson = JSON.parse(errorText);
          errorMessage = errorJson.detail || errorJson.message || errorMessage;
        } catch {
          errorMessage = errorText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      
      // API возвращает ParseResult с полем transactions согласно схеме
      let transactions: Transaction[];
      if (Array.isArray(data)) {
        // Поддержка старого формата (просто массив)
        transactions = data;
      } else if (data && typeof data === "object") {
        // Новый формат ParseResult
        if (Array.isArray(data.transactions)) {
          transactions = data.transactions;
        } else if (Array.isArray(data.items)) {
          transactions = data.items;
        } else if (Array.isArray(data.data)) {
          transactions = data.data;
        } else if (Array.isArray(data.result)) {
          transactions = data.result;
        } else {
          console.error("Unexpected API response format. Expected ParseResult with transactions field. Received:", data);
          throw new Error("API вернул данные в неожиданном формате. Ожидается ParseResult с полем transactions.");
        }
      } else {
        console.error("Unexpected API response format. Not an array or object:", typeof data, data);
        throw new Error("API вернул данные в неожиданном формате");
      }
      
      // Убеждаемся, что все элементы являются транзакциями
      if (!transactions.every(t => t && typeof t === "object")) {
        throw new Error("Некорректный формат данных транзакций");
      }
      
      return transactions;
    } catch (error) {
      console.error("API parsing error:", error);
      throw new Error(`Failed to parse files via API: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

// Вспомогательная функция для парсинга одного файла через API (используется для PDF)
export async function parseFileViaAPI(file: File): Promise<Transaction[]> {
  const provider = new ApiProvider();
  return provider.parseFiles([{ file, id: uuidv4() }]);
}