-- =========================================================
-- Skema aplikasi bimbingan tugas akhir
-- Jalankan sekali di Supabase: SQL Editor > New query > Run
-- =========================================================

-- ---------- Pengaturan dan hari libur ----------
create table if not exists public.app_settings (
  id int primary key default 1 check (id = 1),
  review_workdays int not null default 5,   -- batas review dosen (hari kerja)
  revision_days int not null default 7      -- batas revisi mahasiswa (hari kalender)
);
insert into public.app_settings (id) values (1) on conflict do nothing;

create table if not exists public.holidays (
  day date primary key,
  note text
);

-- Tanggal hari ini di WIT
create or replace function public.today_wit() returns date
language sql stable as $$ select (now() at time zone 'Asia/Jayapura')::date $$;

-- Tambah n hari kerja (lewati Sabtu, Minggu, dan tabel holidays)
create or replace function public.add_workdays(start_date date, n int) returns date
language plpgsql stable as $$
declare d date := start_date; added int := 0;
begin
  while added < n loop
    d := d + 1;
    if extract(isodow from d) < 6 and not exists (select 1 from public.holidays h where h.day = d) then
      added := added + 1;
    end if;
  end loop;
  return d;
end $$;

-- ---------- Profil pengguna ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  nim text,
  role text not null default 'mahasiswa' check (role in ('mahasiswa','dosen')),
  supervisor_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- Profil otomatis saat mendaftar. Peran selalu mahasiswa;
-- dosen ditetapkan admin lewat SQL (lihat README).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, nim)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data->>'full_name',''),
          new.raw_user_meta_data->>'nim');
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Hanya admin yang boleh mengubah peran (ditolak bila pembaruan datang dari klien biasa).
create or replace function public.protect_role() returns trigger
language plpgsql as $$
begin
  if new.role is distinct from old.role and auth.role() = 'authenticated' then
    raise exception 'Peran tidak dapat diubah dari aplikasi';
  end if;
  if new.supervisor_id is not null and not exists
     (select 1 from public.profiles p where p.id = new.supervisor_id and p.role = 'dosen') then
    raise exception 'Pembimbing harus berperan dosen';
  end if;
  return new;
end $$;
drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_role();

-- ---------- Naskah yang dikirim ----------
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  lecturer_id uuid not null references public.profiles(id),
  parent_id uuid references public.submissions(id),
  version int not null default 1,
  stage text not null check (stage in ('Seminar Proposal','Seminar Hasil','Sidang Tutup','Naskah Final')),
  section text not null,               -- bab/subbab yang dikirim
  file_path text,                      -- berkas di bucket "naskah"
  doc_url text,                        -- tautan Google Docs/Drive (opsional)
  changes text,                        -- perubahan sejak kiriman terakhir
  questions text[] not null default '{}',
  next_target text,
  ai_usage text,
  status text not null default 'menunggu_review'
    check (status in ('menunggu_review','perlu_revisi','revisi_dikirim','disetujui')),
  submitted_at timestamptz not null default now(),
  review_due date,
  reviewed_at timestamptz,
  answers text[] not null default '{}',
  review_notes text,                   -- catatan wajib revisi
  review_suggestions text,             -- saran (tidak wajib)
  review_file_url text,                -- tautan berkas beranotasi (opsional)
  revision_due date,
  revised_at timestamptz
);
create index if not exists submissions_student_idx on public.submissions(student_id);
create index if not exists submissions_lecturer_idx on public.submissions(lecturer_id, status);

-- Nilai penting selalu diisi server, bukan dari klien.
create or replace function public.prepare_submission() returns trigger
language plpgsql security definer set search_path = public as $$
declare sup uuid; par record; cfg record;
begin
  select supervisor_id into sup from profiles where id = new.student_id and role = 'mahasiswa';
  if sup is null then raise exception 'Pilih dosen pembimbing di halaman Profil terlebih dahulu'; end if;
  if coalesce(array_length(new.questions,1),0) > 3 then raise exception 'Maksimal tiga pertanyaan'; end if;
  if new.file_path is null and coalesce(new.doc_url,'') = '' then
    raise exception 'Lampirkan berkas atau tautan naskah'; end if;
  select * into cfg from app_settings where id = 1;
  new.lecturer_id := sup;
  new.status := 'menunggu_review';
  new.submitted_at := now();
  new.review_due := add_workdays(today_wit(), cfg.review_workdays);
  new.reviewed_at := null; new.answers := '{}'; new.review_notes := null;
  new.review_suggestions := null; new.review_file_url := null;
  new.revision_due := null; new.revised_at := null;
  new.version := 1;
  if new.parent_id is not null then
    select * into par from submissions where id = new.parent_id;
    if par.student_id is distinct from new.student_id or par.status <> 'perlu_revisi' then
      raise exception 'Kiriman sebelumnya tidak sedang menunggu revisi';
    end if;
    new.version := par.version + 1;
    update submissions set status = 'revisi_dikirim', revised_at = now() where id = new.parent_id;
  end if;
  return new;
end $$;
drop trigger if exists submissions_prepare on public.submissions;
create trigger submissions_prepare before insert on public.submissions
  for each row execute function public.prepare_submission();

-- Dosen mengirim review lewat fungsi ini (tidak ada akses update langsung).
create or replace function public.submit_review(
  p_id uuid, p_answers text[], p_notes text, p_suggestions text,
  p_file_url text, p_decision text, p_revision_days int default null
) returns public.submissions
language plpgsql security definer set search_path = public as $$
declare s submissions; days int;
begin
  select * into s from submissions where id = p_id for update;
  if s.id is null or s.lecturer_id <> auth.uid() then raise exception 'Bukan mahasiswa bimbingan Anda'; end if;
  if s.status <> 'menunggu_review' then raise exception 'Naskah ini sudah direview'; end if;
  if p_decision not in ('perlu_revisi','disetujui') then raise exception 'Keputusan tidak dikenal'; end if;
  if p_decision = 'perlu_revisi' and coalesce(trim(p_notes),'') = '' then
    raise exception 'Isi catatan wajib revisi'; end if;
  select coalesce(p_revision_days, revision_days) into days from app_settings where id = 1;
  update submissions set
    status = p_decision, reviewed_at = now(), answers = coalesce(p_answers,'{}'),
    review_notes = p_notes, review_suggestions = p_suggestions, review_file_url = nullif(p_file_url,''),
    revision_due = case when p_decision = 'perlu_revisi' then today_wit() + greatest(days,1) end
  where id = p_id returning * into s;
  return s;
end $$;

-- ---------- Catatan email pengingat (agar tidak terkirim dua kali) ----------
create table if not exists public.notification_log (
  submission_id uuid references public.submissions(id) on delete cascade,
  kind text not null,
  sent_at timestamptz not null default now(),
  primary key (submission_id, kind)
);

-- ---------- Keamanan baris (RLS) ----------
alter table public.profiles enable row level security;
alter table public.submissions enable row level security;
alter table public.notification_log enable row level security;
alter table public.app_settings enable row level security;
alter table public.holidays enable row level security;

drop policy if exists "profil terlihat" on public.profiles;
create policy "profil terlihat" on public.profiles for select to authenticated
  using (id = auth.uid() or role = 'dosen' or supervisor_id = auth.uid());
drop policy if exists "ubah profil sendiri" on public.profiles;
create policy "ubah profil sendiri" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (full_name, nim, supervisor_id) on public.profiles to authenticated;

drop policy if exists "lihat naskah" on public.submissions;
create policy "lihat naskah" on public.submissions for select to authenticated
  using (student_id = auth.uid() or lecturer_id = auth.uid());
drop policy if exists "kirim naskah" on public.submissions;
create policy "kirim naskah" on public.submissions for insert to authenticated
  with check (student_id = auth.uid());

drop policy if exists "baca pengaturan" on public.app_settings;
create policy "baca pengaturan" on public.app_settings for select to authenticated using (true);
drop policy if exists "baca libur" on public.holidays;
create policy "baca libur" on public.holidays for select to authenticated using (true);

grant execute on function public.submit_review(uuid,text[],text,text,text,text,int) to authenticated;

-- ---------- Penyimpanan berkas naskah ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('naskah','naskah', false, 10485760,
  array['application/pdf','application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;

drop policy if exists "unggah ke folder sendiri" on storage.objects;
create policy "unggah ke folder sendiri" on storage.objects for insert to authenticated
  with check (bucket_id = 'naskah' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "baca naskah sendiri atau bimbingan" on storage.objects;
create policy "baca naskah sendiri atau bimbingan" on storage.objects for select to authenticated
  using (bucket_id = 'naskah' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.profiles p
               where p.id::text = (storage.foldername(name))[1] and p.supervisor_id = auth.uid())));
