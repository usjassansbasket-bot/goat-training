-- Mode coach : un athlète partage son suivi avec un coach grâce à un code à usage unique, sans compte ni e-mail.
-- La table est fermée : on ne passe que par les fonctions ci-dessous, avec une clé secrète gardée sur chaque téléphone.
-- Seules les empreintes (sha256) des clés et des codes sont stockées.
create table if not exists public.coach_shares (
  id uuid primary key default gen_random_uuid(),
  athlete_key text not null unique,
  coach_key text,
  code_key text unique,
  code_expires_at timestamptz,
  name text not null default '',
  data jsonb not null default '{}'::jsonb,
  data_at timestamptz not null default now(),
  program jsonb,
  program_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists coach_shares_coach on public.coach_shares (coach_key);
alter table public.coach_shares enable row level security;
revoke all on public.coach_shares from anon, authenticated;

create or replace function public.coach_hash(p text) returns text
language plpgsql immutable set search_path = '' as $$
begin
  if p is null or length(p) < 40 or length(p) > 200 then raise exception 'cle invalide'; end if;
  return encode(sha256(convert_to(p, 'UTF8')), 'hex');
end $$;

-- Athlète : ouvre le partage (ou demande un nouveau code) et reçoit un code valable 24 h.
create or replace function public.share_open(p_secret text, p_name text, p_data jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare v_code text; v_key text := public.coach_hash(p_secret);
begin
  if octet_length(p_data::text) > 3000000 then raise exception 'trop de donnees'; end if;
  delete from public.coach_shares where coach_key is null and code_expires_at < now() - interval '1 day';
  if (select count(*) from public.coach_shares) >= 200 then raise exception 'partage complet'; end if;
  v_code := upper(substr(encode(sha256(uuid_send(gen_random_uuid())), 'hex'), 1, 10));
  insert into public.coach_shares (athlete_key, code_key, code_expires_at, name, data)
  values (v_key, encode(sha256(convert_to(v_code, 'UTF8')), 'hex'), now() + interval '24 hours', left(coalesce(p_name, ''), 60), p_data)
  on conflict (athlete_key) do update set code_key = excluded.code_key, code_expires_at = excluded.code_expires_at,
    coach_key = null, name = excluded.name, data = excluded.data, data_at = now(), program = null, program_at = null;
  return v_code;
end $$;

-- Athlète : envoie son suivi, et récupère le programme posé par le coach.
create or replace function public.share_push(p_secret text, p_name text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.coach_shares;
begin
  if octet_length(p_data::text) > 3000000 then raise exception 'trop de donnees'; end if;
  update public.coach_shares set name = left(coalesce(p_name, ''), 60), data = p_data, data_at = now()
  where athlete_key = public.coach_hash(p_secret) returning * into r;
  if not found then return jsonb_build_object('open', false); end if;
  return jsonb_build_object('open', true, 'linked', r.coach_key is not null, 'program', r.program, 'program_at', r.program_at);
end $$;

-- Athlète : coupe le partage et efface tout.
create or replace function public.share_stop(p_secret text) returns void
language sql security definer set search_path = '' as $$
  delete from public.coach_shares where athlete_key = public.coach_hash(p_secret);
$$;

-- Coach : utilise le code (une seule fois).
create or replace function public.coach_join(p_code text, p_secret text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  update public.coach_shares set coach_key = public.coach_hash(p_secret), code_key = null, code_expires_at = null
  where code_key = encode(sha256(convert_to(upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g')), 'UTF8')), 'hex')
    and coach_key is null and code_expires_at > now()
  returning id into v_id;
  return v_id;
end $$;

-- Coach : suivi de ses athlètes.
create or replace function public.coach_list(p_secret text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'data', data, 'data_at', data_at, 'program', program, 'program_at', program_at) order by name), '[]'::jsonb)
  from public.coach_shares where coach_key = public.coach_hash(p_secret);
$$;

-- Coach : pose un programme (null = aucun programme).
create or replace function public.coach_set_program(p_secret text, p_id uuid, p_program jsonb) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare v_at timestamptz;
begin
  if octet_length(coalesce(p_program, 'null'::jsonb)::text) > 1000000 then raise exception 'trop de donnees'; end if;
  update public.coach_shares set program = p_program, program_at = clock_timestamp()
  where id = p_id and coach_key = public.coach_hash(p_secret) returning program_at into v_at;
  return v_at;
end $$;

-- Coach : arrête de suivre (les données en ligne sont effacées, celles du téléphone de l'athlète restent).
create or replace function public.coach_leave(p_secret text, p_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.coach_shares where id = p_id and coach_key = public.coach_hash(p_secret);
$$;

revoke all on function public.coach_hash(text), public.share_open(text, text, jsonb), public.share_push(text, text, jsonb), public.share_stop(text),
  public.coach_join(text, text), public.coach_list(text), public.coach_set_program(text, uuid, jsonb), public.coach_leave(text, uuid) from public, anon, authenticated;
grant execute on function public.share_open(text, text, jsonb), public.share_push(text, text, jsonb), public.share_stop(text),
  public.coach_join(text, text), public.coach_list(text), public.coach_set_program(text, uuid, jsonb), public.coach_leave(text, uuid) to anon, authenticated;
