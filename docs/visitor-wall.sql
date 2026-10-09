-- The Architect's wall, shared: one row per anomaly (a visitor's browser), read and written only through two functions.
--
-- To turn it on:
--   1. Make a free project at supabase.com.
--   2. In its SQL editor, run this file once.
--   3. In Project settings, API keys, copy the project URL and the publishable key (or the older anon key) into
--      main/matrix/hosted.js: export const HOSTED = {url:'https://<project>.supabase.co', key:'sb_publishable_...'};
-- Both are meant to be public: the table itself is closed to them; only wall() and visit() below are open.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.visitors (
  id          bigint primary key check (id between 0 and 4294967295),
  secret_hash text not null,                                   -- sha-256 of the secret the visitor's browser keeps
  record      jsonb not null check (jsonb_typeof(record) = 'object' and pg_column_size(record) < 2048),
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now()
);
create index if not exists visitors_last_seen on public.visitors (last_seen desc);

-- closed: row level security on with no policies, and no grants, so nobody reads or writes the table directly
alter table public.visitors enable row level security;
revoke all on public.visitors from anon, authenticated;

-- the wall: the latest n anomalies (at most 200), without their secrets
create or replace function public.wall(n int default 60)
returns table (id bigint, record jsonb, last_seen timestamptz)
language sql stable security definer set search_path = public as $$
  select v.id, v.record, v.last_seen from public.visitors v order by v.last_seen desc limit least(greatest(n, 1), 200);
$$;

-- a visit: a new anomaly's row, or an update to one, which only the secret it was made with can overwrite
create or replace function public.visit(p_id bigint, p_secret text, p_record jsonb)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare h text;
begin
  if p_id is null or p_id < 0 or p_id > 4294967295 or p_secret is null or length(p_secret) not between 32 and 128
     or p_record is null or jsonb_typeof(p_record) <> 'object' or pg_column_size(p_record) >= 2048 then
    raise exception 'not a visit';
  end if;
  h := encode(digest(p_secret, 'sha256'), 'hex');
  insert into public.visitors as v (id, secret_hash, record) values (p_id, h, p_record)
  on conflict (id) do update set record = excluded.record, last_seen = now() where v.secret_hash = h;
end $$;

revoke all on function public.wall(int), public.visit(bigint, text, jsonb) from public;
grant execute on function public.wall(int), public.visit(bigint, text, jsonb) to anon, authenticated;
