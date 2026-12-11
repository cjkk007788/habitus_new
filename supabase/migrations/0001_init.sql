-- Habitus 초기 스키마: profiles, items + RLS
-- Supabase 대시보드 → SQL Editor 에 붙여넣고 Run

-- ── profiles ─────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null
    check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text check (char_length(display_name) <= 30),
  bio text check (char_length(bio) <= 80),
  created_at timestamptz not null default now()
);

-- ── items ────────────────────────────────────────────────
create type public.item_category as enum ('movie', 'book', 'music');

create table public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category public.item_category not null,
  title text not null check (char_length(title) between 1 and 200),
  subtitle text check (char_length(subtitle) <= 200),   -- 감독 / 저자 / 아티스트
  image_url text check (image_url ~ '^https://'),
  comment text check (char_length(comment) <= 100),
  external_id text,                                     -- TMDB id, ISBN, iTunes id
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index items_user_category_position_idx
  on public.items (user_id, category, position);

-- ── RLS: 읽기는 누구나, 쓰기는 본인만 ───────────────────────
alter table public.profiles enable row level security;
alter table public.items enable row level security;

create policy "profiles are public"
  on public.profiles for select using (true);
create policy "users insert own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);
create policy "users update own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "items are public"
  on public.items for select using (true);
create policy "users insert own items"
  on public.items for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "users update own items"
  on public.items for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "users delete own items"
  on public.items for delete to authenticated
  using ((select auth.uid()) = user_id);
