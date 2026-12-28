import Link from "next/link";
import { STATUS_LABEL, deadlineText, fmtDate } from "@/lib/dates";
import type { Profile, Submission } from "@/lib/types";

export function StatusBadge({ status }: { status: Submission["status"] }) {
  return <span className={`badge ${status}`}>{STATUS_LABEL[status]}</span>;
}

export function Deadline({ s }: { s: Submission }) {
  const d = deadlineText(s);
  return <span className={d.tone === "late" ? "tone-late" : d.tone === "warn" ? "tone-warn" : ""}>{d.text}</span>;
}

export function SubmissionTable({ rows, base, students }: {
  rows: Submission[]; base: "/mahasiswa" | "/dosen"; students?: Map<string, Profile>;
}) {
  if (!rows.length) return <p className="muted">Belum ada kiriman.</p>;
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            {students && <th>Mahasiswa</th>}
            <th>Bagian</th><th>Tahap</th><th>Dikirim</th><th>Status</th><th>Tenggat</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              {students && <td>{students.get(r.student_id)?.full_name ?? "–"}</td>}
              <td><Link href={`${base}/naskah/${r.id}`}>{r.section}</Link> <span className="muted">v{r.version}</span></td>
              <td>{r.stage}</td>
              <td>{fmtDate(r.submitted_at)}</td>
              <td><StatusBadge status={r.status} /></td>
              <td><Deadline s={r} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SubmissionDetail({ s, fileUrl, student }: { s: Submission; fileUrl: string | null; student?: Profile | null }) {
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 style={{ margin: 0 }}>{s.section} <span className="muted">v{s.version}</span></h1>
        <StatusBadge status={s.status} />
      </div>
      <p className="muted">
        {student && <>{student.full_name} ({student.nim ?? "-"}) · </>}
        {s.stage} · dikirim {fmtDate(s.submitted_at)} · tenggat review {fmtDate(s.review_due)}
        {s.revision_due && <> · tenggat revisi {fmtDate(s.revision_due)}</>}
      </p>
      <p><Deadline s={s} /></p>
      <div className="row">
        {fileUrl && <a className="btn secondary" href={fileUrl} target="_blank" rel="noreferrer">Unduh berkas naskah</a>}
        {s.doc_url && <a className="btn secondary" href={s.doc_url} target="_blank" rel="noreferrer">Buka tautan naskah</a>}
      </div>
      <h3>Perubahan sejak kiriman terakhir</h3>
      <p className="pre">{s.changes || "–"}</p>
      <h3>Target berikutnya</h3>
      <p className="pre">{s.next_target || "–"}</p>
      <h3>Penggunaan AI</h3>
      <p className="pre">{s.ai_usage || "–"}</p>
    </div>
  );
}

export function ReviewResult({ s }: { s: Submission }) {
  if (!s.reviewed_at) return null;
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Review dosen</h2>
      <p className="muted">Direview {fmtDate(s.reviewed_at)}</p>
      {s.questions.map((q, i) => (
        <div className="qa" key={i}>
          <p><strong>Pertanyaan {i + 1}:</strong> {q}</p>
          <p><strong>Jawaban:</strong> {s.answers[i] || "–"}</p>
        </div>
      ))}
      {s.review_notes && (<><h3>Catatan wajib revisi</h3><p className="pre">{s.review_notes}</p></>)}
      {s.review_suggestions && (<><h3>Saran</h3><p className="pre">{s.review_suggestions}</p></>)}
      {s.review_file_url && <p><a href={s.review_file_url} target="_blank" rel="noreferrer">Berkas beranotasi dari dosen</a></p>}
    </div>
  );
}
