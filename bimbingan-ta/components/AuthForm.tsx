"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function AuthForm({ mode }: { mode: "login" | "daftar" }) {
  const router = useRouter();
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim();
    const password = String(f.get("password"));
    const supabase = createClient();
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) { setMsg({ ok: false, text: "Email atau kata sandi salah, atau email belum dikonfirmasi." }); setBusy(false); return; }
      router.replace(params.get("next") || "/dasbor");
      router.refresh();
    } else {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: {
          data: { full_name: String(f.get("full_name")).trim(), nim: String(f.get("nim")).trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      setBusy(false);
      setMsg(error ? { ok: false, text: error.message } : { ok: true, text: "Pendaftaran berhasil. Buka email Anda dan klik tautan konfirmasi." });
    }
  }

  return (
    <form className="card" style={{ maxWidth: 440, margin: "0 auto" }} onSubmit={onSubmit}>
      <h1>{mode === "login" ? "Masuk" : "Daftar akun mahasiswa"}</h1>
      {mode === "daftar" && (
        <>
          <label htmlFor="full_name">Nama lengkap</label>
          <input id="full_name" name="full_name" required />
          <label htmlFor="nim">NIM</label>
          <input id="nim" name="nim" required />
        </>
      )}
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" required autoComplete="email" />
      <label htmlFor="password">Kata sandi</label>
      <input id="password" name="password" type="password" required minLength={8}
        autoComplete={mode === "login" ? "current-password" : "new-password"} />
      {mode === "daftar" && <p className="hint">Minimal 8 karakter. Akun dosen dibuat oleh admin.</p>}
      {msg && <div className={`alert ${msg.ok ? "ok" : "error"}`}>{msg.text}</div>}
      <p><button className="btn" disabled={busy}>{busy ? "Memproses…" : mode === "login" ? "Masuk" : "Daftar"}</button></p>
      <p className="muted">
        {mode === "login" ? <>Belum punya akun? <Link href="/daftar">Daftar</Link></> : <>Sudah punya akun? <Link href="/login">Masuk</Link></>}
      </p>
    </form>
  );
}
