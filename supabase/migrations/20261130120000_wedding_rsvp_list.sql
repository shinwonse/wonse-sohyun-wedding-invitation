-- The couple reads the 참석 의사 answers on /rsvp with their own key, checked here like the time
-- capsule's: the anon key alone still can't read wedding.rsvp.

-- Single row: bcrypt hash of the key (null = nobody can read yet). Set or change it in the SQL editor:
--   update wedding.rsvp_settings set key_hash = extensions.crypt('<key>', extensions.gen_salt('bf', 8));
create table wedding.rsvp_settings (
  id boolean primary key default true check (id),
  key_hash text
);
insert into wedding.rsvp_settings default values;
alter table wedding.rsvp_settings enable row level security;

create function public.wedding_rsvp_list(p_key text)
returns table (id uuid, side text, name text, attending boolean, party_size integer, meal text, message text, created_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  v_hash text;
begin
  select s.key_hash into v_hash from wedding.rsvp_settings s;
  if v_hash is null or v_hash <> extensions.crypt(coalesce(p_key, ''), v_hash) then
    raise exception 'rsvp_wrong_key';
  end if;
  return query
    select r.id, r.side, r.name, r.attending, r.party_size, r.meal, r.message, r.created_at
    from wedding.rsvp r order by r.created_at desc;
end;
$$;

revoke all on function public.wedding_rsvp_list(text) from public, anon, authenticated;
grant execute on function public.wedding_rsvp_list(text) to anon, service_role;
