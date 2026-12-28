# Bimbingan Tugas Akhir

Aplikasi web untuk panduan penulisan skripsi per bab dan bimbingan daring antara mahasiswa dan dosen pembimbing.

- **Panduan** per bab, terbuka tanpa login (`content/panduan/*.md`).
- **Mahasiswa**: daftar, memilih pembimbing, mengirim naskah (PDF/DOCX atau tautan Google Docs), ringkasan perubahan, maksimal tiga pertanyaan, lalu mengirim revisi.
- **Dosen**: antrean review, menjawab pertanyaan, menulis catatan wajib revisi dan saran, menyetujui atau meminta revisi beserta lama waktu revisi.
- **Tenggat**: review dosen 5 hari kerja (melewati Sabtu, Minggu, dan hari libur), revisi mahasiswa 7 hari. Keduanya dapat diubah.
- **Email**: pemberitahuan saat naskah dikirim dan saat review selesai, pengingat H-1, serta pemberitahuan terlambat dengan tembusan ke pihak lain.

Teknologi: Next.js 15 (Vercel), Supabase (Auth, Postgres, Storage), Resend (email), Vercel Cron.

## 1. Supabase

1. Buat proyek di [supabase.com](https://supabase.com).
2. Buka **SQL Editor > New query**, tempel isi `supabase/schema.sql`, lalu **Run**.
3. **Authentication > URL Configuration**
   - Site URL: alamat Vercel Anda, misalnya `https://bimbingan-ta.vercel.app`
   - Redirect URLs: tambahkan `https://bimbingan-ta.vercel.app/auth/callback` dan `http://localhost:3000/auth/callback`
4. **Project Settings > API**: salin *Project URL*, *anon key*, dan *service_role key*.
5. Email konfirmasi bawaan Supabase dibatasi jumlahnya. Untuk dipakai banyak mahasiswa, atur **Authentication > SMTP Settings** (misalnya memakai SMTP Resend).

### Menjadikan akun sebagai dosen

Dosen mendaftar seperti biasa di `/daftar`, lalu admin menjalankan di SQL Editor:

```sql
update public.profiles set role = 'dosen' where email = 'dosen@um-sorong.ac.id';
```

### Mengubah tenggat dan hari libur

```sql
update public.app_settings set review_workdays = 5, revision_days = 7 where id = 1;
insert into public.holidays (day, note) values ('2027-01-01', 'Tahun Baru');
```

Tenggat dihitung saat naskah dikirim atau direview, sehingga perubahan hanya berlaku untuk kiriman berikutnya.

## 2. Email (Resend)

1. Daftar di [resend.com](https://resend.com) dan buat API key.
2. Verifikasi domain pengirim (misalnya domain kampus). Tanpa domain terverifikasi, Resend hanya mengirim ke email pemilik akun.
3. Isi `RESEND_API_KEY` dan `EMAIL_FROM`.

Tanpa `RESEND_API_KEY`, aplikasi tetap berjalan dan email hanya dicatat di log Vercel.

## 3. GitHub dan Vercel

```bash
git init && git add . && git commit -m "Aplikasi bimbingan TA"
git branch -M main
git remote add origin https://github.com/<akun>/bimbingan-ta.git
git push -u origin main
```

1. Di [vercel.com](https://vercel.com): **Add New > Project**, pilih repositori tersebut.
2. Isi **Environment Variables** sesuai `.env.example`. `CRON_SECRET` diisi teks acak, misalnya hasil `openssl rand -hex 32`.
3. **Deploy**. Setiap `git push` ke `main` akan dideploy ulang otomatis.

Pengingat dijalankan Vercel Cron setiap hari pukul 22.00 UTC (07.00 WIT), diatur di `vercel.json`. Paket Hobby Vercel mengizinkan cron harian.

## 4. Menjalankan di komputer

```bash
cp .env.example .env.local   # isi nilainya
npm install
npm run dev                  # http://localhost:3000
```

Uji pengingat secara manual:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/reminders
```

## Mengubah isi panduan

Sunting berkas Markdown di `content/panduan/`. Urutan halaman mengikuti nomor di depan nama berkas, dan judul diambil dari baris `title:`. Gambar dapat diletakkan di folder `public/` lalu dipanggil dengan `![keterangan](/nama-gambar.png)`.

## Struktur

| Lokasi | Isi |
| --- | --- |
| `supabase/schema.sql` | Tabel, aturan akses (RLS), perhitungan tenggat, fungsi review, bucket berkas |
| `content/panduan/` | Isi tutorial per bab |
| `app/mahasiswa/` | Dasbor, kirim naskah, detail dan revisi |
| `app/dosen/` | Antrean review dan formulir review |
| `app/api/cron/reminders/` | Pengingat email harian |
| `app/actions.ts` | Simpan kiriman, review, profil, dan email pemberitahuan |

## Keamanan

- Peran dosen hanya dapat diberikan lewat SQL oleh admin.
- Pembimbing, status, dan tenggat diisi oleh database, bukan oleh peramban.
- Mahasiswa hanya melihat naskahnya sendiri; dosen hanya melihat naskah mahasiswa bimbingannya, termasuk berkasnya.
- `SUPABASE_SERVICE_ROLE_KEY` hanya dipakai oleh endpoint cron di server.
