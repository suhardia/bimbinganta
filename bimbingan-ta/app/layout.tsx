import "./globals.css";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Bimbingan Tugas Akhir",
  description: "Panduan penulisan skripsi dan bimbingan daring",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <html lang="id">
      <body>
        <nav className="nav">
          <div className="wrap">
            <Link href="/" className="brand">Bimbingan TA</Link>
            <Link href="/panduan">Panduan</Link>
            {user ? (
              <>
                <Link href="/dasbor">Dasbor</Link>
                <Link href="/profil">Profil</Link>
                <form action="/keluar" method="post">
                  <button className="btn secondary" type="submit">Keluar</button>
                </form>
              </>
            ) : (
              <Link href="/login" className="btn">Masuk</Link>
            )}
          </div>
        </nav>
        <main className="wrap">{children}</main>
      </body>
    </html>
  );
}
