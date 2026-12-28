"use client";
import { useActionState } from "react";
import { updateProfile } from "@/app/actions";
import type { Profile } from "@/lib/types";

export default function ProfileForm({ profile, lecturers }: { profile: Profile; lecturers: Profile[] }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="card" style={{ maxWidth: 560 }}>
      <h1>Profil</h1>
      <p className="muted">{profile.email} · {profile.role === "dosen" ? "Dosen" : "Mahasiswa"}</p>
      <label htmlFor="full_name">Nama lengkap</label>
      <input id="full_name" name="full_name" defaultValue={profile.full_name} required />
      <label htmlFor="nim">{profile.role === "dosen" ? "NIDN" : "NIM"}</label>
      <input id="nim" name="nim" defaultValue={profile.nim ?? ""} />
      {profile.role === "mahasiswa" && (
        <>
          <label htmlFor="supervisor_id">Dosen pembimbing</label>
          <select id="supervisor_id" name="supervisor_id" defaultValue={profile.supervisor_id ?? ""} required>
            <option value="" disabled>Pilih dosen</option>
            {lecturers.map((l) => <option key={l.id} value={l.id}>{l.full_name || l.email}</option>)}
          </select>
          <p className="hint">Naskah dan pertanyaan akan dikirim ke dosen ini.</p>
        </>
      )}
      {state?.error && <div className="alert error">{state.error}</div>}
      {state?.ok && <div className="alert ok">{state.ok}</div>}
      <p><button className="btn" disabled={pending}>{pending ? "Menyimpan…" : "Simpan"}</button></p>
    </form>
  );
}
