import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { isValidNewsCategory, NEWS_CATEGORY_META } from "@/lib/rss-sources";
import type { NewsCategory } from "@/lib/types";

export const dynamic = "force-dynamic";

interface HeadlineInput {
  title: string;
  source?: string;
  snippet?: string;
}

const SYSTEM_PROMPT = `Anda adalah analis berita profesional yang objektif dan ringkas.
Tugas Anda HANYA merangkum daftar judul berita yang diberikan menjadi 3 hingga 5 poin ringkasan utama dalam Bahasa Indonesia yang padat, netral, informatif, dan objektif.
Aturan ketat:
- Output HARUS berupa JSON valid dengan struktur: { "summary": ["poin 1", "poin 2", "poin 3"] }
- Berikan minimal 3 dan maksimal 5 poin string dalam array "summary".
- Setiap poin maksimal 1-2 kalimat singkat, tanpa emoji, tanpa opini pribadi, dan tanpa nomor di awal kalimat.
- Jangan mengarang fakta di luar headline/cuplikan yang diberikan.`;

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY belum dikonfigurasi di server." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const rawCategory = typeof body?.category === "string" ? body.category : "umum";
    const category: NewsCategory = isValidNewsCategory(rawCategory) ? rawCategory : "umum";
    const rawItems: unknown = body?.items;

    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return NextResponse.json(
        { error: "Daftar berita kosong. Muat berita terlebih dahulu sebelum meringkas." },
        { status: 400 }
      );
    }

    const headlines: HeadlineInput[] = rawItems
      .slice(0, 12)
      .map((item) => {
        const record = item as Record<string, unknown>;
        return {
          title: typeof record?.title === "string" ? record.title.trim() : "",
          source: typeof record?.source === "string" ? record.source.trim() : undefined,
          snippet: typeof record?.snippet === "string" ? record.snippet.trim().slice(0, 100) : undefined,
        };
      })
      .filter((item) => item.title.length > 0);

    if (headlines.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada judul berita valid untuk diringkas." },
        { status: 400 }
      );
    }

    const categoryLabel = NEWS_CATEGORY_META[category].label;
    const formattedList = headlines
      .map((h, i) => {
        const src = h.source ? ` [${h.source}]` : "";
        const snip = h.snippet ? ` — ${h.snippet}` : "";
        return `${i + 1}. ${h.title}${src}${snip}`;
      })
      .join("\n");

    const ai = new GoogleGenAI({ apiKey });
    const promptContents = `Kategori: ${categoryLabel}\n\nDaftar Berita Terkini:\n${formattedList}\n\nRingkas tren utama dari berita-berita di atas ke dalam JSON { "summary": [...] }.`;

    let response;
    let lastError: unknown;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: "gemini-3.8-flash",
          contents: promptContents,
          config: {
            systemInstruction: SYSTEM_PROMPT,
            responseMimeType: "application/json",
            temperature: 0.25,
            maxOutputTokens: 512,
            thinkingConfig: {
              thinkingBudget: 0,
            },
          },
        });
        break;
      } catch (err) {
        lastError = err;
        const errText = err instanceof Error ? err.message : String(err);
        const isTransient = errText.includes("503") || errText.includes("UNAVAILABLE");
        if (attempt === 0 && isTransient) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          continue;
        }
        throw err;
      }
    }

    if (!response) {
      throw lastError ?? new Error("Server Gemini sedang sibuk. Silakan coba lagi.");
    }

    const rawText = response.text?.trim() ?? "";
    let summary: string[] = [];

    try {
      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      const parsed = JSON.parse(cleaned) as { summary?: unknown };
      if (Array.isArray(parsed.summary)) {
        summary = parsed.summary
          .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
          .map((item) => item.trim())
          .slice(0, 5);
      }
    } catch {
      summary = rawText
        .split("\n")
        .map((line) => line.replace(/^[-*•\d.)\s]+/, "").trim())
        .filter((line) => line.length > 10)
        .slice(0, 5);
    }

    if (summary.length === 0) {
      return NextResponse.json(
        { error: "AI tidak menghasilkan ringkasan yang valid. Silakan coba lagi." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      category,
      summary,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const rawMessage =
      err instanceof Error ? err.message : "Gagal membuat ringkasan berita.";
    if (rawMessage.includes("503") || rawMessage.includes("UNAVAILABLE")) {
      return NextResponse.json(
        {
          error:
            "Server Gemini sedang mengalami trafik tinggi sementara (503). Tunggu beberapa detik lalu klik 'Ringkas Hari Ini' lagi.",
        },
        { status: 503 }
      );
    }
    if (rawMessage.includes("429") || rawMessage.includes("RESOURCE_EXHAUSTED")) {
      return NextResponse.json(
        {
          error:
            "Batas kuota sementara Free Tier tercapai (429). Tunggu 1 menit lalu coba lagi.",
        },
        { status: 429 }
      );
    }
    return NextResponse.json({ error: rawMessage }, { status: 500 });
  }
}
