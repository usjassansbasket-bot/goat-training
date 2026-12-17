-- MonSport : une ligne par compte, avec toutes les données de l'appli.
-- À coller une fois dans Supabase > SQL Editor > New query > Run.
create table if not exists public.monsport_data (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.monsport_data enable row level security;
drop policy if exists "chacun ses données" on public.monsport_data;
create policy "chacun ses données" on public.monsport_data
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
