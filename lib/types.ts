export type TransactionType = "income" | "expense" | "saving";

export interface Transaction {
  id: string;
  type: TransactionType;
  category: string;
  amount: number;
  note: string | null;
  transaction_date: string;
  created_at: string;
}

export interface TransactionSummary {
  totalIncome: number;
  totalExpense: number;
  totalSaving: number;
  balance: number;
  savingRatioPercent: number;
  weeklyBudgetRemaining: number;
  overallBalance: number;
  overallSaving: number;
}

export interface TransactionsResponse {
  month: string;
  transactions: Transaction[];
  summary: TransactionSummary;
}

export type ActivityStatus = "todo" | "in_progress" | "done";

export interface DailyActivity {
  id: string;
  title: string;
  category: string;
  activity_date: string;
  duration_minutes: number;
  status: ActivityStatus;
  note: string | null;
  created_at: string;
}

export interface ActivitySummary {
  total: number;
  doneCount: number;
  completionPercent: number;
  totalDurationMinutes: number;
}

export interface ActivitiesResponse {
  date: string;
  activities: DailyActivity[];
  summary: ActivitySummary;
}

export type NewsCategory = "umum" | "riset" | "teknologi" | "bigtech" | "manufaktur" | "saham";

export type NewsRegion = "semua" | "timur_tengah" | "china" | "amerika" | "eropa";

export interface NewsItem {
  id: string;
  title: string;
  link: string;
  source: string;
  publishedAt: string | null;
  snippet: string;
  category: NewsCategory;
}

export interface NewsResponse {
  category: NewsCategory;
  region?: NewsRegion;
  activeSource?: string;
  fetchedAt: string;
  items: NewsItem[];
  sourcesUsed: string[];
  failedSources: string[];
}

export interface NewsSummaryResponse {
  category: NewsCategory;
  summary: string[];
  generatedAt: string;
}

export type CommandView = "finance" | "activity" | "news";

export const TRANSACTION_CATEGORIES: readonly string[] = [
  "Kos & Utilitas",
  "Langganan AI",
  "Makan & Harian",
  "Transport & Hiburan",
  "Deposito/Investasi",
  "Gaji/Tambahan",
] as const;

export const ACTIVITY_CATEGORIES: readonly string[] = [
  "Kerja/Proyek",
  "Belajar ML/Tech",
  "Olahraga",
  "Personal",
] as const;
