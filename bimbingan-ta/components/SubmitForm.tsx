"use client";
import { useActionState, useState } from "react";
import { createSubmission } from "@/app/actions";
import { createClient } from "@/lib/supabase/client";
import { STAGES, type Submission } from "@/lib/types";

const MAX_MB = 10;

export default function SubmitForm({ userId, parent }: { userId: string; parent: Submission | null }) {
  const [state, action, pending] = useActionState(createSubmission, undefined);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setUploadError(null);
    const form = new FormData(e.currentTarget);
    const file = form.get("file") as File | null;
    form.delete("file");
    if (file && file.size > 0) {
      if (file.size > MAX_MB * 1024 * 1024) { setUploadError(`Ukuran berkas maksimal ${MAX_MB} MB.`); return; }
      setUploading(true);
      const safe = file.name.replace(/[^\w.\-]+/g, "_");
      const path = `${userId}/${Date.now()}-${safe}`;
      const { error } = await createClient().storage.from("naskah").upload(path, file, { contentType: file.type });
      setUploading(false);
      if (error) { setUploadError(`Unggah gagal: ${error.message}`); return; }
      form.set("file_path", path);
    }
    action(form);
  }

  const busy = pending || uploading;
  return (
    <form className="card" style={{ maxWidth: 760 }} onSubmit={onSubmit}>
      <h1>{parent ? `Kirim revisi: ${parent.section}` : "Kirim naskah"}</h1>
      <p className="muted">Isian ini menggantikan lembar pengantar bimbingan. Tenggat review dosen dihitung sejak kiriman lengkap.</p>
      {parent && <input type="hidden" name="parent_id" value={parent.id} />}

      <label htmlFor="stage">Tahap</label>
      <select id="stage" name="stage" defaultValue={parent?.stage ?? STAGES[0]} required>
        {STAGES.map((s) => <option key={s}>{s}</option>)}
      </select>

      <label htmlFor="section">Bab atau subbab yang dikirim</label>
      <input id="section" name="section" defaultValue={parent?.section ?? ""} placeholder="Contoh: Bab II – Literature Review" required />

      <label htmlFor="file">Berkas naskah (PDF atau DOCX, maks. {MAX_MB} MB)</label>
      <input id="file" name="file" type="file" accept=".pdf,.doc,.docx" />
      <label htmlFor="doc_url">atau tautan Google Docs/Drive</label>
      <input id="doc_url" name="doc_url" type="url" placeholder="https://docs.google.com/…" />
      <p className="hint">Isi salah satu. Pastikan tautan dapat dibuka dosen.</p>

      <label htmlFor="changes">Perubahan sejak kiriman terakhir</label>
      <textarea id="changes" name="changes"
        placeholder={"Tulis per catatan pembimbing: sudah / sebagian / belum, bagian yang diubah dan halamannya.\nUntuk kiriman pertama, tulis 'kiriman pertama'."}
        defaultValue={parent?.review_notes ? `Menanggapi catatan revisi:\n${parent.review_notes}\n\n` : ""} required />

      <label>Pertanyaan untuk pembimbing (maksimal tiga)</label>
      {[1, 2, 3].map((n) => (
        <input key={n} name="questions" placeholder={`Pertanyaan ${n}${n > 1 ? " (opsional)" : ""}`} style={{ marginBottom: 8 }} />
      ))}

      <label htmlFor="next_target">Target berikutnya</label>
      <input id="next_target" name="next_target" placeholder="Bagian yang dikerjakan dan tanggal selesainya" />

      <label htmlFor="ai_usage">Penggunaan AI</label>
      <input id="ai_usage" name="ai_usage" placeholder="Alat dan untuk apa, atau tulis 'tidak ada'" required />

      {(uploadError || state?.error) && <div className="alert error">{uploadError || state?.error}</div>}
      <p><button className="btn" disabled={busy}>{uploading ? "Mengunggah…" : pending ? "Mengirim…" : "Kirim ke pembimbing"}</button></p>
    </form>
  );
}
