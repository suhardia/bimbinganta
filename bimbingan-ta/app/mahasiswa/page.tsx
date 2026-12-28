import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { SubmissionTable } from "@/components/Submissions";
import type { Submission } from "@/lib/types";

export const metadata = { title: "Dasbor mahasiswa | Bimbingan TA" };

export default async function MahasiswaPage() {
  const { supabase, profile } = await requireProfile("mahasiswa");
  const { data } = await supabase.from("submissions").select("*").eq("student_id", profile.id)
    .order("submitted_at", { ascending: false });
  const rows = (data ?? []) as Submission[];
  const revisi = rows.filter((r) => r.status === "perlu_revisi");
  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>Halo, {profile.full_name || "mahasiswa"}</h1>
        {profile.supervisor_id
          ? <Link href="/mahasiswa/kirim" className="btn">Kirim naskah</Link>
          : <Link href="/profil" className="btn">Pilih pembimbing dulu</Link>}
      </div>
      <div className="grid" style={{ margin: "12px 0 24px" }}>
        <div className="stat"><b>{rows.filter((r) => r.status === "menunggu_review").length}</b>Menunggu review dosen</div>
        <div className="stat"><b>{revisi.length}</b>Perlu Anda revisi</div>
        <div className="stat"><b>{rows.filter((r) => r.status === "disetujui").length}</b>Disetujui</div>
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Riwayat kiriman</h2>
        <SubmissionTable rows={rows} base="/mahasiswa" />
      </div>
    </>
  );
}
