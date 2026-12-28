"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { appUrl, sendEmail } from "@/lib/email";
import { fmtDate } from "@/lib/dates";
import type { Profile, Submission } from "@/lib/types";

export type ActionState = { error?: string; ok?: string } | undefined;

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function updateProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, profile } = await requireProfile();
  const patch: Record<string, string | null> = { full_name: s(form, "full_name"), nim: s(form, "nim") || null };
  if (profile.role === "mahasiswa") patch.supervisor_id = s(form, "supervisor_id") || null;
  const { error } = await supabase.from("profiles").update(patch).eq("id", profile.id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: "Profil tersimpan." };
}

export async function createSubmission(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, profile } = await requireProfile("mahasiswa");
  const questions = form.getAll("questions").map((q) => String(q).trim()).filter(Boolean).slice(0, 3);
  const { data, error } = await supabase
    .from("submissions")
    .insert({
      student_id: profile.id,
      parent_id: s(form, "parent_id") || null,
      stage: s(form, "stage"),
      section: s(form, "section"),
      file_path: s(form, "file_path") || null,
      doc_url: s(form, "doc_url") || null,
      changes: s(form, "changes") || null,
      questions,
      next_target: s(form, "next_target") || null,
      ai_usage: s(form, "ai_usage") || null,
      lecturer_id: profile.supervisor_id, // ditimpa server oleh trigger
    })
    .select("*")
    .single<Submission>();
  if (error || !data) return { error: error?.message ?? "Gagal menyimpan kiriman." };

  const { data: lecturer } = await supabase.from("profiles").select("*").eq("id", data.lecturer_id).single<Profile>();
  if (lecturer) {
    await sendEmail({
      to: lecturer.email,
      subject: `[Bimbingan TA] Naskah baru dari ${profile.full_name}: ${data.section}`,
      text:
        `Yth. ${lecturer.full_name},\n\n${profile.full_name} (${profile.nim ?? "-"}) mengirim naskah ` +
        `${data.stage} – ${data.section} (versi ${data.version}).\n` +
        `Pertanyaan: ${data.questions.length}\nTenggat review: ${fmtDate(data.review_due)}\n\n` +
        `Buka: ${appUrl(`/dosen/naskah/${data.id}`)}\n`,
    });
  }
  revalidatePath("/mahasiswa");
  redirect(`/mahasiswa/naskah/${data.id}?terkirim=1`);
}

export async function submitReview(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, profile } = await requireProfile("dosen");
  const id = s(form, "id");
  const answers = form.getAll("answers").map((a) => String(a).trim());
  const days = Number(s(form, "revision_days")) || null;
  const { data, error } = await supabase
    .rpc("submit_review", {
      p_id: id,
      p_answers: answers,
      p_notes: s(form, "review_notes"),
      p_suggestions: s(form, "review_suggestions"),
      p_file_url: s(form, "review_file_url"),
      p_decision: s(form, "decision"),
      p_revision_days: days,
    })
    .single<Submission>();
  if (error || !data) return { error: error?.message ?? "Gagal menyimpan review." };

  const { data: student } = await supabase.from("profiles").select("*").eq("id", data.student_id).single<Profile>();
  if (student) {
    const revisi = data.status === "perlu_revisi";
    await sendEmail({
      to: student.email,
      subject: `[Bimbingan TA] Review ${data.section}: ${revisi ? "perlu revisi" : "disetujui"}`,
      text:
        `Halo ${student.full_name},\n\n${profile.full_name} telah mereview naskah ${data.stage} – ${data.section}.\n` +
        (revisi
          ? `Keputusan: perlu revisi.\nTenggat revisi: ${fmtDate(data.revision_due)}\n`
          : `Keputusan: disetujui. Lanjutkan ke bagian berikutnya.\n`) +
        `\nLihat jawaban dan catatan: ${appUrl(`/mahasiswa/naskah/${data.id}`)}\n`,
    });
  }
  revalidatePath("/dosen");
  revalidatePath(`/dosen/naskah/${id}`);
  return { ok: "Review tersimpan dan email dikirim ke mahasiswa." };
}
