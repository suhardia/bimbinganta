"use client";
import { useActionState, useState } from "react";
import { submitReview } from "@/app/actions";
import type { Submission } from "@/lib/types";

export default function ReviewForm({ s, defaultDays }: { s: Submission; defaultDays: number }) {
  const [state, action, pending] = useActionState(submitReview, undefined);
  const [decision, setDecision] = useState<"perlu_revisi" | "disetujui">("perlu_revisi");
  if (state?.ok) return <div className="alert ok">{state.ok} Muat ulang halaman untuk melihat hasilnya.</div>;
  return (
    <form action={action} className="card">
      <h2 style={{ marginTop: 0 }}>Review</h2>
      <input type="hidden" name="id" value={s.id} />
      {s.questions.length === 0 && <p className="muted">Mahasiswa tidak mengajukan pertanyaan.</p>}
      {s.questions.map((q, i) => (
        <div key={i}>
          <label htmlFor={`a${i}`}>Pertanyaan {i + 1}: <span style={{ fontWeight: 400 }}>{q}</span></label>
          <textarea id={`a${i}`} name="answers" required />
        </div>
      ))}

      <label>Keputusan</label>
      <div className="row">
        <label style={{ fontWeight: 400, margin: 0 }}>
          <input type="radio" name="decision" value="perlu_revisi" checked={decision === "perlu_revisi"}
            onChange={() => setDecision("perlu_revisi")} style={{ width: "auto" }} /> Perlu revisi
        </label>
        <label style={{ fontWeight: 400, margin: 0 }}>
          <input type="radio" name="decision" value="disetujui" checked={decision === "disetujui"}
            onChange={() => setDecision("disetujui")} style={{ width: "auto" }} /> Disetujui
        </label>
      </div>

      <label htmlFor="review_notes">Catatan wajib revisi</label>
      <textarea id="review_notes" name="review_notes" required={decision === "perlu_revisi"}
        placeholder={"Tulis 3–5 catatan prioritas, satu per baris, sertakan halaman.\n1. …"} />

      <label htmlFor="review_suggestions">Saran (tidak wajib dikerjakan)</label>
      <textarea id="review_suggestions" name="review_suggestions" />

      <label htmlFor="review_file_url">Tautan berkas beranotasi (opsional)</label>
      <input id="review_file_url" name="review_file_url" type="url" placeholder="https://…" />

      {decision === "perlu_revisi" && (
        <>
          <label htmlFor="revision_days">Waktu revisi untuk mahasiswa (hari)</label>
          <input id="revision_days" name="revision_days" type="number" min={1} max={60} defaultValue={defaultDays} style={{ maxWidth: 120 }} />
        </>
      )}
      {state?.error && <div className="alert error">{state.error}</div>}
      <p><button className="btn" disabled={pending}>{pending ? "Menyimpan…" : "Kirim review"}</button></p>
    </form>
  );
}
