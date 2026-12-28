import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { addDays, fmtDate, todayWIT } from "@/lib/dates";
import { appUrl, sendEmail } from "@/lib/email";
import type { Profile, Submission } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Dijalankan Vercel Cron setiap hari (lihat vercel.json).
 * Mengirim pengingat H-1 dan pemberitahuan terlambat, masing-masing satu kali per naskah.
 * Pemberitahuan terlambat juga ditembuskan ke pihak lain (dosen ↔ mahasiswa).
 */
export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const db = createAdminClient();
  const today = todayWIT();
  const tomorrow = addDays(today, 1);

  const { data: subs, error } = await db.from("submissions").select("*")
    .in("status", ["menunggu_review", "perlu_revisi"]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const rows = (subs ?? []) as Submission[];
  if (!rows.length) return NextResponse.json({ sent: 0 });

  const ids = [...new Set(rows.flatMap((r) => [r.student_id, r.lecturer_id]))];
  const { data: people } = await db.from("profiles").select("*").in("id", ids);
  const byId = new Map(((people ?? []) as Profile[]).map((p) => [p.id, p]));
  const { data: logs } = await db.from("notification_log").select("submission_id,kind")
    .in("submission_id", rows.map((r) => r.id));
  const done = new Set((logs ?? []).map((l) => `${l.submission_id}:${l.kind}`));

  let sent = 0;
  for (const s of rows) {
    const student = byId.get(s.student_id);
    const lecturer = byId.get(s.lecturer_id);
    if (!student || !lecturer) continue;
    const isReview = s.status === "menunggu_review";
    const due = isReview ? s.review_due : s.revision_due;
    if (!due) continue;
    const phase = due === tomorrow ? "h1" : due < today ? "late" : null;
    if (!phase) continue;
    const kind = `${isReview ? "review" : "revisi"}_${phase}_v${s.version}`;
    if (done.has(`${s.id}:${kind}`)) continue;

    const owner = isReview ? lecturer : student;
    const other = isReview ? student : lecturer;
    const what = isReview ? `review naskah ${student.full_name}` : `revisi naskah Anda`;
    const link = appUrl(isReview ? `/dosen/naskah/${s.id}` : `/mahasiswa/naskah/${s.id}`);
    const subject = phase === "h1"
      ? `[Bimbingan TA] Pengingat: tenggat ${isReview ? "review" : "revisi"} besok – ${s.section}`
      : `[Bimbingan TA] Tenggat ${isReview ? "review" : "revisi"} terlewat – ${s.section}`;
    const body = `Yth. ${owner.full_name},\n\nTenggat ${what} (${s.stage} – ${s.section}) ` +
      (phase === "h1" ? `jatuh pada besok, ${fmtDate(due)}.` : `telah lewat sejak ${fmtDate(due)}.`) +
      `\n\nBuka: ${link}\n`;

    const ok = await sendEmail({ to: owner.email, subject, text: body });
    if (phase === "late") {
      await sendEmail({
        to: other.email,
        subject: `[Bimbingan TA] Info: tenggat ${isReview ? "review dosen" : "revisi mahasiswa"} terlewat – ${s.section}`,
        text: `Tembusan: tenggat ${isReview ? `review oleh ${lecturer.full_name}` : `revisi oleh ${student.full_name}`} ` +
          `untuk ${s.section} telah lewat sejak ${fmtDate(due)}.\n`,
      });
    }
    if (ok || !process.env.RESEND_API_KEY) {
      await db.from("notification_log").insert({ submission_id: s.id, kind });
      sent++;
    }
  }
  return NextResponse.json({ sent, today });
}
