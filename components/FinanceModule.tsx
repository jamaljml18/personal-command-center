"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Calendar,
  Landmark,
  PiggyBank,
  Plus,
  RefreshCw,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  formatRupiah,
  formatShortDate,
  getCurrentMonthString,
  getTodayDateString,
} from "@/lib/format";
import {
  TRANSACTION_CATEGORIES,
  type Transaction,
  type TransactionSummary,
  type TransactionsResponse,
  type TransactionType,
} from "@/lib/types";

const DEFAULT_SUMMARY: TransactionSummary = {
  totalIncome: 0,
  totalExpense: 0,
  totalSaving: 0,
  balance: 0,
  savingRatioPercent: 0,
  weeklyBudgetRemaining: 0,
  overallBalance: 0,
  overallSaving: 0,
};

const TYPE_CONFIG: Record<
  TransactionType,
  {
    label: string;
    pillClass: string;
    amountClass: string;
    prefix: string;
    defaultCategory: string;
  }
> = {
  expense: {
    label: "Pengeluaran",
    pillClass: "bg-rose-100/80 dark:bg-rose-400/15 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-400/25",
    amountClass: "text-rose-600 dark:text-rose-400",
    prefix: "-",
    defaultCategory: "Makan & Harian",
  },
  income: {
    label: "Pemasukan",
    pillClass: "bg-emerald-100/80 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-400/25",
    amountClass: "text-emerald-600 dark:text-emerald-400",
    prefix: "+",
    defaultCategory: "Gaji/Tambahan",
  },
  saving: {
    label: "Tabungan",
    pillClass: "bg-indigo-100/80 dark:bg-indigo-400/15 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-400/25",
    amountClass: "text-indigo-600 dark:text-indigo-400",
    prefix: "→ ",
    defaultCategory: "Deposito/Investasi",
  },
};

export default function FinanceModule() {
  const [month, setMonth] = useState<string>(getCurrentMonthString);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<TransactionSummary>(DEFAULT_SUMMARY);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Quick-add form state
  const [type, setType] = useState<TransactionType>("expense");
  const [category, setCategory] = useState<string>("Makan & Harian");
  const [amount, setAmount] = useState<string>("");
  const [transactionDate, setTransactionDate] = useState<string>(getTodayDateString);
  const [note, setNote] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [listFilter, setListFilter] = useState<"all" | TransactionType>("all");

  const fetchTransactions = useCallback(async (targetMonth: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/transactions?month=${encodeURIComponent(targetMonth)}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as TransactionsResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Gagal memuat data keuangan.");
      }
      setTransactions(json.transactions);
      setSummary(json.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan saat memuat data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransactions(month);
  }, [month, fetchTransactions]);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setCategory(TYPE_CONFIG[nextType].defaultCategory);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(amount.replace(/[^\d]/g, ""));
    if (!Number.isInteger(parsedAmount) || parsedAmount <= 0) {
      setError("Masukkan nominal lebih dari 0.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          category,
          amount: parsedAmount,
          note: note.trim() || null,
          transaction_date: transactionDate,
        }),
      });
      const json = (await res.json()) as { transaction?: Transaction; error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Gagal menyimpan transaksi.");
      }

      setAmount("");
      setNote("");
      const txMonth = transactionDate.slice(0, 7);
      if (txMonth !== month) {
        setMonth(txMonth);
      } else {
        await fetchTransactions(month);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan transaksi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setError(null);
    const prevTransactions = transactions;
    setTransactions((curr) => curr.filter((tx) => tx.id !== id));

    try {
      const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        throw new Error(json.error || "Gagal menghapus transaksi.");
      }
      await fetchTransactions(month);
    } catch (err) {
      setTransactions(prevTransactions);
      setError(err instanceof Error ? err.message : "Gagal menghapus transaksi.");
    } finally {
      setDeletingId(null);
    }
  };

  const expenseRatio =
    summary.totalIncome > 0
      ? Math.min(100, Math.round((summary.totalExpense / summary.totalIncome) * 100))
      : 0;

  const visibleTransactions =
    listFilter === "all"
      ? transactions
      : transactions.filter((tx) => tx.type === listFilter);

  return (
    <section className="module-stack space-y-5 sm:space-y-7">
      {/* Header & Month Picker */}
      <div className="module-heading flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold tracking-[0.14em] text-blue-600/90 uppercase dark:text-blue-400/90">
            Ringkasan Bulanan
          </span>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100 sm:text-3xl">
            Pelacak Keuangan Pribadi
          </h2>
          <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
            Pantau arus kas, rasio tabungan, dan sisa budget mingguan Anda.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex flex-1 items-center sm:flex-none">
            <Calendar className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-500 dark:text-slate-400" />
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              aria-label="Pilih bulan"
              className="neu-input h-11 w-full rounded-2xl py-2.5 pr-3.5 pl-10 text-sm font-semibold text-slate-700 dark:text-slate-200 sm:w-auto"
            />
          </div>
          <button
            type="button"
            onClick={() => fetchTransactions(month)}
            disabled={loading}
            title="Muat ulang"
            aria-label="Muat ulang transaksi"
            className="neu-btn flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl text-slate-600 disabled:opacity-50 dark:text-slate-300"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="liquid-glass animate-card-in rounded-2xl border-rose-200/80 dark:border-rose-400/25 bg-rose-50/75 dark:bg-rose-400/10 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* 4 Equal-Height Liquid Glass Summary Cards (Overall + Monthly) */}
      <div className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Sisa Saldo Keseluruhan (All-Time) */}
        <div className="liquid-glass liquid-glass-interactive card-accent-teal animate-card-in group flex h-full flex-col justify-between rounded-3xl p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Saldo Keseluruhan
              </span>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500/20 to-blue-500/20 text-teal-600 ring-1 ring-white/85 transition-transform duration-300 group-hover:scale-110 dark:from-teal-400/20 dark:to-blue-400/20 dark:text-teal-300 dark:ring-teal-300/20 dark:shadow-[0_0_16px_-4px_rgba(45,212,191,0.45)]">
                <Landmark className="h-4 w-4" />
              </div>
            </div>
            <p
              className={`mt-3.5 break-words text-2xl font-extrabold tracking-tight tabular-nums ${
                summary.overallBalance < 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-800 dark:text-slate-100"
              }`}
            >
              {formatRupiah(summary.overallBalance)}
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/70 pt-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
            <span>Total Tabungan</span>
            <span className="font-bold text-teal-700 tabular-nums dark:text-teal-300">
              {formatRupiah(summary.overallSaving)}
            </span>
          </div>
        </div>

        {/* Card 2: Sisa Saldo Bulan Ini */}
        <div
          className="liquid-glass liquid-glass-interactive animate-card-in group flex h-full flex-col justify-between rounded-3xl p-5"
          style={{ animationDelay: "50ms" }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Saldo Bulan Ini
              </span>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 text-blue-600 ring-1 ring-white/85 transition-transform duration-300 group-hover:scale-110 dark:from-blue-400/20 dark:to-indigo-400/20 dark:text-blue-300 dark:ring-blue-300/20 dark:shadow-[0_0_16px_-4px_rgba(59,130,246,0.45)]">
                <Wallet className="h-4 w-4" />
              </div>
            </div>
            <p
              className={`mt-3.5 break-words text-2xl font-extrabold tracking-tight tabular-nums ${
                summary.balance < 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-800 dark:text-slate-100"
              }`}
            >
              {formatRupiah(summary.balance)}
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-1.5 border-t border-white/70 pt-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300">
              <TrendingUp className="h-3.5 w-3.5 shrink-0" />
              {formatRupiah(summary.totalIncome)}
            </span>
            <span className="rounded-full bg-white/70 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
              {formatRupiah(summary.weeklyBudgetRemaining)}/mgg
            </span>
          </div>
        </div>

        {/* Card 3: Total Pengeluaran Bulan Ini */}
        <div
          className="liquid-glass liquid-glass-interactive card-accent-rose animate-card-in group flex h-full flex-col justify-between rounded-3xl p-5"
          style={{ animationDelay: "100ms" }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Pengeluaran Bulan Ini
              </span>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500/20 to-orange-400/20 text-rose-600 ring-1 ring-white/85 transition-transform duration-300 group-hover:scale-110 dark:from-rose-400/20 dark:to-orange-400/20 dark:text-rose-300 dark:ring-rose-300/20 dark:shadow-[0_0_16px_-4px_rgba(251,113,133,0.45)]">
                <TrendingDown className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3.5 break-words text-2xl font-extrabold tracking-tight text-slate-800 tabular-nums dark:text-slate-100">
              {formatRupiah(summary.totalExpense)}
            </p>
          </div>
          <div className="mt-4 border-t border-white/70 pt-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
            {summary.totalIncome > 0 ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-medium">
                  <span>Porsi pemasukan</span>
                  <span className="font-bold text-rose-600 tabular-nums dark:text-rose-400">{expenseRatio}%</span>
                </div>
                <div className="neu-inset h-1.5 w-full overflow-hidden rounded-full">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-400 to-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.45)] transition-all duration-500"
                    style={{ width: `${expenseRatio}%` }}
                  />
                </div>
              </div>
            ) : (
              <span>Belum ada pemasukan bulan ini</span>
            )}
          </div>
        </div>

        {/* Card 4: Rasio Tabungan % Bulan Ini */}
        <div
          className="liquid-glass liquid-glass-interactive card-accent-indigo animate-card-in group flex h-full flex-col justify-between rounded-3xl p-5"
          style={{ animationDelay: "150ms" }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Rasio Tabungan
              </span>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-400/20 text-indigo-600 ring-1 ring-white/85 transition-transform duration-300 group-hover:scale-110 dark:from-indigo-400/20 dark:to-violet-400/20 dark:text-indigo-300 dark:ring-indigo-300/20 dark:shadow-[0_0_16px_-4px_rgba(129,140,248,0.45)]">
                <PiggyBank className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3.5 text-2xl font-extrabold tracking-tight text-slate-800 tabular-nums dark:text-slate-100">
              {summary.savingRatioPercent}%
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/70 pt-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
            <span>Tabungan Bulan Ini</span>
            <span className="font-bold text-indigo-700 tabular-nums dark:text-indigo-300">
              {formatRupiah(summary.totalSaving)}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Grid: Equal-Height Form & Transaction List on Desktop */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Neumorphic Quick-Add Form */}
        <div className="neu-card flex flex-col rounded-3xl p-5 sm:p-6 lg:col-span-5 lg:h-[516px]">
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Catat Transaksi Cepat</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Otomatis tercatat ke tanggal hari ini atau pilih tanggal lain.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-1 flex-col justify-between gap-4">
            <div className="space-y-4">
            {/* Tactile Sliding Type Selector */}
            <div className="segment-track neu-inset grid grid-cols-3 gap-1.5 rounded-2xl p-1.5">
              <span
                aria-hidden="true"
                className="segment-indicator"
                style={{
                  transform: `translateX(calc(${(["expense", "income", "saving"] as TransactionType[]).indexOf(type)} * (100% + 6px)))`,
                }}
              />
              {(["expense", "income", "saving"] as TransactionType[]).map((itemType) => {
                const active = type === itemType;
                return (
                  <button
                    key={itemType}
                    type="button"
                    onClick={() => handleTypeChange(itemType)}
                    className={`relative z-10 cursor-pointer rounded-xl py-2.5 text-xs font-bold transition-colors duration-200 ${
                      active
                        ? "text-blue-700 dark:text-blue-300"
                        : "text-slate-600 hover:text-slate-800 dark:text-slate-300 dark:hover:text-slate-100"
                    }`}
                  >
                    {TYPE_CONFIG[itemType].label}
                  </button>
                );
              })}
            </div>

            {/* Category */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="neu-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100"
              >
                {TRANSACTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Amount & Date */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Nominal (Rp)
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  required
                  placeholder="50000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="neu-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 tabular-nums placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Tanggal
                </label>
                <input
                  type="date"
                  required
                  value={transactionDate}
                  onChange={(e) => setTransactionDate(e.target.value)}
                  className="neu-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Note */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                maxLength={300}
                placeholder="Contoh: Makan siang, bayar kos, top up reksadana..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="neu-input w-full rounded-2xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="neu-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {submitting ? "Menyimpan..." : "Tambah Transaksi"}
            </button>
          </form>
        </div>

        {/* Transaction List (Equal height with form on desktop, natural flow on mobile) */}
        <div className="liquid-glass flex flex-col rounded-3xl p-5 sm:p-6 lg:col-span-7 lg:h-[516px]">
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Riwayat Transaksi</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {visibleTransactions.length} dari {transactions.length} transaksi pada bulan {month}
              </p>
            </div>

            <div className="filter-chip-strip no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto sm:overflow-visible">
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "expense", label: "Keluar" },
                  { id: "income", label: "Masuk" },
                  { id: "saving", label: "Tabung" },
                ] as const
              ).map((tab) => {
                const active = listFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setListFilter(tab.id)}
                    className={`h-8 shrink-0 cursor-pointer rounded-full px-3.5 text-xs font-bold transition-colors sm:h-auto sm:px-3 sm:py-1 sm:text-[11px] ${
                      active
                        ? "neu-tab-active"
                        : "neu-btn text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-100"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="custom-scrollbar mt-4 min-h-0 flex-1 space-y-2.5 py-0.5 lg:overflow-y-auto lg:pr-1.5">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="neu-inset shimmer-skeleton h-16 rounded-2xl"
                  />
                ))}
              </div>
            ) : visibleTransactions.length === 0 ? (
              <div className="neu-inset flex flex-col items-center justify-center rounded-2xl px-4 py-14 text-center">
                <div className="neu-card-sm flex h-12 w-12 items-center justify-center rounded-2xl text-slate-400">
                  <Wallet className="h-6 w-6" />
                </div>
                <p className="mt-3.5 text-sm font-bold text-slate-700 dark:text-slate-200">
                  {transactions.length === 0
                    ? "Belum ada transaksi bulan ini"
                    : "Tidak ada transaksi pada filter ini"}
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                  {transactions.length === 0
                    ? "Mulai catat pemasukan, pengeluaran, atau tabungan di form sebelah kiri."
                    : "Pilih filter lain atau klik Semua untuk melihat seluruh transaksi."}
                </p>
              </div>
            ) : (
              visibleTransactions.map((tx, idx) => {
                const cfg = TYPE_CONFIG[tx.type];
                const TypeIcon =
                  tx.type === "income"
                    ? ArrowUpCircle
                    : tx.type === "saving"
                      ? PiggyBank
                      : ArrowDownCircle;

                return (
                  <div
                    key={tx.id}
                    style={{ animationDelay: `${Math.min(idx * 35, 280)}ms` }}
                    className="neu-card-sm animate-card-in flex flex-col gap-3 rounded-2xl px-4 py-3.5 hover:-translate-y-0.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${cfg.pillClass}`}
                      >
                        <TypeIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                            {tx.category}
                          </span>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cfg.pillClass}`}
                          >
                            {cfg.label}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {formatShortDate(tx.transaction_date)}
                          {tx.note ? ` · ${tx.note}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200/60 dark:border-slate-700/25 pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
                      <span
                        className={`text-sm font-bold tabular-nums sm:text-base ${cfg.amountClass}`}
                      >
                        {cfg.prefix}
                        {formatRupiah(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(tx.id)}
                        disabled={deletingId === tx.id}
                        aria-label="Hapus transaksi"
                        className="neu-btn flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
