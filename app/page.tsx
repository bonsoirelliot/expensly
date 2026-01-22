"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import { Upload, X, File as FileIcon, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { ParseInputFile } from "@/data/transactionsProvider";
import { createTransactionsProvider } from "@/data/providerFactory";
import { saveTransactions } from "@/storage/transactionsStorage";

type FileStatus = "waiting" | "parsing" | "parsed" | "error";

type FileWithStatus = {
  id: string;
  file: File;
  status: FileStatus;
  error?: string;
};

export default function Home() {
  const router = useRouter();
  const { toast } = useToast();
  const [files, setFiles] = useState<FileWithStatus[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileSelect = useCallback((selectedFiles: FileList | null) => {
    if (!selectedFiles) return;

    const newFiles: FileWithStatus[] = Array.from(selectedFiles).map((file) => ({
      id: uuidv4(),
      file,
      status: "waiting" as FileStatus,
    }));

    setFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      handleFileSelect(e.dataTransfer.files);
    },
    [handleFileSelect]
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  const handleProcess = useCallback(async () => {
    if (files.length === 0) return;

    setIsProcessing(true);

    try {
      const provider = createTransactionsProvider();

      const parseFiles: ParseInputFile[] = files.map((f) => ({
        file: f.file,
        id: f.id,
      }));

      // Update statuses to parsing
      setFiles((prev) =>
        prev.map((f) => ({ ...f, status: "parsing" as FileStatus }))
      );

      const transactions = await provider.parseFiles(parseFiles);

      // Убеждаемся, что получили массив
      if (!Array.isArray(transactions)) {
        throw new Error("Провайдер вернул данные в неожиданном формате");
      }

      // Mark files as parsed
      setFiles((prev) =>
        prev.map((f) => ({ ...f, status: "parsed" as FileStatus }))
      );

      saveTransactions(transactions);

      toast({
        title: "Успешно",
        description: `Обработано операций: ${transactions.length}`,
      });

      router.push("/transactions");
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Неизвестная ошибка";

      setFiles((prev) =>
        prev.map((f) => ({
          ...f,
          status: "error" as FileStatus,
          error: errorMessage,
        }))
      );

      toast({
        title: "Ошибка обработки",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [files, router, toast]);

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Загрузка выписок</CardTitle>
            <CardDescription>
              Загрузите CSV, XLS или XLSX файлы с банковскими выписками
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              className={`
                border-2 border-dashed rounded-lg p-12 text-center transition-colors
                ${
                  isDragging
                    ? "border-primary bg-primary/5"
                    : "border-muted-foreground/25"
                }
              `}
            >
              <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium mb-2">
                Перетащите файлы сюда или нажмите для выбора
              </p>
              <p className="text-sm text-muted-foreground mb-4">
                Поддерживаются CSV, XLS, XLSX файлы
              </p>
              <input
                type="file"
                id="file-input"
                multiple
                accept=".csv,.xls,.xlsx,.pdf"
                onChange={(e) => handleFileSelect(e.target.files)}
                className="hidden"
              />
              <Button
                variant="outline"
                onClick={() => document.getElementById("file-input")?.click()}
              >
                Выбрать файлы
              </Button>
            </div>

            {files.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">Загруженные файлы:</h3>
                <div className="space-y-2">
                  {files.map((fileWithStatus) => (
                    <div
                      key={fileWithStatus.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <FileIcon className="h-5 w-5 text-muted-foreground" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">
                            {fileWithStatus.file.name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {formatFileSize(fileWithStatus.file.size)} •{" "}
                            {fileWithStatus.file.type || "Неизвестный тип"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {fileWithStatus.status === "parsing" && (
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        )}
                        {fileWithStatus.status === "parsed" && (
                          <span className="text-sm text-green-600">✓</span>
                        )}
                        {fileWithStatus.status === "error" && (
                          <span className="text-sm text-red-600" title={fileWithStatus.error}>
                            ✗
                          </span>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeFile(fileWithStatus.id)}
                          disabled={isProcessing}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button
              onClick={handleProcess}
              disabled={files.length === 0 || isProcessing}
              className="w-full"
              size="lg"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Обработка...
                </>
              ) : (
                "Обработать и открыть операции"
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}