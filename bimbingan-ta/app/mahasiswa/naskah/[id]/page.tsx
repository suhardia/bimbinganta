import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { ReviewResult, SubmissionDetail } from "@/components/Submissions";
import type { Submission } from "@/lib/types";

export default async function DetailMahasiswa({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ terkirim?: string }>;
}) {
  const { supabase, profile } = await requireProfile("mahasiswa");
  const { id } = await params;
  const { data } = await supabase.from("submissions").select("*").eq("id", id).eq("student_id", profile.id).single();
  if (!data) notFound();
  const s = data as Submission;
  const fileUrl = s.file_path
    ? (await supabase.storage.from("naskah").createSignedUrl(s.file_path, 3600)).data?.signedUrl ?? null
    : null;
  return (
    <>
      {(await searchParams).terkirim && <div className="alert ok">Naskah terkirim. Dosen sudah diberi tahu lewat email.</div>}
      <SubmissionDetail s={s} fileUrl={fileUrl} />
      {s.questions.length > 0 && !s.reviewed_at && (
        <div className="card"><h2 style={{ marginTop: 0 }}>Pertanyaan Anda</h2>
          <ol>{s.questions.map((q, i) => <li key={i}>{q}</li>)}</ol></div>
      )}
      <ReviewResult s={s} />
      {s.status === "perlu_revisi" && (
        <p><Link className="btn" href={`/mahasiswa/kirim?revisi=${s.id}`}>Kirim revisi</Link></p>
      )}
    </>
  );
}
