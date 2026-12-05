"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Cpu,
  Check,
  GraduationCap,
  ExternalLink,
  Factory,
  Globe2,
  MapPin,
  Radio,
  RefreshCw,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import { formatRelativeTime } from "@/lib/format";
import { getNewsSourceLabel, NEWS_CATEGORY_META, RSS_SOURCES, UMUM_REGION_META } from "@/lib/rss-sources";
import type {
  NewsCategory,
  NewsItem,
  NewsRegion,
  NewsResponse,
  NewsSummaryResponse,
} from "@/lib/types";

const CATEGORY_TABS: {
  id: NewsCategory;
  caption: string;
  icon: typeof Globe2;
}[] = [
  { id: "umum", caption: "Dunia & geopolitik", icon: Globe2 },
  { id: "riset", caption: "Kampus & penemuan", icon: GraduationCap },
  { id: "teknologi", caption: "Produk & engineering", icon: Cpu },
  { id: "bigtech", caption: "AI & perusahaan", icon: Sparkles },
  { id: "manufaktur", caption: "Pabrik & rantai pasok", icon: Factory },
  { id: "saham", caption: "Pasar & investasi", icon: TrendingUp },
];

const REGION_CHIPS: NewsRegion[] = [
  "semua",
  "timur_tengah",
  "china",
  "amerika",
  "eropa",
];

export default function NewsRadarModule() {
  const [category, setCategory] = useState<NewsCategory>("umum");
  const [region, setRegion] = useState<NewsRegion>("semua");
  const [selectedSource, setSelectedSource] = useState<string>("Semua");

  const [items, setItems] = useState<NewsItem[]>([]);
  const [availableSources, setAvailableSources] = useState<string[]>([]);
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const [loadingNews, setLoadingNews] = useState<boolean>(true);
  const [newsError, setNewsError] = useState<string | null>(null);

  // AI Summary cache keyed by `${category}:${region}:${selectedSource}`
  const [summaries, setSummaries] = useState<
    Record<string, { points: string[]; generatedAt: string }>
  >({});
  const [summarizing, setSummarizing] = useState<boolean>(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const summaryKey =
    category === "umum"
      ? `${category}:${region}:${selectedSource}`
      : `${category}:${selectedSource}`;

  const newsRequestId = useRef(0);

  const fetchNews = useCallback(
    async (
      targetCategory: NewsCategory,
      targetRegion: NewsRegion,
      targetSource: string
    ) => {
      const requestId = ++newsRequestId.current;
      setLoadingNews(true);
      setNewsError(null);
      setSummaryError(null);
      try {
        const params = new URLSearchParams({ category: targetCategory });
        if (targetCategory === "umum") {
          params.set("region", targetRegion);
        }
        if (targetSource !== "Semua") {
          params.set("source", targetSource);
        }

        const res = await fetch(`/api/news?${params.toString()}`);
        const json = (await res.json()) as NewsResponse & { error?: string };
        if (!res.ok) {
          throw new Error(json.error || "Gagal memuat berita RSS.");
        }

        if (requestId !== newsRequestId.current) return;
        setItems(json.items);
        if (targetSource === "Semua") {
          // Respect the configured editorial order even if a cached response uses an older order.
          const activeSources = new Set(json.sourcesUsed);
          setAvailableSources(
            targetCategory === "riset"
              ? RSS_SOURCES.riset.filter((source) => activeSources.has(source.name)).map((source) => source.name)
              : json.sourcesUsed
          );
          setFailedSources(json.failedSources);
        }
      } catch (err) {
        if (requestId !== newsRequestId.current) return;
        setNewsError(err instanceof Error ? err.message : "Gagal memuat berita RSS.");
        setItems([]);
      } finally {
        if (requestId === newsRequestId.current) setLoadingNews(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchNews(category, region, selectedSource);
    return () => { newsRequestId.current += 1; };
  }, [category, region, selectedSource, fetchNews]);

  const handleSelectCategory = (nextCategory: NewsCategory) => {
    if (nextCategory === category) return;
    newsRequestId.current += 1;
    setItems([]);
    setAvailableSources([]);
    setFailedSources([]);
    setLoadingNews(true);
    setCategory(nextCategory);
    setSelectedSource("Semua");
  };

  const handleSelectRegion = (nextRegion: NewsRegion) => {
    if (nextRegion === region) return;
    newsRequestId.current += 1;
    setItems([]);
    setAvailableSources([]);
    setFailedSources([]);
    setLoadingNews(true);
    setRegion(nextRegion);
    setSelectedSource("Semua");
  };

  const handleSummarize = async () => {
    if (items.length === 0 || summarizing) return;
    setSummarizing(true);
    setSummaryError(null);
    try {
      const res = await fetch("/api/news/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          items: items.map((item) => ({
            title: item.title,
            source: item.source,
            snippet: item.snippet,
          })),
        }),
      });
      const json = (await res.json()) as NewsSummaryResponse & { error?: string };
      if (!res.ok || !json.summary) {
        throw new Error(json.error || "Gagal membuat ringkasan AI.");
      }

      setSummaries((prev) => ({
        ...prev,
        [summaryKey]: {
          points: json.summary,
          generatedAt: json.generatedAt,
        },
      }));
    } catch (err) {
      setSummaryError(
        err instanceof Error ? err.message : "Gagal membuat ringkasan AI."
      );
    } finally {
      setSummarizing(false);
    }
  };

  const activeSummary = summaries[summaryKey];
  const meta = NEWS_CATEGORY_META[category];
  const activeRegionLabel = UMUM_REGION_META[region].label;

  return (
    <section className="module-stack space-y-5 sm:space-y-6">
      {/* Header & Ringkas Hari Ini CTA */}
      <div className="module-heading flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
            <span className="text-[11px] font-bold tracking-[0.14em] text-blue-600/90 uppercase dark:text-blue-400/90">
              Kurasi RSS & AI Brief
            </span>
            {!loadingNews && availableSources.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/70 px-3 py-1 text-[11px] font-bold text-slate-600 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {availableSources.length} sumber · {items.length} artikel
              </span>
            )}
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100 sm:text-3xl">
            Radar Tren Dunia
          </h2>
          <p className="max-w-2xl text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
            {meta.description}
          </p>
        </div>

        <div className="flex items-center gap-2.5 pt-0.5 sm:pt-0">
          <button
            type="button"
            onClick={() => fetchNews(category, region, selectedSource)}
            disabled={loadingNews}
            title="Muat ulang RSS"
            aria-label="Muat ulang RSS"
            className="neu-btn flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl text-slate-600 disabled:opacity-50 dark:text-slate-300"
          >
            <RefreshCw className={`h-4 w-4 ${loadingNews ? "animate-spin" : ""}`} />
          </button>

          <button
            type="button"
            onClick={handleSummarize}
            disabled={summarizing || loadingNews || items.length === 0}
            className="neu-btn-primary flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-55 sm:flex-none"
          >
            <Sparkles className={`h-4 w-4 shrink-0 ${summarizing ? "animate-spin" : ""}`} />
            <span>{summarizing ? "Meringkas..." : "Ringkas Hari Ini"}</span>
          </button>
        </div>
      </div>

      {/* Kategori berdasarkan fokus sumber, dengan label yang tetap terbaca. */}
      <nav aria-label="Kategori berita" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">Jelajahi kategori</h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">Pilih fokus berita Anda</span>
        </div>
        <div className="grid auto-rows-fr grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3">
          {CATEGORY_TABS.map((tab, index) => {
            const Icon = tab.icon;
            const isActive = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectCategory(tab.id)}
                style={{ animationDelay: `${index * 40}ms` }}
                className="radar-category animate-card-in group flex min-w-0 flex-col rounded-2xl p-3 text-left sm:p-4"
                data-active={isActive ? "true" : "false"}
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span className="radar-category-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9">
                    <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">
                    {RSS_SOURCES[tab.id].length} sumber
                    {isActive && <Check aria-hidden="true" className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />}
                  </span>
                </div>
                <span className="mt-2.5 text-[13px] font-bold leading-snug sm:mt-3 sm:text-base">
                  {NEWS_CATEGORY_META[tab.id].label}
                </span>
                <span className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 sm:text-xs">
                  {tab.caption}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Liquid Glass Filter Dock: Region Filter (Umum) + Interactive Active Source Filter */}
      {(category === "umum" || availableSources.length > 0) && (
        <div className="liquid-glass animate-card-in space-y-4 rounded-3xl p-4 sm:p-5">
          {/* Regional Filter Row (Only on Global & Wilayah) */}
          {category === "umum" && (
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                Filter Wilayah
              </span>
              <div className="filter-chip-strip no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible">
                {REGION_CHIPS.map((reg) => {
                  const isActive = region === reg;
                  return (
                    <button
                      key={reg}
                      type="button"
                      onClick={() => handleSelectRegion(reg)}
                      className={`h-9 shrink-0 cursor-pointer rounded-full px-3.5 text-xs font-bold transition-all duration-200 sm:h-8 ${
                        isActive
                          ? "neu-tab-active"
                          : "neu-btn text-slate-600 hover:text-slate-800 dark:text-slate-300 dark:hover:text-slate-100"
                      }`}
                    >
                      {UMUM_REGION_META[reg].label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {category === "umum" && availableSources.length > 0 && (
            <div className="h-px w-full bg-gradient-to-r from-transparent via-white/80 to-transparent dark:via-blue-300/15" />
          )}

          {/* Interactive Active Source Filter Row */}
          {availableSources.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                  <Radio className="h-3.5 w-3.5 text-emerald-500" />
                  {category === "riset" ? "Sumber Kampus & Riset" : "Filter Sumber Aktif"}
                </span>
                {selectedSource !== "Semua" && (
                  <button
                    type="button"
                    onClick={() => setSelectedSource("Semua")}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-blue-50/90 dark:bg-blue-400/10 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:text-blue-300 transition-colors hover:bg-blue-100 dark:hover:bg-blue-400/15"
                  >
                    <X className="h-3 w-3" />
                    Reset ke Semua Sumber
                  </button>
                )}
              </div>

              {category === "riset" && (
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Diurutkan menurut kurasi pengaruh teknologi & engineering global.
                </p>
              )}

              <div className="filter-chip-strip no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible">
                <button
                  type="button"
                  onClick={() => setSelectedSource("Semua")}
                  className={`h-9 shrink-0 cursor-pointer rounded-full px-3.5 text-xs font-bold transition-all duration-200 sm:h-8 ${
                    selectedSource === "Semua"
                      ? "neu-tab-active"
                      : "neu-btn text-slate-600 hover:text-slate-800 dark:text-slate-300 dark:hover:text-slate-100"
                  }`}
                >
                  Semua Sumber
                </button>

                {availableSources.map((src) => {
                  const isActive = selectedSource === src;
                  return (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setSelectedSource(isActive ? "Semua" : src)}
                      className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-all duration-200 sm:h-8 ${
                        isActive
                          ? "neu-tab-active font-bold"
                          : "neu-btn text-slate-700 hover:text-blue-700 dark:text-slate-200 dark:hover:text-blue-300"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full transition-colors ${
                          isActive
                            ? "bg-blue-600 shadow-[0_0_6px_rgba(37,99,235,0.75)]"
                            : "bg-emerald-500/80"
                        }`}
                      />
                      <span>{getNewsSourceLabel(src, category)}</span>
                    </button>
                  );
                })}
              </div>

              {failedSources.length > 0 && (
                <p className="text-[11px] font-medium text-amber-700/90 dark:text-amber-300/90">
                  Fallback aktif — tidak terjangkau sementara: {failedSources.join(", ")}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Liquid Glass AI Summary Callout Box */}
      {(summarizing || activeSummary || summaryError) && (
        <div className="liquid-glass-ai animate-card-in rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/18 to-indigo-500/20 text-blue-600 dark:text-blue-400 ring-1 ring-white/85 dark:ring-white/10">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Ringkasan AI — {meta.label}
                  {category === "umum" && region !== "semua"
                    ? ` · ${activeRegionLabel}`
                    : ""}
                  {selectedSource !== "Semua" ? ` · ${getNewsSourceLabel(selectedSource, category)}` : ""}
                </h3>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Dihasilkan oleh Gemini 3.1 Flash-Lite dari headline RSS yang sedang tampil
                </p>
              </div>
            </div>

            {activeSummary && !summarizing && (
              <span className="rounded-full bg-white/80 dark:bg-slate-800/70 px-3 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 shadow-sm">
                Diperbarui {formatRelativeTime(activeSummary.generatedAt)}
              </span>
            )}
          </div>

          {summarizing ? (
            <div className="mt-4 space-y-2.5">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="shimmer-skeleton h-4 rounded-lg bg-blue-200/45 dark:bg-blue-400/15"
                  style={{ width: `${94 - n * 10}%` }}
                />
              ))}
            </div>
          ) : summaryError ? (
            <div className="mt-3.5 flex items-center gap-2 text-sm font-medium text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{summaryError}</span>
            </div>
          ) : activeSummary ? (
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {activeSummary.points.map((point, index) => (
                <li
                  key={index}
                  style={{ animationDelay: `${index * 60}ms` }}
                  className="animate-card-in flex items-start gap-3"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600/15 text-[11px] font-bold text-blue-700 dark:text-blue-300">
                    {index + 1}
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}

      {newsError && (
        <div className="liquid-glass animate-card-in rounded-2xl border-rose-200/80 dark:border-rose-400/25 bg-rose-50/75 dark:bg-rose-400/10 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300">
          {newsError}
        </div>
      )}

      {/* Symmetrical Equal-Height Liquid Glass Article Grid (1 / 2 / 3 columns) */}
      <div className="grid auto-rows-fr grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        {loadingNews ? (
          [1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="neu-inset shimmer-skeleton h-48 rounded-3xl sm:h-52" />
          ))
        ) : items.length === 0 ? (
          <div className="liquid-glass col-span-full flex flex-col items-center justify-center rounded-3xl px-4 py-14 text-center">
            <div className="neu-card-sm flex h-12 w-12 items-center justify-center rounded-2xl text-slate-400">
              <Globe2 className="h-6 w-6" />
            </div>
            <p className="mt-3.5 text-sm font-bold text-slate-700 dark:text-slate-200">
              Tidak ada artikel yang berhasil dimuat saat ini
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Coba tekan tombol muat ulang atau pilih sumber/kategori lain.
            </p>
          </div>
        ) : (
          items.map((item, idx) => (
            <a
              key={item.id}
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              style={{ animationDelay: `${Math.min(idx * 35, 320)}ms` }}
              className="liquid-glass liquid-glass-interactive animate-card-in group flex h-full flex-col justify-between rounded-3xl p-4 sm:min-h-[216px] sm:p-5"
            >
              <div className="flex flex-col">
                {/* Clean single-line card meta */}
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 font-mono text-[11px] font-bold text-slate-400">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-white/75 px-2.5 py-0.5 font-bold text-blue-700 ring-1 ring-blue-100/80 dark:bg-slate-800/70 dark:text-blue-300 dark:ring-blue-400/25">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                      <span className="truncate">{getNewsSourceLabel(item.source, category)}</span>
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {formatRelativeTime(item.publishedAt)}
                  </span>
                </div>

                {/* Title with consistent vertical rhythm */}
                <h3 className="mt-3 line-clamp-2 text-[15px] font-bold leading-snug text-slate-800 transition-colors duration-200 group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-300 sm:mt-3.5 sm:min-h-[2.75rem]">
                  {item.title}
                </h3>

                {/* Snippet */}
                {item.snippet && (
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.snippet}
                  </p>
                )}
              </div>

              {/* Uniform Bottom Footer */}
              <div className="mt-4 flex items-center justify-between border-t border-white/70 pt-3 text-xs font-bold text-blue-600 dark:border-white/10 dark:text-blue-400 sm:mt-5">
                <span>Baca selengkapnya</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-0.5" />
              </div>
            </a>
          ))
        )}
      </div>
    </section>
  );
}
