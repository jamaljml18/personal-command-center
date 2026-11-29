import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { ActivityStatus, ActivitySummary, DailyActivity } from "@/lib/types";

export const dynamic = "force-dynamic";

const DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const VALID_STATUSES: ReadonlySet<string> = new Set(["todo", "in_progress", "done"]);

function computeActivitySummary(activities: DailyActivity[]): ActivitySummary {
  const total = activities.length;
  let doneCount = 0;
  let totalDurationMinutes = 0;

  for (const act of activities) {
    if (act.status === "done") doneCount += 1;
    totalDurationMinutes += act.duration_minutes || 0;
  }

  const completionPercent = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  return {
    total,
    doneCount,
    completionPercent,
    totalDurationMinutes,
  };
}

export async function GET(request: NextRequest) {
  try {
    const rawDate = request.nextUrl.searchParams.get("date");
    const date =
      rawDate && DATE_REGEX.test(rawDate)
        ? rawDate
        : new Date().toISOString().slice(0, 10);

    if (rawDate && !DATE_REGEX.test(rawDate)) {
      return NextResponse.json(
        { error: "Format parameter date harus YYYY-MM-DD." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("daily_activities")
      .select("id, title, category, activity_date, duration_minutes, status, note, created_at")
      .eq("activity_date", date)
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json(
        { error: `Gagal memuat aktivitas: ${error.message}` },
        { status: 500 }
      );
    }

    const activities = (data ?? []) as DailyActivity[];
    const summary = computeActivitySummary(activities);

    return NextResponse.json({
      date,
      activities,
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

    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const category = typeof body?.category === "string" ? body.category.trim() : "";
    const activityDate =
      typeof body?.activity_date === "string" && DATE_REGEX.test(body.activity_date)
        ? body.activity_date
        : new Date().toISOString().slice(0, 10);
    const rawDuration =
      body?.duration_minutes === undefined || body?.duration_minutes === ""
        ? 0
        : Number(body.duration_minutes);
    const durationMinutes = Number.isFinite(rawDuration) ? Math.max(0, Math.round(rawDuration)) : 0;
    const status =
      typeof body?.status === "string" && VALID_STATUSES.has(body.status)
        ? (body.status as ActivityStatus)
        : "todo";
    const note =
      typeof body?.note === "string" && body.note.trim().length > 0
        ? body.note.trim().slice(0, 400)
        : null;

    if (!title || title.length > 160) {
      return NextResponse.json(
        { error: "Judul aktivitas wajib diisi (maks. 160 karakter)." },
        { status: 400 }
      );
    }

    if (!category || category.length > 80) {
      return NextResponse.json(
        { error: "Kategori aktivitas wajib diisi." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("daily_activities")
      .insert({
        title,
        category,
        activity_date: activityDate,
        duration_minutes: durationMinutes,
        status,
        note,
      })
      .select("id, title, category, activity_date, duration_minutes, status, note, created_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: `Gagal menyimpan aktivitas: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ activity: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Payload tidak valid.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
