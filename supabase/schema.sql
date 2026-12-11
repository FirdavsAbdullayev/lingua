-- Run this file once in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  english text not null,
  uzbek text not null default '',
  example text not null default '',
  note text not null default '',
  level text not null default 'new' check (level in ('new','learning','known')),
  due_at timestamptz not null default now(),
  review_count integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists words_user_due_idx on public.words(user_id, due_at);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Mening konspektim',
  content text not null default '',
  updated_at timestamptz not null default now(),
  unique(user_id, title)
);

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'light' check (theme in ('light','dark')),
  updated_at timestamptz not null default now()
);

alter table public.words enable row level security;
alter table public.tasks enable row level security;
alter table public.notes enable row level security;
alter table public.user_settings enable row level security;

drop policy if exists "Only owner can manage words" on public.words;
create policy "Only owner can manage words" on public.words for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Only owner can manage tasks" on public.tasks;
create policy "Only owner can manage tasks" on public.tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Only owner can manage notes" on public.notes;
create policy "Only owner can manage notes" on public.notes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Only owner can manage settings" on public.user_settings;
create policy "Only owner can manage settings" on public.user_settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
