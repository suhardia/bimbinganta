import Link from "next/link";
import { listBab } from "@/lib/panduan";

export default function Home() {
  const bab = listBab();
  return (
    <>
      <div className="card">
        <h1>Bimbingan tugas akhir</h1>
        <p>Pelajari panduan penulisan setiap bab, kirim naskah beserta pertanyaan, dan pantau tenggat review serta revisi.</p>
        <div className="row">
          <Link href="/panduan" className="btn">Baca panduan</Link>
          <Link href="/dasbor" className="btn secondary">Masuk ke dasbor</Link>
        </div>
      </div>
      <h2>Isi panduan</h2>
      <div className="grid">
        {bab.map((b, i) => (
          <Link key={b.slug} href={`/panduan/${b.slug}`} className="stat" style={{ textDecoration: "none", color: "inherit" }}>
            <span className="muted">Bagian {i + 1}</span>
            <strong style={{ display: "block" }}>{b.title}</strong>
          </Link>
        ))}
      </div>
      <h2>Alur bimbingan</h2>
      <ol>
        <li>Mahasiswa mengirim naskah, ringkasan perubahan, dan maksimal tiga pertanyaan.</li>
        <li>Dosen menerima email dan memberi review sebelum tenggat review.</li>
        <li>Mahasiswa menerima jawaban dan catatan revisi, lalu mengirim revisi sebelum tenggat revisi.</li>
        <li>Pengingat dikirim ke email satu hari sebelum tenggat dan saat tenggat terlewat.</li>
      </ol>
    </>
  );
}
