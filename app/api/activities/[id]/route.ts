import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { ActivityStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_STATUSES: ReadonlySet<string> = new Set(["todo", "in_progress", "done"]);

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!id || !UUID_REGEX.test(id)) {
      return NextResponse.json(
        { error: "ID aktivitas tidak valid." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const updates: Record<string, string | number | null> = {};

    if (body?.status !== undefined) {
      if (typeof body.status !== "string" || !VALID_STATUSES.has(body.status)) {
        return NextResponse.json(
          { error: "Status harus berupa todo, in_progress, atau done." },
          { status: 400 }
        );
      }
      updates.status = body.status as ActivityStatus;
    }

    if (body?.duration_minutes !== undefined) {
      const duration = Math.round(Number(body.duration_minutes));
      if (!Number.isFinite(duration) || duration < 0) {
        return NextResponse.json(
          { error: "Durasi harus berupa angka >= 0." },
          { status: 400 }
        );
      }
      updates.duration_minutes = duration;
    }

    if (body?.note !== undefined) {
      updates.note =
        typeof body.note === "string" && body.note.trim().length > 0
          ? body.note.trim().slice(0, 400)
          : null;
    }

    if (body?.title !== undefined) {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!title || title.length > 160) {
        return NextResponse.json(
          { error: "Judul aktivitas tidak boleh kosong (maks. 160 karakter)." },
          { status: 400 }
        );
      }
      updates.title = title;
    }

    if (body?.category !== undefined) {
      const category = typeof body.category === "string" ? body.category.trim() : "";
      if (!category || category.length > 80) {
        return NextResponse.json(
          { error: "Kategori aktivitas tidak valid." },
          { status: 400 }
        );
      }
      updates.category = category;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "Tidak ada field yang diperbarui." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("daily_activities")
      .update(updates)
      .eq("id", id)
      .select("id, title, category, activity_date, duration_minutes, status, note, created_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: `Gagal memperbarui aktivitas: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ activity: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Terjadi kesalahan server.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!id || !UUID_REGEX.test(id)) {
      return NextResponse.json(
        { error: "ID aktivitas tidak valid." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("daily_activities").delete().eq("id", id);

    if (error) {
      return NextResponse.json(
        { error: `Gagal menghapus aktivitas: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Terjadi kesalahan server.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
