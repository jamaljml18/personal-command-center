import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { Transaction, TransactionSummary, TransactionType } from "@/lib/types";

export const dynamic = "force-dynamic";

const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const VALID_TYPES: ReadonlySet<string> = new Set(["income", "expense", "saving"]);

function getCurrentMonthUTC(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function getMonthRange(month: string): { startDate: string; nextMonthStart: string } {
  const [year, m] = month.split("-").map(Number);
  const startDate = `${year}-${String(m).padStart(2, "0")}-01`;
  const nextYear = m === 12 ? year + 1 : year;
  const nextMonth = m === 12 ? 1 : m + 1;
  const nextMonthStart = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
  return { startDate, nextMonthStart };
}

function computeSummary(
  transactions: Transaction[],
  month: string,
  allTransactions: { type: TransactionType; amount: number }[]
): TransactionSummary {
  let totalIncome = 0;
  let totalExpense = 0;
  let totalSaving = 0;

  for (const tx of transactions) {
    if (tx.type === "income") totalIncome += tx.amount;
    else if (tx.type === "expense") totalExpense += tx.amount;
    else if (tx.type === "saving") totalSaving += tx.amount;
  }

  let overallIncome = 0;
  let overallExpense = 0;
  let overallSaving = 0;

  for (const tx of allTransactions) {
    if (tx.type === "income") overallIncome += tx.amount;
    else if (tx.type === "expense") overallExpense += tx.amount;
    else if (tx.type === "saving") overallSaving += tx.amount;
  }

  const balance = totalIncome - totalExpense - totalSaving;
  const overallBalance = overallIncome - overallExpense - overallSaving;
  const savingRatioPercent =
    totalIncome > 0 ? Math.round((totalSaving / totalIncome) * 1000) / 10 : 0;

  const [year, m] = month.split("-").map(Number);
  const daysInMonth = new Date(year, m, 0).getDate();
  const now = new Date();
  const isCurrentMonth =
    now.getFullYear() === year && now.getMonth() + 1 === m;
  const remainingDays = isCurrentMonth
    ? Math.max(1, daysInMonth - now.getDate() + 1)
    : daysInMonth;
  const remainingWeeks = Math.max(1, Math.ceil(remainingDays / 7));
  const weeklyBudgetRemaining = Math.round(balance / remainingWeeks);

  return {
    totalIncome,
    totalExpense,
    totalSaving,
    balance,
    savingRatioPercent,
    weeklyBudgetRemaining,
    overallBalance,
    overallSaving,
  };
}

export async function GET(request: NextRequest) {
  try {
    const rawMonth = request.nextUrl.searchParams.get("month");
    const month = rawMonth && MONTH_REGEX.test(rawMonth) ? rawMonth : getCurrentMonthUTC();

    if (rawMonth && !MONTH_REGEX.test(rawMonth)) {
      return NextResponse.json(
        { error: "Format parameter month harus YYYY-MM." },
        { status: 400 }
      );
    }

    const { startDate, nextMonthStart } = getMonthRange(month);
    const supabase = getSupabaseAdmin();

    const [monthlyRes, overallRes] = await Promise.all([
      supabase
        .from("transactions")
        .select("id, type, category, amount, note, transaction_date, created_at")
        .gte("transaction_date", startDate)
        .lt("transaction_date", nextMonthStart)
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase.from("transactions").select("type, amount"),
    ]);

    if (monthlyRes.error) {
      return NextResponse.json(
        { error: `Gagal memuat transaksi: ${monthlyRes.error.message}` },
        { status: 500 }
      );
    }

    if (overallRes.error) {
      return NextResponse.json(
        { error: `Gagal memuat total saldo keseluruhan: ${overallRes.error.message}` },
        { status: 500 }
      );
    }

    const transactions = (monthlyRes.data ?? []) as Transaction[];
    const allTransactions = (overallRes.data ?? []) as {
      type: TransactionType;
      amount: number;
    }[];
    const summary = computeSummary(transactions, month, allTransactions);

    return NextResponse.json({
      month,
      transactions,
      summary,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Terjadi kesalahan server.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const type = typeof body?.type === "string" ? body.type.trim() : "";
    const category = typeof body?.category === "string" ? body.category.trim() : "";
    const rawAmount = Number(body?.amount);
    const amount = Number.isFinite(rawAmount) ? Math.round(rawAmount) : NaN;
    const note =
      typeof body?.note === "string" && body.note.trim().length > 0
        ? body.note.trim().slice(0, 300)
        : null;
    const transactionDate =
      typeof body?.transaction_date === "string" && DATE_REGEX.test(body.transaction_date)
        ? body.transaction_date
        : new Date().toISOString().slice(0, 10);

    if (!VALID_TYPES.has(type)) {
      return NextResponse.json(
        { error: "Tipe transaksi harus salah satu dari: income, expense, atau saving." },
        { status: 400 }
      );
    }

    if (!category || category.length > 80) {
      return NextResponse.json(
        { error: "Kategori transaksi wajib diisi (maks. 80 karakter)." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Nominal transaksi harus berupa angka bulat positif (> 0)." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("transactions")
      .insert({
        type: type as TransactionType,
        category,
        amount,
        note,
        transaction_date: transactionDate,
      })
      .select("id, type, category, amount, note, transaction_date, created_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: `Gagal menyimpan transaksi: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ transaction: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Payload tidak valid.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
