import { Transaction } from "@/types/transaction";

export type ParseInputFile = {
  file: File;
  id: string; // uuid
};

export interface TransactionsProvider {
  parseFiles(files: ParseInputFile[]): Promise<Transaction[]>;
}