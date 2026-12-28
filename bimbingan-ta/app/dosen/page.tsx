import { requireProfile } from "@/lib/auth";
import { SubmissionTable } from "@/components/Submissions";
import { activeDeadline, daysUntil } from "@/lib/dates";
import type { Profile, Submission } from "@/lib/types";

export const metadata = { title: "Dasbor dosen | Bimbingan TA" };

export default async function DosenPage() {
  const { supabase, profile } = await requireProfile("dosen");
  const [{ data: subs }, { data: studs }] = await Promise.all([
    supabase.from("submissions").select("*").eq("lecturer_id", profile.id).order("submitted_at", { ascending: false }),
    supabase.from("profiles").select("*").eq("supervisor_id", profile.id).order("full_name"),
  ]);
  const rows = (subs ?? []) as Submission[];
  const students = new Map(((studs ?? []) as Profile[]).map((p) => [p.id, p]));
  const waiting = rows.filter((r) => r.status === "menunggu_review")
    .sort((a, b) => (a.review_due ?? "").localeCompare(b.review_due ?? ""));
  const late = (who: "dosen" | "mahasiswa") =>
    rows.filter((r) => { const d = activeDeadline(r); return d?.who === who && daysUntil(d.due) < 0; }).length;

  return (
    <>
      <h1>Dasbor dosen</h1>
      <div className="grid" style={{ margin: "12px 0 24px" }}>
        <div className="stat"><b>{waiting.length}</b>Menunggu review Anda</div>
        <div className="stat"><b className={late("dosen") ? "tone-late" : ""}>{late("dosen")}</b>Review lewat tenggat</div>
        <div className="stat"><b>{late("mahasiswa")}</b>Revisi mahasiswa lewat tenggat</div>
        <div className="stat"><b>{students.size}</b>Mahasiswa bimbingan</div>
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Antrean review</h2>
        <SubmissionTable rows={waiting} base="/dosen" students={students} />
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Semua kiriman</h2>
        <SubmissionTable rows={rows} base="/dosen" students={students} />
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Mahasiswa bimbingan</h2>
        {students.size === 0 ? <p className="muted">Belum ada mahasiswa yang memilih Anda sebagai pembimbing.</p> : (
          <div className="tablewrap"><table>
            <thead><tr><th>Nama</th><th>NIM</th><th>Email</th><th>Kiriman</th></tr></thead>
            <tbody>{[...students.values()].map((p) => (
              <tr key={p.id}><td>{p.full_name}</td><td>{p.nim ?? "–"}</td><td>{p.email}</td>
                <td>{rows.filter((r) => r.student_id === p.id).length}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </>
  );
}
