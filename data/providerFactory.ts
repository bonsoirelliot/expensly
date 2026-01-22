import { TransactionsProvider } from "@/data/transactionsProvider";
import { LocalParsingProvider } from "@/data/providers/localParsingProvider";
import { ApiProvider } from "@/data/providers/apiProvider";
import { USE_API_PROVIDER } from "@/config/appConfig";

export function createTransactionsProvider(): TransactionsProvider {
  if (USE_API_PROVIDER) {
    return new ApiProvider();
  }
  // Локальный провайдер теперь использует API для PDF файлов автоматически
  return new LocalParsingProvider();
}