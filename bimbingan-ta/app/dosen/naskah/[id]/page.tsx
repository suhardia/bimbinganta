import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { ReviewResult, SubmissionDetail } from "@/components/Submissions";
import ReviewForm from "@/components/ReviewForm";
import type { Profile, Submission } from "@/lib/types";

export default async function DetailDosen({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, profile } = await requireProfile("dosen");
  const { id } = await params;
  const { data } = await supabase.from("submissions").select("*").eq("id", id).eq("lecturer_id", profile.id).single();
  if (!data) notFound();
  const s = data as Submission;
  const [{ data: student }, { data: settings }, history] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", s.student_id).single(),
    supabase.from("app_settings").select("revision_days").single(),
    supabase.from("submissions").select("id,version,section,status,submitted_at")
      .eq("student_id", s.student_id).eq("section", s.section).order("version"),
  ]);
  const fileUrl = s.file_path
    ? (await supabase.storage.from("naskah").createSignedUrl(s.file_path, 3600)).data?.signedUrl ?? null
    : null;
  return (
    <>
      <p><Link href="/dosen">← Kembali ke dasbor</Link></p>
      <SubmissionDetail s={s} fileUrl={fileUrl} student={student as Profile | null} />
      {(history.data?.length ?? 0) > 1 && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Versi bagian ini</h2>
          <ul>{history.data!.map((h) => (
            <li key={h.id}>{h.id === s.id ? <strong>v{h.version} (dibuka)</strong> : <Link href={`/dosen/naskah/${h.id}`}>v{h.version}</Link>}</li>
          ))}</ul>
        </div>
      )}
      {s.status === "menunggu_review"
        ? <ReviewForm s={s} defaultDays={settings?.revision_days ?? 7} />
        : <ReviewResult s={s} />}
    </>
  );
}
