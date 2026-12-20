-- Lamarin V2 - skema database + Row Level Security
-- Jalankan di Supabase: SQL Editor -> paste seluruh file -> Run.
-- Aman dijalankan ulang (idempotent).


-- ============ helper ============
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ============ profiles ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  headline  text not null default '' check (char_length(headline) <= 160),
  phone     text not null default '' check (char_length(phone) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name',''), 120))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ folders ============
create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

-- ============ master_profiles (satu per user) ============
create table if not exists public.master_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  personal      jsonb not null default '{}'::jsonb,
  contact       jsonb not null default '{}'::jsonb,
  education     jsonb not null default '[]'::jsonb,
  work          jsonb not null default '[]'::jsonb,
  organizations jsonb not null default '[]'::jsonb,
  skills        jsonb not null default '[]'::jsonb,
  languages     jsonb not null default '[]'::jsonb,
  projects      jsonb not null default '[]'::jsonb,
  portfolio     jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  check (pg_column_size(personal)+pg_column_size(contact)+pg_column_size(education)+pg_column_size(work)
        +pg_column_size(organizations)+pg_column_size(skills)+pg_column_size(languages)
        +pg_column_size(projects)+pg_column_size(portfolio) < 1048576)
);

-- ============ cv_documents & cover_letters ============
-- client_id = id lokal (localStorage) agar migrasi idempotent (tidak dobel).
create table if not exists public.cv_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text check (char_length(client_id) <= 64),
  name text not null default 'Tanpa judul' check (char_length(name) between 1 and 200),
  target_position text not null default '' check (char_length(target_position) <= 200),
  template text not null default '' check (char_length(template) <= 64),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 2097152),
  favorite boolean not null default false,
  folder_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, client_id),
  foreign key (folder_id, user_id) references public.folders(id, user_id) on delete set null (folder_id)
);
create table if not exists public.cover_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text check (char_length(client_id) <= 64),
  name text not null default 'Tanpa judul' check (char_length(name) between 1 and 200),
  company text not null default '' check (char_length(company) <= 200),
  language text not null default 'id' check (language in ('id','en')),
  template text not null default '' check (char_length(template) <= 64),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 2097152),
  favorite boolean not null default false,
  folder_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, client_id),
  foreign key (folder_id, user_id) references public.folders(id, user_id) on delete set null (folder_id)
);

-- ============ job_applications & application_notes ============
create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  company_name text not null check (char_length(company_name) between 1 and 200),
  job_position text not null check (char_length(job_position) between 1 and 200),
  job_description text not null default '' check (char_length(job_description) <= 20000),
  application_date date,
  job_source text not null default '' check (char_length(job_source) <= 120),
  cv_id uuid,
  cover_letter_id uuid,
  status text not null default 'draft'
    check (status in ('draft','applied','interview','assessment','offered','rejected')),
  interview_at timestamptz,
  follow_up_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  -- CV / surat yang dipakai wajib milik user yang sama
  foreign key (cv_id, user_id) references public.cv_documents(id, user_id) on delete set null (cv_id),
  foreign key (cover_letter_id, user_id) references public.cover_letters(id, user_id) on delete set null (cover_letter_id)
);
create table if not exists public.application_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  application_id uuid not null,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now(),
  foreign key (application_id, user_id) references public.job_applications(id, user_id) on delete cascade
);

-- ============ certificates ============
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  issuer text not null default '' check (char_length(issuer) <= 200),
  issued_on date,
  expires_on date,
  credential_url text not null default '' check (char_length(credential_url) <= 500
    and (credential_url = '' or credential_url ~* '^https?://')),
  created_at timestamptz not null default now()
);

-- ============ document_versions ============
create table if not exists public.document_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  doc_type text not null check (doc_type in ('cv','surat')),
  doc_id uuid not null,
  name text not null default '',
  data jsonb not null check (pg_column_size(data) < 2097152),
  created_at timestamptz not null default now()
);
create index if not exists document_versions_doc on public.document_versions (user_id, doc_type, doc_id, created_at desc);

-- simpan versi lama saat isi dokumen berubah, maksimal 30 per dokumen
create or replace function public.snapshot_version() returns trigger
language plpgsql security definer set search_path = public as $$
declare t text := tg_argv[0];
begin
  if new.data is distinct from old.data then
    insert into public.document_versions (user_id, doc_type, doc_id, name, data)
    values (old.user_id, t, old.id, old.name, old.data);
    delete from public.document_versions v
     where v.user_id = old.user_id and v.doc_type = t and v.doc_id = old.id
       and v.id not in (select id from public.document_versions
                         where user_id = old.user_id and doc_type = t and doc_id = old.id
                         order by created_at desc limit 30);
  end if;
  return new;
end $$;
drop trigger if exists cv_snapshot on public.cv_documents;
create trigger cv_snapshot before update on public.cv_documents
  for each row execute function public.snapshot_version('cv');
drop trigger if exists cl_snapshot on public.cover_letters;
create trigger cl_snapshot before update on public.cover_letters
  for each row execute function public.snapshot_version('surat');

-- ============ audit_log (append-only untuk user) ============
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  event text not null check (char_length(event) <= 60),
  meta jsonb not null default '{}'::jsonb check (pg_column_size(meta) < 4096),
  created_at timestamptz not null default now()
);

-- ============ updated_at triggers ============
do $$ declare t text; begin
  foreach t in array array['profiles','master_profiles','cv_documents','cover_letters','job_applications'] loop
    execute format('drop trigger if exists %I_upd on public.%I', t, t);
    execute format('create trigger %I_upd before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- ============ Row Level Security ============
do $$ declare t text; begin
  foreach t in array array['profiles','folders','master_profiles','cv_documents','cover_letters',
    'job_applications','application_notes','certificates','document_versions','audit_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
  end loop;
end $$;

-- profiles: kunci = id
drop policy if exists profiles_sel on public.profiles;
drop policy if exists profiles_ins on public.profiles;
drop policy if exists profiles_upd on public.profiles;
create policy profiles_sel on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_ins on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_upd on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- tabel lain dengan user_id: CRUD hanya pemilik
do $$ declare t text; begin
  foreach t in array array['folders','master_profiles','cv_documents','cover_letters',
    'job_applications','application_notes','certificates'] loop
    execute format('drop policy if exists %I_sel on public.%I', t, t);
    execute format('drop policy if exists %I_ins on public.%I', t, t);
    execute format('drop policy if exists %I_upd on public.%I', t, t);
    execute format('drop policy if exists %I_del on public.%I', t, t);
    execute format('create policy %I_sel on public.%I for select to authenticated using (user_id = (select auth.uid()))', t, t);
    execute format('create policy %I_ins on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t, t);
    execute format('create policy %I_upd on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t, t);
    execute format('create policy %I_del on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t, t);
  end loop;
end $$;

-- versi: boleh baca & hapus milik sendiri; tulis hanya lewat trigger
drop policy if exists document_versions_sel on public.document_versions;
drop policy if exists document_versions_del on public.document_versions;
create policy document_versions_sel on public.document_versions for select to authenticated using (user_id = (select auth.uid()));
create policy document_versions_del on public.document_versions for delete to authenticated using (user_id = (select auth.uid()));

-- audit: user hanya boleh menambah dan membaca log miliknya (tidak bisa ubah/hapus)
drop policy if exists audit_log_sel on public.audit_log;
drop policy if exists audit_log_ins on public.audit_log;
create policy audit_log_sel on public.audit_log for select to authenticated using (user_id = (select auth.uid()));
create policy audit_log_ins on public.audit_log for insert to authenticated with check (user_id = (select auth.uid()));

-- ============ hak akses tabel (least privilege) ============
revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.folders, public.master_profiles, public.cv_documents,
  public.cover_letters, public.job_applications, public.application_notes, public.certificates to authenticated;
grant select, delete on public.document_versions to authenticated;
grant select, insert on public.audit_log to authenticated;
-- default untuk tabel baru di masa depan: tidak ada akses otomatis
alter default privileges in schema public revoke all on tables from anon, authenticated;

-- ============ hapus akun (data ikut terhapus lewat ON DELETE CASCADE) ============
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  insert into public.audit_log (user_id, event) values (null, 'account_deleted');
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
