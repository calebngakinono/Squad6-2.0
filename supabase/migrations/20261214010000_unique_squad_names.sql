-- Squad names are unique (2026-12-14): two squads can't share a name, ignoring capitals and extra spaces,
-- so "Sharks" and " sharks " are the same name. Squad names are public on city standings, where two squads
-- with one name would be confusing.
--
-- Checked in create_squad, not by a unique index: staging already has squads that share a name, and this
-- migration must not rename anyone's squad. Archived squads free their name. The app asks
-- squad_name_available() while the person types, and create_squad() is the guard that counts.

create function public.squad_name_key(n text)
returns text
language sql
immutable
set search_path = ''
as $$ select lower(regexp_replace(btrim(n), '\s+', ' ', 'g')) $$;

create index squads_name_key_idx on public.squads (public.squad_name_key(name)) where archived_at is null;

create function public.squad_name_available(squad_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_user();
  if char_length(btrim(coalesce(squad_name, ''))) not between 2 and 40 then
    return false;
  end if;
  return not exists (
    select 1 from public.squads s
    where s.archived_at is null and public.squad_name_key(s.name) = public.squad_name_key(squad_name)
  );
end;
$$;
revoke all on function public.squad_name_available(text) from public, anon;
grant execute on function public.squad_name_available(text) to authenticated;

create or replace function public.create_squad(squad_name text, squad_city_id bigint, squad_description text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user();
  new_id uuid;
  label text := public.city_label(squad_city_id);
begin
  -- Serialize this athlete's squad actions, and everyone creating a squad with this name.
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('squad-name:' || public.squad_name_key(squad_name), 0));

  if label is null then
    raise exception 'city_required' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.squad_members where user_id = uid and left_at is null) then
    raise exception 'already_in_squad' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.squads s
    where s.archived_at is null and public.squad_name_key(s.name) = public.squad_name_key(squad_name)
  ) then
    raise exception 'squad_name_taken' using errcode = 'P0001';
  end if;
  if (select count(*) from public.squads
      where created_by = uid and created_at > now() - interval '30 days') >= 3 then
    raise exception 'squad_creation_limit' using errcode = 'P0001';
  end if;

  insert into public.squads (name, city, city_id, description, created_by)
  values (regexp_replace(btrim(squad_name), '\s+', ' ', 'g'), label, squad_city_id, nullif(btrim(squad_description), ''), uid)
  returning id into new_id;

  insert into public.squad_members (squad_id, user_id, role) values (new_id, uid, 'captain');
  insert into public.squad_invite_codes (squad_id, code) values (new_id, public.generate_invite_code());

  -- Being in a squad ends any other pending requests.
  update public.squad_join_requests set status = 'cancelled', decided_at = now()
  where user_id = uid and status = 'pending';

  return new_id;
end;
$$;
revoke all on function public.create_squad(text, bigint, text) from public, anon;
grant execute on function public.create_squad(text, bigint, text) to authenticated;
