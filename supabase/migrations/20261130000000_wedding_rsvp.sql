-- 참석 의사 (RSVP). Same rules as the first migration: lives in the `wedding` schema, written only
-- through public.wedding_rsvp_add. Values are stored in Korean so the table reads as-is in the dashboard.
--
-- Headcount (a guest who answered twice: count their latest row). Meal is optional, so `meals` is a floor:
--   select side, sum(party_size) as guests, sum(party_size) filter (where meal = '예정') as meals
--   from (select distinct on (side, name) * from wedding.rsvp order by side, name, created_at desc) r
--   where attending group by side;

create table wedding.rsvp (
  id uuid primary key default gen_random_uuid(),
  side text not null check (side in ('신랑측', '신부측')),
  name text not null check (char_length(name) between 1 and 20),
  attending boolean not null,
  -- guests including themselves; only when attending
  party_size integer check (party_size between 1 and 10),
  -- optional, only when attending
  meal text check (meal in ('예정', '안 함', '미정')),
  -- 전달 사항, optional
  message text check (char_length(message) between 1 and 300),
  created_at timestamptz not null default now(),
  check (attending = (party_size is not null) and (attending or meal is null))
);
alter table wedding.rsvp enable row level security;

create function public.wedding_rsvp_add(p_side text, p_name text, p_attending boolean, p_party_size integer, p_meal text, p_message text)
returns uuid
language sql security definer set search_path = ''
as $$
  insert into wedding.rsvp (side, name, attending, party_size, meal, message)
  values (p_side, btrim(p_name), p_attending, p_party_size, p_meal, nullif(btrim(p_message), ''))
  returning id;
$$;

revoke all on function public.wedding_rsvp_add(text, text, boolean, integer, text, text) from public, anon, authenticated;
grant execute on function public.wedding_rsvp_add(text, text, boolean, integer, text, text) to anon, service_role;
