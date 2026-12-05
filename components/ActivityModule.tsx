"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ListChecks,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  formatDuration,
  formatReadableDate,
  getTodayDateString,
  shiftDateString,
} from "@/lib/format";
import {
  ACTIVITY_CATEGORIES,
  type ActivitiesResponse,
  type ActivityStatus,
  type ActivitySummary,
  type DailyActivity,
} from "@/lib/types";

const STATUS_BADGE: Record<
  ActivityStatus,
  { label: string; className: string; next: ActivityStatus }
> = {
  todo: {
    label: "To Do",
    className: "bg-slate-100/90 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/90 dark:border-slate-700/25",
    next: "in_progress",
  },
  in_progress: {
    label: "Berjalan",
    className: "bg-amber-100/85 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 border-amber-200/90 dark:border-amber-400/25",
    next: "done",
  },
  done: {
    label: "Selesai",
    className: "bg-emerald-100/85 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/90 dark:border-emerald-400/25",
    next: "todo",
  },
};

const FILTER_CHIPS = ["Semua", ...ACTIVITY_CATEGORIES];

function computeLocalSummary(items: DailyActivity[]): ActivitySummary {
  const total = items.length;
  const doneCount = items.filter((a) => a.status === "done").length;
  const totalDurationMinutes = items.reduce((sum, a) => sum + (a.duration_minutes || 0), 0);
  const completionPercent = total > 0 ? Math.round((doneCount / total) * 100) : 0;
  return { total, doneCount, completionPercent, totalDurationMinutes };
}

export default function ActivityModule() {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString);
  const [activities, setActivities] = useState<DailyActivity[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("Semua");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Quick-add form state
  const [title, setTitle] = useState<string>("");
  const [category, setCategory] = useState<string>(ACTIVITY_CATEGORIES[0]);
  const [durationMinutes, setDurationMinutes] = useState<string>("30");
  const [note, setNote] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const summary = useMemo(() => computeLocalSummary(activities), [activities]);

  const filteredActivities = useMemo(() => {
    if (activeCategory === "Semua") return activities;
    return activities.filter((item) => item.category === activeCategory);
  }, [activities, activeCategory]);

  const fetchActivities = useCallback(async (date: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/activities?date=${encodeURIComponent(date)}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as ActivitiesResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Gagal memuat aktivitas harian.");
      }
      setActivities(json.activities);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat aktivitas harian.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActivities(selectedDate);
  }, [selectedDate, fetchActivities]);

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmed,
          category,
          activity_date: selectedDate,
          duration_minutes: Math.max(0, Number(durationMinutes) || 0),
          note: note.trim() || null,
        }),
      });
      const json = (await res.json()) as { activity?: DailyActivity; error?: string };
      if (!res.ok || !json.activity) {
        throw new Error(json.error || "Gagal menambahkan aktivitas.");
      }

      setActivities((prev) => [...prev, json.activity!]);
      setTitle("");
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambahkan aktivitas.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (activity: DailyActivity, nextStatus: ActivityStatus) => {
    setError(null);
    const previous = activities;

    // Optimistic UI update
    setActivities((curr) =>
      curr.map((item) =>
        item.id === activity.id ? { ...item, status: nextStatus } : item
      )
    );

    try {
      const res = await fetch(`/api/activities/${activity.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        throw new Error(json.error || "Gagal memperbarui status.");
      }
    } catch (err) {
      setActivities(previous);
      setError(err instanceof Error ? err.message : "Gagal memperbarui status.");
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    const previous = activities;
    setActivities((curr) => curr.filter((item) => item.id !== id));

    try {
      const res = await fetch(`/api/activities/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        throw new Error(json.error || "Gagal menghapus aktivitas.");
      }
    } catch (err) {
      setActivities(previous);
      setError(err instanceof Error ? err.message : "Gagal menghapus aktivitas.");
    }
  };

  const isToday = selectedDate === getTodayDateString();

  return (
    <section className="module-stack space-y-5 sm:space-y-7">
      {/* Header + Date Selector */}
      <div className="module-heading flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold tracking-[0.14em] text-blue-600/90 uppercase dark:text-blue-400/90">
            Rutinitas & Fokus
          </span>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100 sm:text-3xl">
            Daily Activity Tracker
          </h2>
          <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
            {formatReadableDate(selectedDate)}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDateString(d, -1))}
              aria-label="Hari sebelumnya"
              className="neu-btn flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl text-slate-700 dark:text-slate-200"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSelectedDate(getTodayDateString())}
              className={`h-10 flex-1 cursor-pointer rounded-2xl px-4 text-xs font-bold transition-colors sm:flex-none ${
                isToday ? "neu-tab-active" : "neu-btn text-slate-700 dark:text-slate-200"
              }`}
            >
              Hari Ini
            </button>

            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDateString(d, 1))}
              aria-label="Hari berikutnya"
              className="neu-btn flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl text-slate-700 dark:text-slate-200"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            aria-label="Pilih tanggal"
            className="neu-input h-10 w-full rounded-2xl px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 sm:w-auto"
          />
        </div>
      </div>

      {error && (
        <div className="liquid-glass animate-card-in rounded-2xl border-rose-200/80 dark:border-rose-400/25 bg-rose-50/75 dark:bg-rose-400/10 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Daily Progress Overview Card (Liquid Glass + Neumorphic Inset Track) */}
      <div className="liquid-glass liquid-glass-interactive card-accent-teal rounded-3xl p-5 sm:p-6">
        <div className="module-heading flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Progres Harian
              </span>
              {summary.total > 0 && summary.completionPercent === 100 && (
                <span className="animate-card-in inline-flex items-center gap-1 rounded-full bg-emerald-100/90 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                  <Sparkles className="h-3 w-3" />
                  Target Tercapai
                </span>
              )}
            </div>
            <div className="mt-1.5 flex items-baseline gap-2.5">
              <span className="text-3xl font-extrabold text-slate-800 tabular-nums dark:text-slate-100 sm:text-4xl">
                {summary.completionPercent}%
              </span>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                ({summary.doneCount} dari {summary.total} selesai)
              </span>
            </div>
          </div>

          <div className="neu-card-sm inline-flex w-fit items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <span>Total Durasi: {formatDuration(summary.totalDurationMinutes)}</span>
          </div>
        </div>

        {/* Neumorphic Inset Progress Bar Track with Smooth Luminous Sheen */}
        <div className="neu-inset mt-5 h-4 w-full overflow-hidden rounded-full p-0.5">
          <div
            className={`h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-teal-400 shadow-[0_0_16px_rgba(59,130,246,0.45)] transition-all duration-700 ease-out dark:shadow-[0_0_20px_rgba(96,165,250,0.55)] ${
              summary.completionPercent > 0 ? "progress-sheen" : ""
            }`}
            style={{ width: `${summary.completionPercent}%` }}
          />
        </div>
      </div>

      {/* Quick-Add Activity Form */}
      <form onSubmit={handleAddActivity} className="neu-card rounded-3xl p-5 sm:p-6">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Tambah Aktivitas Baru</h3>
        <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="sm:col-span-2 lg:col-span-5">
            <input
              type="text"
              required
              maxLength={160}
              placeholder="Apa target aktivitas hari ini?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="neu-input w-full rounded-2xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="neu-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100"
            >
              {ACTIVITY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <input
              type="number"
              min={0}
              max={1440}
              placeholder="Menit"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              aria-label="Durasi dalam menit"
              className="neu-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 tabular-nums placeholder:text-slate-400 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="neu-btn-primary flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {submitting ? "..." : "Tambah"}
            </button>
          </div>
        </div>

        <div className="mt-3">
          <input
            type="text"
            maxLength={400}
            placeholder="Catatan singkat (opsional)..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="neu-input w-full rounded-2xl px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
        </div>
      </form>

      {/* Category Filter Chips (Horizontal swipeable on mobile, wrapped on sm+) */}
      <div className="filter-chip-strip no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible">
        {FILTER_CHIPS.map((chip) => {
          const isActive = activeCategory === chip;
          return (
            <button
              key={chip}
              type="button"
              onClick={() => setActiveCategory(chip)}
              className={`h-9 shrink-0 cursor-pointer rounded-full px-4 text-xs font-bold transition-colors duration-200 sm:h-8 ${
                isActive ? "neu-tab-active" : "neu-btn text-slate-600 dark:text-slate-300"
              }`}
            >
              {chip}
            </button>
          );
        })}
      </div>

      {/* Interactive Checklist Cards (Compact scrollable panel on desktop, natural flow on mobile) */}
      <div className="custom-scrollbar space-y-3 lg:max-h-[500px] lg:overflow-y-auto lg:pr-1.5">
        {loading ? (
          [1, 2, 3].map((i) => (
            <div key={i} className="neu-inset shimmer-skeleton h-20 rounded-2xl" />
          ))
        ) : filteredActivities.length === 0 ? (
          <div className="liquid-glass flex flex-col items-center justify-center rounded-3xl px-4 py-14 text-center">
            <div className="neu-card-sm flex h-12 w-12 items-center justify-center rounded-2xl text-slate-400">
              <ListChecks className="h-6 w-6" />
            </div>
            <p className="mt-3.5 text-sm font-bold text-slate-700 dark:text-slate-200">
              Belum ada aktivitas pada kategori ini
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
              Tambahkan rutinitas atau target harian Anda di atas untuk mulai melacak progres.
            </p>
          </div>
        ) : (
          filteredActivities.map((item, idx) => {
            const isDone = item.status === "done";
            const badge = STATUS_BADGE[item.status];

            return (
              <div
                key={item.id}
                style={{ animationDelay: `${Math.min(idx * 35, 280)}ms` }}
                className={`liquid-glass liquid-glass-interactive animate-card-in flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between ${
                  isDone ? "opacity-75" : ""
                }`}
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  {/* Interactive Tactile Checkbox with Spring Pop */}
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateStatus(item, isDone ? "todo" : "done")
                    }
                    aria-label={
                      isDone ? "Tandai belum selesai" : "Tandai selesai"
                    }
                    className={`mt-0.5 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-all duration-200 ${
                      isDone
                        ? "animate-check-pop bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_4px_12px_rgba(37,99,235,0.35)]"
                        : "neu-inset text-transparent hover:border-blue-400"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-bold transition-all duration-200 sm:text-base ${
                        isDone ? "text-slate-400 line-through" : "text-slate-800 dark:text-slate-100"
                      }`}
                    >
                      {item.title}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-blue-100/80 dark:bg-blue-400/15 px-2.5 py-0.5 font-semibold text-blue-700 dark:text-blue-300">
                        {item.category}
                      </span>
                      {item.duration_minutes > 0 && (
                        <span className="inline-flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400">
                          <Clock className="h-3 w-3" />
                          {formatDuration(item.duration_minutes)}
                        </span>
                      )}
                      {item.note && (
                        <span className="truncate text-slate-500 dark:text-slate-400">· {item.note}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-end gap-2 border-t border-white/60 dark:border-white/10 pt-2.5 sm:border-t-0 sm:pt-0">
                  {/* Status Cycle Pill */}
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(item, badge.next)}
                    title="Klik untuk ganti status"
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-bold transition-all hover:scale-105 ${badge.className}`}
                  >
                    {badge.label}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label="Hapus aktivitas"
                    className="neu-btn flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
