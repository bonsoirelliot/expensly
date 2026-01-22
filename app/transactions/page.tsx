"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, Search, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Transaction } from "@/types/transaction";
import { loadTransactions, saveTransactions } from "@/storage/transactionsStorage";
import { getTransactionAmount, getSourceFile } from "@/utils/transactionHelpers";
import { disputeCategory, getAvailableCategories } from "@/utils/categoryApi";
import Papa from "papaparse";
import { format } from "date-fns";
import { Edit2, Check, X } from "lucide-react";

export default function TransactionsPage() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [sortField, setSortField] = useState<"date" | "amount">("date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;
  
  // Состояние для оспаривания категории
  const [isDisputingCategory, setIsDisputingCategory] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [isSubmittingDispute, setIsSubmittingDispute] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [amountMin, setAmountMin] = useState("");
  const [amountMax, setAmountMax] = useState("");
  const [transactionType, setTransactionType] = useState<"all" | "expenses" | "income">("all");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedCurrencies, setSelectedCurrencies] = useState<string[]>([]);
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [selectedSourceFiles, setSelectedSourceFiles] = useState<string[]>([]);

  useEffect(() => {
    const loaded = loadTransactions();
    // Убеждаемся, что это массив
    if (Array.isArray(loaded)) {
      setTransactions(loaded);
      
      // Устанавливаем крайние даты
      if (loaded.length > 0) {
        const dates = loaded.map((t) => t.date).filter(Boolean).sort();
        if (dates.length > 0) {
          setDateFrom(dates[0]);
          setDateTo(dates[dates.length - 1]);
        }
      }
    } else {
      console.error("Loaded data is not an array:", loaded);
      setTransactions([]);
    }
  }, []);

  // Загружаем доступные категории при открытии диалога
  useEffect(() => {
    if (selectedTransaction && isDisputingCategory) {
      setIsLoadingCategories(true);
      getAvailableCategories()
        .then((categories) => {
          setAvailableCategories(categories);
        })
        .catch((error) => {
          console.error("Ошибка загрузки категорий:", error);
        })
        .finally(() => {
          setIsLoadingCategories(false);
        });
    }
  }, [selectedTransaction, isDisputingCategory]);

  // Extract unique values for filters
  const categories = useMemo(
    () => Array.isArray(transactions) 
      ? Array.from(new Set(transactions.map((t) => t.category).filter((c): c is string => !!c)))
      : [],
    [transactions]
  );
  const currencies = useMemo(
    () => Array.isArray(transactions)
      ? Array.from(new Set(transactions.map((t) => t.currency)))
      : [],
    [transactions]
  );
  const accounts = useMemo(
    () => Array.isArray(transactions)
      ? Array.from(new Set(transactions.map((t) => t.account).filter((a): a is string => !!a)))
      : [],
    [transactions]
  );
  const sourceFiles = useMemo(
    () => Array.isArray(transactions)
      ? Array.from(new Set(transactions.map((t) => getSourceFile(t))))
      : [],
    [transactions]
  );

  // Вычисляем минимальную и максимальную даты для ограничения выбора
  const dateRange = useMemo(() => {
    if (!Array.isArray(transactions) || transactions.length === 0) {
      return { min: "", max: "" };
    }
    const dates = transactions.map((t) => t.date).filter(Boolean).sort();
    if (dates.length === 0) {
      return { min: "", max: "" };
    }
    return {
      min: dates[0],
      max: dates[dates.length - 1],
    };
  }, [transactions]);

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    if (!Array.isArray(transactions)) {
      return [];
    }
    let filtered = [...transactions];

    // Search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.description.toLowerCase().includes(query) ||
          (t.merchant && t.merchant.toLowerCase().includes(query))
      );
    }

    // Date range
    if (dateFrom) {
      filtered = filtered.filter((t) => t.date >= dateFrom);
    }
    if (dateTo) {
      filtered = filtered.filter((t) => t.date <= dateTo);
    }

    // Amount range
    if (amountMin) {
      filtered = filtered.filter((t) => getTransactionAmount(t) >= parseFloat(amountMin));
    }
    if (amountMax) {
      filtered = filtered.filter((t) => getTransactionAmount(t) <= parseFloat(amountMax));
    }

    // Transaction type
    if (transactionType === "expenses") {
      filtered = filtered.filter((t) => getTransactionAmount(t) < 0);
    } else if (transactionType === "income") {
      filtered = filtered.filter((t) => getTransactionAmount(t) > 0);
    }

    // Multi-select filters
    if (selectedCategories.length > 0) {
      filtered = filtered.filter((t) => t.category && selectedCategories.includes(t.category));
    }
    if (selectedCurrencies.length > 0) {
      filtered = filtered.filter((t) => selectedCurrencies.includes(t.currency));
    }
    if (selectedAccounts.length > 0) {
      filtered = filtered.filter((t) => t.account && selectedAccounts.includes(t.account));
    }
    if (selectedSourceFiles.length > 0) {
      filtered = filtered.filter((t) => selectedSourceFiles.includes(getSourceFile(t)));
    }

    return filtered;
  }, [
    transactions,
    searchQuery,
    dateFrom,
    dateTo,
    amountMin,
    amountMax,
    transactionType,
    selectedCategories,
    selectedCurrencies,
    selectedAccounts,
    selectedSourceFiles,
  ]);

  // Calculate total summaries (all transactions)
  const totalSummaries = useMemo(() => {
    const expenses = transactions
      .filter((t) => getTransactionAmount(t) < 0)
      .reduce((sum, t) => sum + Math.abs(getTransactionAmount(t)), 0);
    const income = transactions
      .filter((t) => getTransactionAmount(t) > 0)
      .reduce((sum, t) => sum + getTransactionAmount(t), 0);
    const expenseCount = transactions.filter((t) => getTransactionAmount(t) < 0).length;
    return {
      expenses,
      income,
      net: income - expenses,
      count: transactions.length,
      expenseCount,
    };
  }, [transactions]);

  // Calculate filtered summaries (with filters applied)
  const filteredSummaries = useMemo(() => {
    const expenses = filteredTransactions
      .filter((t) => getTransactionAmount(t) < 0)
      .reduce((sum, t) => sum + Math.abs(getTransactionAmount(t)), 0);
    const income = filteredTransactions
      .filter((t) => getTransactionAmount(t) > 0)
      .reduce((sum, t) => sum + getTransactionAmount(t), 0);
    const expenseTransactions = filteredTransactions.filter((t) => getTransactionAmount(t) < 0);
    const expenseCount = expenseTransactions.length;
    const averageCheck = expenseCount > 0 ? expenses / expenseCount : 0;
    return {
      expenses,
      income,
      net: income - expenses,
      count: filteredTransactions.length,
      expenseCount,
      averageCheck,
    };
  }, [filteredTransactions]);

  const sortedTransactions = useMemo(() => {
    const sorted = [...filteredTransactions];

    if (sortField === "date") {
      sorted.sort((a, b) => {
        if (a.date === b.date) return 0;
        if (sortDirection === "asc") {
          return a.date < b.date ? -1 : 1;
        }
        return a.date > b.date ? -1 : 1;
      });
    }

    if (sortField === "amount") {
      sorted.sort((a, b) => {
        const aValue = getTransactionAmount(a);
        const bValue = getTransactionAmount(b);
        if (sortDirection === "asc") {
          return aValue - bValue;
        }
        return bValue - aValue;
      });
    }

    return sorted;
  }, [filteredTransactions, sortField, sortDirection]);

  // Pagination
  const totalPages = Math.ceil(sortedTransactions.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedTransactions = sortedTransactions.slice(startIndex, endIndex);

  useEffect(() => {
    setCurrentPage(1);
  }, [sortField, sortDirection, filteredTransactions.length]);

  const resetFilters = () => {
    setSearchQuery("");
    if (dateRange.min && dateRange.max) {
      setDateFrom(dateRange.min);
      setDateTo(dateRange.max);
    } else {
      setDateFrom("");
      setDateTo("");
    }
    setAmountMin("");
    setAmountMax("");
    setTransactionType("all");
    setSelectedCategories([]);
    setSelectedCurrencies([]);
    setSelectedAccounts([]);
    setSelectedSourceFiles([]);
  };

  const exportToCSV = () => {
      const csv = Papa.unparse(
      filteredTransactions.map((t) => ({
        Дата: t.date,
        Время: t.time || "",
        Сумма: getTransactionAmount(t),
        Валюта: t.currency,
        Описание: t.description,
        Получатель: t.merchant || "",
        Категория: t.category || "",
        Счет: t.account || "",
        Файл: getSourceFile(t),
      }))
    );

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `transactions_${format(new Date(), "yyyy-MM-dd")}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };


  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.push("/")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Назад
          </Button>
          <div className="flex gap-2">
            <Button onClick={exportToCSV}>
              <Download className="mr-2 h-4 w-4" />
              Экспорт в CSV
            </Button>
          </div>
        </div>

        {/* Total Summaries */}
        <Card>
          <CardHeader>
            <CardTitle>Общая статистика</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <div>
                <Label className="text-muted-foreground text-xs">Всего расходов</Label>
                <div className="text-2xl font-bold text-red-600 mt-1">
                  {totalSummaries.expenses.toLocaleString("ru-RU", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>
              <div>
                <Label className="text-muted-foreground text-xs">Всего доходов</Label>
                <div className="text-2xl font-bold text-green-600 mt-1">
                  {totalSummaries.income.toLocaleString("ru-RU", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>
              <div>
                <Label className="text-muted-foreground text-xs">Баланс</Label>
                <div
                  className={`text-2xl font-bold mt-1 ${
                    totalSummaries.net >= 0 ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {totalSummaries.net >= 0 ? "+" : ""}
                  {totalSummaries.net.toLocaleString("ru-RU", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>
              <div>
                <Label className="text-muted-foreground text-xs">Количество операций</Label>
                <div className="text-2xl font-bold mt-1">{totalSummaries.count}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Фильтры</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <Label>Поиск</Label>
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Описание или получатель..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Дата от</Label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  min={dateRange.min}
                  max={dateTo || dateRange.max}
                />
              </div>

              <div className="space-y-2">
                <Label>Дата до</Label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  min={dateFrom || dateRange.min}
                  max={dateRange.max}
                />
              </div>

              <div className="space-y-2">
                <Label>Тип</Label>
                <Select
                  value={transactionType}
                  onValueChange={(value: "all" | "expenses" | "income") =>
                    setTransactionType(value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Все</SelectItem>
                    <SelectItem value="expenses">Расходы</SelectItem>
                    <SelectItem value="income">Доходы</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Сумма от</Label>
                <Input
                  type="number"
                  placeholder="Мин"
                  value={amountMin}
                  onChange={(e) => setAmountMin(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Сумма до</Label>
                <Input
                  type="number"
                  placeholder="Макс"
                  value={amountMax}
                  onChange={(e) => setAmountMax(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Валюта</Label>
                <div className="space-y-2 max-h-32 overflow-y-auto border rounded-md p-2">
                  {currencies.map((currency) => (
                    <div key={currency} className="flex items-center space-x-2">
                      <Checkbox
                        id={`currency-${currency}`}
                        checked={selectedCurrencies.includes(currency)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedCurrencies([...selectedCurrencies, currency]);
                          } else {
                            setSelectedCurrencies(selectedCurrencies.filter((c) => c !== currency));
                          }
                        }}
                      />
                      <label
                        htmlFor={`currency-${currency}`}
                        className="text-sm font-medium leading-none cursor-pointer"
                      >
                        {currency}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Категория</Label>
                <div className="space-y-2 max-h-32 overflow-y-auto border rounded-md p-2">
                  {categories.map((category) => (
                    <div key={category} className="flex items-center space-x-2">
                      <Checkbox
                        id={`category-${category}`}
                        checked={selectedCategories.includes(category)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedCategories([...selectedCategories, category]);
                          } else {
                            setSelectedCategories(selectedCategories.filter((c) => c !== category));
                          }
                        }}
                      />
                      <label
                        htmlFor={`category-${category}`}
                        className="text-sm font-medium leading-none cursor-pointer"
                      >
                        {category}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Счет</Label>
                <div className="space-y-2 max-h-32 overflow-y-auto border rounded-md p-2">
                  {accounts.map((account) => (
                    <div key={account} className="flex items-center space-x-2">
                      <Checkbox
                        id={`account-${account}`}
                        checked={selectedAccounts.includes(account)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedAccounts([...selectedAccounts, account]);
                          } else {
                            setSelectedAccounts(selectedAccounts.filter((a) => a !== account));
                          }
                        }}
                      />
                      <label
                        htmlFor={`account-${account}`}
                        className="text-sm font-medium leading-none cursor-pointer"
                      >
                        {account}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Исходный файл</Label>
                <div className="space-y-2 max-h-32 overflow-y-auto border rounded-md p-2">
                  {sourceFiles.map((file) => (
                    <div key={file} className="flex items-center space-x-2">
                      <Checkbox
                        id={`file-${file}`}
                        checked={selectedSourceFiles.includes(file)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedSourceFiles([...selectedSourceFiles, file]);
                          } else {
                            setSelectedSourceFiles(selectedSourceFiles.filter((f) => f !== file));
                          }
                        }}
                      />
                      <label
                        htmlFor={`file-${file}`}
                        className="text-sm font-medium leading-none cursor-pointer truncate"
                        title={file}
                      >
                        {file}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <Button variant="outline" onClick={resetFilters}>
              Сбросить фильтры
            </Button>
          </CardContent>
        </Card>

        {/* Filtered Summaries */}
        <Card>
          <CardHeader>
            <CardTitle>Статистика по фильтрам</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-5">
              <div>
                <Label className="text-muted-foreground text-xs">Расходы</Label>
                <div className="text-2xl font-bold text-red-600 mt-1">
                  {filteredSummaries.expenses.toLocaleString("ru-RU", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>
              <div>
                <Label className="text-muted-foreground text-xs">Доходы</Label>
                <div className="text-2xl font-bold text-green-600 mt-1">
                  {filteredSummaries.income.toLocaleString("ru-RU", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>
              <div>
                <Label className="text-muted-foreground text-xs">Баланс</Label>
                <div
                  className={`text-2xl font-bold mt-1 ${
                    filteredSummaries.net >= 0 ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {filteredSummaries.net >= 0 ? "+" : ""}
                  {filteredSummaries.net.toLocaleString("ru-RU", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>
              <div>
                <Label className="text-muted-foreground text-xs">Количество операций</Label>
                <div className="text-2xl font-bold mt-1">{filteredSummaries.count}</div>
              </div>
              <div>
                <Label className="text-muted-foreground text-xs">Средний чек</Label>
                <div className="text-2xl font-bold text-blue-600 mt-1">
                  {filteredSummaries.averageCheck > 0
                    ? filteredSummaries.averageCheck.toLocaleString("ru-RU", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                    : "—"}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Transactions List */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Операции</CardTitle>
              <div className="flex items-center gap-2">
                <Select
                  value={sortField}
                  onValueChange={(value: "date" | "amount") => setSortField(value)}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date">По дате</SelectItem>
                    <SelectItem value="amount">По сумме</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setSortDirection(sortDirection === "asc" ? "desc" : "asc")}
                  title={sortDirection === "asc" ? "По убыванию" : "По возрастанию"}
                >
                  {sortDirection === "asc" ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {paginatedTransactions.length > 0 ? (
                paginatedTransactions.map((transaction) => {
                  const amount = getTransactionAmount(transaction);
                  return (
                    <div
                      key={transaction.id}
                      className="border rounded-lg p-3 hover:bg-muted/50 cursor-pointer transition-colors"
                      onClick={() => setSelectedTransaction(transaction)}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-muted-foreground">
                              {format(new Date(transaction.date), "dd.MM.yyyy")}
                            </span>
                            {transaction.category && (
                              <span className="text-xs px-2 py-0.5 bg-muted rounded">
                                {transaction.category}
                              </span>
                            )}
                          </div>
                          <div className="font-medium truncate">
                            {transaction.description}
                          </div>
                          {transaction.merchant && (
                            <div className="text-sm text-muted-foreground truncate">
                              {transaction.merchant}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1 flex-shrink-0">
                          <span
                            className={`text-lg font-bold ${
                              amount < 0 ? "text-red-600" : "text-green-600"
                            }`}
                          >
                            {amount > 0 ? "+" : ""}
                            {amount.toLocaleString("ru-RU", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            {transaction.currency}
                          </span>
                          {transaction.account && (
                            <span className="text-xs text-muted-foreground">
                              {transaction.account}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="h-24 text-center flex items-center justify-center text-muted-foreground">
                  Нет результатов.
                </div>
              )}
            </div>

            <div className="flex items-center justify-between space-x-2 py-4">
              <div className="text-sm text-muted-foreground">
                Показано {paginatedTransactions.length} из {sortedTransactions.length} операций
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  Назад
                </Button>
                <span className="text-sm text-muted-foreground">
                  Страница {currentPage} из {totalPages || 1}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                  disabled={currentPage >= totalPages}
                >
                  Вперед
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transaction Details Dialog */}
      <Dialog
        open={!!selectedTransaction}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTransaction(null);
            setIsDisputingCategory(false);
            setNewCategory("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Детали операции</DialogTitle>
            <DialogDescription>
              {selectedTransaction?.description}
            </DialogDescription>
          </DialogHeader>
          {selectedTransaction && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Дата</Label>
                  <p className="font-medium">{selectedTransaction.date}</p>
                </div>
                {selectedTransaction.time && (
                  <div>
                    <Label className="text-muted-foreground">Время</Label>
                    <p className="font-medium">{selectedTransaction.time}</p>
                  </div>
                )}
                <div>
                  <Label className="text-muted-foreground">Сумма</Label>
                  <p
                    className={`font-medium ${
                      getTransactionAmount(selectedTransaction) < 0 ? "text-red-600" : "text-green-600"
                    }`}
                  >
                    {getTransactionAmount(selectedTransaction) > 0 ? "+" : ""}
                    {getTransactionAmount(selectedTransaction).toLocaleString("ru-RU", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    {selectedTransaction.currency}
                  </p>
                </div>
                {selectedTransaction.merchant && (
                  <div>
                    <Label className="text-muted-foreground">Получатель</Label>
                    <p className="font-medium">{selectedTransaction.merchant}</p>
                  </div>
                )}
                <div className="col-span-2">
                  <Label className="text-muted-foreground">Категория</Label>
                  {!isDisputingCategory ? (
                    <div className="flex items-center gap-2">
                      <p className="font-medium flex-1">
                        {selectedTransaction.category || "Не указана"}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsDisputingCategory(true);
                          setNewCategory(selectedTransaction.category || "");
                        }}
                      >
                        <Edit2 className="h-4 w-4 mr-1" />
                        Оспорить
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        {availableCategories.length > 0 ? (
                          <div className="flex-1 space-y-2">
                            <Select
                              value={newCategory}
                              onValueChange={setNewCategory}
                              disabled={isSubmittingDispute}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Выберите категорию" />
                              </SelectTrigger>
                              <SelectContent>
                                {availableCategories.map((cat) => (
                                  <SelectItem key={cat} value={cat}>
                                    {cat}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Input
                              value={newCategory}
                              onChange={(e) => setNewCategory(e.target.value)}
                              placeholder="Или введите свою категорию"
                              disabled={isSubmittingDispute}
                            />
                          </div>
                        ) : (
                          <Input
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value)}
                            placeholder="Введите новую категорию"
                            disabled={isSubmittingDispute}
                            className="flex-1"
                          />
                        )}
                        <Button
                          variant="default"
                          size="icon"
                          onClick={async () => {
                            if (!newCategory.trim()) {
                              return;
                            }
                            setIsSubmittingDispute(true);
                            try {
                              await disputeCategory(selectedTransaction, newCategory.trim());
                              // Обновляем категорию в локальном хранилище
                              const updatedTransactions = transactions.map((t) =>
                                t.id === selectedTransaction.id
                                  ? { ...t, category: newCategory.trim() }
                                  : t
                              );
                              setTransactions(updatedTransactions);
                              saveTransactions(updatedTransactions);
                              setSelectedTransaction({
                                ...selectedTransaction,
                                category: newCategory.trim(),
                              });
                              setIsDisputingCategory(false);
                              setNewCategory("");
                            } catch (error) {
                              console.error("Ошибка при оспаривании категории:", error);
                              alert(
                                error instanceof Error
                                  ? error.message
                                  : "Не удалось оспорить категорию"
                              );
                            } finally {
                              setIsSubmittingDispute(false);
                            }
                          }}
                          disabled={isSubmittingDispute || !newCategory.trim()}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => {
                            setIsDisputingCategory(false);
                            setNewCategory("");
                          }}
                          disabled={isSubmittingDispute}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      {isSubmittingDispute && (
                        <p className="text-sm text-muted-foreground">Отправка...</p>
                      )}
                    </div>
                  )}
                </div>
                {selectedTransaction.mcc && (
                  <div>
                    <Label className="text-muted-foreground">MCC</Label>
                    <p className="font-medium">{selectedTransaction.mcc}</p>
                  </div>
                )}
                {selectedTransaction.account && (
                  <div>
                    <Label className="text-muted-foreground">Счет</Label>
                    <p className="font-medium">{selectedTransaction.account}</p>
                  </div>
                )}
                <div>
                  <Label className="text-muted-foreground">Файл</Label>
                  <p className="font-medium">{getSourceFile(selectedTransaction)}</p>
                </div>
                {selectedTransaction.place_info && (
                  <div className="col-span-2">
                    <Label className="text-muted-foreground">Место</Label>
                    <p className="font-medium">
                      {selectedTransaction.place_info.formatted_address || 
                       `${selectedTransaction.place_info.city || ""} ${selectedTransaction.place_info.country || ""}`.trim() ||
                       "Не указано"}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}