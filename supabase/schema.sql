-- RT Academy starter schema. Run in Supabase SQL Editor.
-- Set the admin email in Auth users and Netlify env VITE_ADMIN_EMAIL.
create extension if not exists pgcrypto;

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  explanation text not null default '',
  video_url text not null default '',
  sort_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.courses enable row level security;
alter table public.lessons enable row level security;

-- Public users can read published content.
drop policy if exists "Read published courses" on public.courses;
create policy "Read published courses" on public.courses for select using (published = true);
drop policy if exists "Read published lessons" on public.lessons;
create policy "Read published lessons" on public.lessons for select using (
  published = true and exists (
    select 1 from public.courses c where c.id = course_id and c.published = true
  )
);

-- IMPORTANT: Replace the email below with the exact owner/admin email.
-- Admin writes are checked server-side by auth.jwt() email, not just UI visibility.
drop policy if exists "Owner manages courses" on public.courses;
create policy "Owner manages courses" on public.courses for all
using ((auth.jwt() ->> 'email') = 'REPLACE_WITH_ADMIN_EMAIL')
with check ((auth.jwt() ->> 'email') = 'REPLACE_WITH_ADMIN_EMAIL');

drop policy if exists "Owner manages lessons" on public.lessons;
create policy "Owner manages lessons" on public.lessons for all
using ((auth.jwt() ->> 'email') = 'REPLACE_WITH_ADMIN_EMAIL')
with check ((auth.jwt() ->> 'email') = 'REPLACE_WITH_ADMIN_EMAIL');

-- Create a private video bucket. Public bucket URLs are used by this starter,
-- so only publish non-sensitive course videos. Add stricter storage policies before launch.
insert into storage.buckets (id, name, public)
values ('lesson-videos', 'lesson-videos', true)
on conflict (id) do nothing;

drop policy if exists "Owner uploads lesson videos" on storage.objects;
create policy "Owner uploads lesson videos" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'lesson-videos'
  and (auth.jwt() ->> 'email') = 'REPLACE_WITH_ADMIN_EMAIL'
);
