import { TransactionsProvider, ParseInputFile } from "@/data/transactionsProvider";
import { Transaction } from "@/types/transaction";
import { parseCSV } from "@/parsers/csvParser";
import { parseXLSX } from "@/parsers/xlsxParser";
import { parseFileViaAPI } from "./apiProvider";
import { deduplicate } from "@/utils/deduplicate";

export class LocalParsingProvider implements TransactionsProvider {
  async parseFiles(files: ParseInputFile[]): Promise<Transaction[]> {
    const allTransactions: Transaction[] = [];
    const errors: Error[] = [];

    for (const { file, id } of files) {
      try {
        const fileExtension = file.name.split(".").pop()?.toLowerCase() || "";
        let transactions: Transaction[] = [];

        if (fileExtension === "csv") {
          transactions = await parseCSV(file, file.name);
        } else if (fileExtension === "xls" || fileExtension === "xlsx") {
          transactions = await parseXLSX(file, file.name);
        } else if (fileExtension === "pdf") {
          // PDF парсим через API, так как парсер теперь есть на бэкенде
          transactions = await parseFileViaAPI(file);
        } else {
          throw new Error(`Unsupported file type: ${fileExtension}`);
        }

        allTransactions.push(...transactions);
      } catch (error) {
        console.error(`Error parsing file ${file.name}:`, error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        errors.push(new Error(`Файл ${file.name}: ${errorMessage}`));
      }
    }

    if (errors.length > 0 && allTransactions.length === 0) {
      throw new Error(errors.map((e) => e.message).join("; "));
    }

    if (errors.length > 0) {
      console.warn("Some files had errors:", errors);
    }

    return deduplicate(allTransactions);
  }
}