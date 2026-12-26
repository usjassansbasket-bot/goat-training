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
-- Les nouveaux projets Supabase n'ouvrent plus les tables d'office : on autorise les comptes connectés (et eux seuls).
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.monsport_data to authenticated;
revoke all on public.monsport_data from anon;
