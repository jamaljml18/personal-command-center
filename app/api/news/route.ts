import { NextRequest, NextResponse } from "next/server";
import Parser from "rss-parser";
import {
  isValidNewsCategory,
  isValidNewsRegion,
  RSS_SOURCES,
  UMUM_REGION_SOURCES,
  type RssFeedSource,
} from "@/lib/rss-sources";
import type { NewsCategory, NewsItem, NewsRegion } from "@/lib/types";

export const revalidate = 1800;

const parser = new Parser({
  timeout: 8000,
});

function cleanText(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchFeed(
  source: RssFeedSource,
  category: NewsCategory,
  perSourceLimit: number
): Promise<{ sourceName: string; items: NewsItem[] }> {
  const response = await fetch(source.url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; PersonalCommandCenter/1.0)",
      Accept: "application/rss+xml, application/xml, text/xml, application/atom+xml;q=0.9, */*;q=0.8",
    },
    next: { revalidate: 1800 },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`${source.name} responded with ${response.status}`);
  }

  const xml = await response.text();
  const parsed = await parser.parseString(xml);

  const items: NewsItem[] = (parsed.items ?? [])
    .slice(0, perSourceLimit)
    .map((entry, idx) => {
      const title = cleanText(entry.title);
      const link = (entry.link ?? "").trim();
      const rawDate = entry.isoDate || entry.pubDate || null;
      const parsedDate = rawDate ? new Date(rawDate) : null;
      const publishedAt =
        parsedDate && !Number.isNaN(parsedDate.getTime())
          ? parsedDate.toISOString()
          : null;
      const snippet = cleanText(
        entry.contentSnippet || entry.summary || entry.content || ""
      ).slice(0, 200);

      return {
        id: `${source.name}-${idx}-${link || title}`.slice(0, 120),
        title,
        link,
        source: source.name,
        publishedAt,
        snippet,
        category,
      };
    })
    .filter((item) => item.title.length > 0 && item.link.startsWith("http"));

  return { sourceName: source.name, items };
}

export async function GET(request: NextRequest) {
  const rawCategory = request.nextUrl.searchParams.get("category") ?? "umum";

  if (!isValidNewsCategory(rawCategory)) {
    return NextResponse.json(
      { error: "Kategori berita harus salah satu dari: umum, riset, teknologi, bigtech, manufaktur, saham." },
      { status: 400 }
    );
  }

  const category: NewsCategory = rawCategory;
  const rawRegion = request.nextUrl.searchParams.get("region");
  const rawSource = request.nextUrl.searchParams.get("source")?.trim() || "";
  const region: NewsRegion =
    category === "umum" && isValidNewsRegion(rawRegion) ? rawRegion : "semua";

  const allSources =
    category === "umum" ? UMUM_REGION_SOURCES[region] : RSS_SOURCES[category];

  const matchedSource = rawSource
    ? allSources.find((s) => s.name.toLowerCase() === rawSource.toLowerCase())
    : undefined;

  const sources = matchedSource ? [matchedSource] : allSources;
  const perSourceLimit = matchedSource
    ? 10
    : sources.length >= 8
      ? 2
      : sources.length >= 4
        ? 3
        : 6;
  // Beri setiap sumber giliran tampil, termasuk kategori dengan banyak feed.
  const maxItems = matchedSource
    ? 10
    : sources.length >= 8
      ? Math.max(12, sources.length)
      : 10;

  const settled = await Promise.allSettled(
    sources.map((src) => fetchFeed(src, category, perSourceLimit))
  );

  const buckets: NewsItem[][] = [];
  const sourcesUsed: string[] = [];
  const failedSources: string[] = [];

  settled.forEach((result, index) => {
    const sourceName = sources[index].name;
    if (result.status === "fulfilled" && result.value.items.length > 0) {
      sourcesUsed.push(sourceName);
      const sortedBucket = [...result.value.items].sort((a, b) => {
        const timeA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
        const timeB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
        return timeB - timeA;
      });
      buckets.push(sortedBucket);
    } else {
      failedSources.push(sourceName);
    }
  });

  // Round-robin interleave so every active source is represented cleanly
  const seen = new Set<string>();
  const balancedItems: NewsItem[] = [];
  let depth = 0;

  while (balancedItems.length < maxItems) {
    let addedInRound = false;
    for (const bucket of buckets) {
      const candidate = bucket[depth];
      if (!candidate) continue;
      addedInRound = true;
      const key = candidate.title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      balancedItems.push(candidate);
      if (balancedItems.length >= maxItems) break;
    }
    if (!addedInRound) break;
    depth += 1;
  }

  balancedItems.sort((a, b) => {
    const timeA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const timeB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return timeB - timeA;
  });

  return NextResponse.json(
    {
      category,
      ...(category === "umum" ? { region } : {}),
      ...(matchedSource ? { activeSource: matchedSource.name } : {}),
      fetchedAt: new Date().toISOString(),
      items: balancedItems,
      sourcesUsed,
      failedSources,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=300",
      },
    }
  );
}
