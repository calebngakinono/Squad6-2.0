-- Squad commitments and custom rules (v2 workstream 6, 2026-12-19). Removes no existing data.
-- destructive-ok: the only delete is the unchanged copy of mod_remove_content's "likes on a removed post" (a
-- moderator-only action, logged), carried over when the function gains squad rules. Applying this deletes nothing.
--
-- An optional, social accountability layer a squad's captain can set up: a weekly workout expectation,
-- preferred days and schedule, group days, rest days, up to five rules and one optional voluntary social
-- consequence ("whoever misses organizes the next group activity").
--
-- Kept apart from competition on purpose: nothing here reads or writes points, scores, the ledger,
-- eligibility, rankings or achievements, and no payment, debt or penalty is recorded anywhere.
--
-- - Anyone signed in can read a squad's commitments (prospective members see them before joining).
-- - Only the captain changes them, through set_squad_commitments(). Every change tells the other members.
--   A material change (the weekly expectation, a rule or the consequence) raises the version, and members
--   are asked to read and agree (acknowledge_squad_commitments). Not agreeing changes nothing for them.
-- - Rules pass the word filter and can be reported (report_squad_rule); moderators review them on the
--   moderation page like any other report and can remove a rule.
-- - Reminders: the captain can turn them on for the squad; each member can turn them off for themselves
--   (notification_preferences.commitments).

-- 1. Commitments --------------------------------------------------------------------------------------
create table public.squad_commitments (
  squad_id uuid primary key references public.squads (id) on delete cascade,
  weekly_workouts smallint check (weekly_workouts between 1 and 7),
  -- Days as ISO weekday numbers: 1 Monday ... 7 Sunday.
  preferred_days smallint[] not null default '{}' check (preferred_days <@ '{1,2,3,4,5,6,7}'),
  group_days smallint[] not null default '{}' check (group_days <@ '{1,2,3,4,5,6,7}'),
  rest_days smallint[] not null default '{}' check (rest_days <@ '{1,2,3,4,5,6,7}' and not (rest_days && group_days)),
  -- Preferred training schedule, in the squad's words ("Mornings before work").
  schedule text check (char_length(schedule) <= 120),
  reminders boolean not null default false,
  -- Raised by every material change; members agree to a version.
  version int not null default 1 check (version >= 1),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
comment on table public.squad_commitments is
  'Optional squad commitments (social only: never points, payments or penalties). Captain sets them with set_squad_commitments().';

create table public.squad_rules (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.squads (id) on delete cascade,
  -- rule: up to five. consequence: at most one, always voluntary and social.
  kind text not null check (kind in ('rule', 'consequence')),
  body text not null check (char_length(btrim(body)) between 3 and 160),
  position smallint not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  -- Set when the captain takes the rule out or a moderator removes it (kept for reports and the log).
  removed_at timestamptz,
  removed_by_moderator boolean not null default false
);
create index squad_rules_squad on public.squad_rules (squad_id) where removed_at is null;
comment on table public.squad_rules is 'A squad''s custom rules and voluntary consequence. Captain-written; reportable.';

create table public.squad_rule_reports (
  id uuid primary key default gen_random_uuid(),
  rule_id uuid not null references public.squad_rules (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (rule_id, reporter_id)
);
comment on table public.squad_rule_reports is 'Reports of squad rules, for moderators. Written by report_squad_rule() only.';

-- Which version of its squad's commitments a member last agreed to.
alter table public.squad_members add column commitments_version int not null default 0;
comment on column public.squad_members.commitments_version is
  'The commitments version this member agreed to (acknowledge_squad_commitments). Never affects points.';

alter table public.squad_commitments enable row level security;
create policy "squad_commitments: signed-in read" on public.squad_commitments for select to authenticated using (true);
revoke all on public.squad_commitments from anon, authenticated;
grant select on public.squad_commitments to authenticated;

alter table public.squad_rules enable row level security;
create policy "squad_rules: signed-in read current" on public.squad_rules for select to authenticated using (removed_at is null);
revoke all on public.squad_rules from anon, authenticated;
grant select on public.squad_rules to authenticated;

alter table public.squad_rule_reports enable row level security;
create policy "squad_rule_reports: own read" on public.squad_rule_reports for select to authenticated using (reporter_id = (select auth.uid()));
revoke all on public.squad_rule_reports from anon, authenticated;
grant select on public.squad_rule_reports to authenticated;

-- The word filter and suspensions apply to rules like any other text.
create trigger moderation_guard before insert or update on public.squad_rules
  for each row execute function public.moderation_guard('created_by', 'body');
create trigger moderation_guard before insert or update on public.squad_commitments
  for each row execute function public.moderation_guard('updated_by', 'schedule');

-- Someone who joins saw the commitments before joining: they start agreed to the current version.
create function public.squad_member_commitments_on_join()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.commitments_version := coalesce((select c.version from public.squad_commitments c where c.squad_id = new.squad_id), 0);
  return new;
end;
$$;
revoke all on function public.squad_member_commitments_on_join() from public, anon, authenticated;
create trigger squad_member_commitments_on_join before insert on public.squad_members
  for each row execute function public.squad_member_commitments_on_join();

-- 2. Notifications: one more kind, for commitment reminders and changes -------------------------------
alter table public.notification_preferences add column commitments boolean not null default true;
alter table public.notification_outbox drop constraint notification_outbox_kind_check;
alter table public.notification_outbox add constraint notification_outbox_kind_check
  check (kind in ('scoring', 'goal_progress', 'squad_activity', 'squad_messages', 'challenges', 'reminders',
                  'direct_messages', 'moderation', 'commitments'));

-- Same as before, with commitments (change notices and reminders) capped at 3 a day.
create or replace function public.enqueue_notification(target uuid, kind text, title text, body text, url text, dedupe_key text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  wants boolean;
  cap int := case kind when 'squad_activity' then 4 when 'squad_messages' then 12 when 'reminders' then 1
                       when 'goal_progress' then 1 when 'commitments' then 3 else 20 end;
begin
  execute format('select coalesce((select %I from public.notification_preferences where user_id = $1), $2)', kind)
    into wants using target, kind <> 'reminders';
  if not wants then
    return false;
  end if;
  if (select count(*) from public.notification_outbox o
      where o.user_id = target and o.kind = enqueue_notification.kind and o.created_at > now() - interval '24 hours') >= cap then
    return false;
  end if;
  insert into public.notification_outbox (user_id, kind, title, body, url, dedupe_key, send_after)
  values (target, kind, left(title, 120), left(body, 240), url, dedupe_key, public.notification_send_time(target))
  on conflict on constraint notification_outbox_dedupe_key_key do nothing;
  return found;
end;
$$;

-- 3. Setting them (the captain) ----------------------------------------------------------------------
-- Replaces the caller's squad's commitments as a whole. Empty rules and a null expectation mean none.
-- Returns the version now in force.
create function public.set_squad_commitments(
  weekly_workouts int,
  preferred_days int[],
  group_days int[],
  rest_days int[],
  schedule text,
  reminders boolean,
  rules text[],
  consequence text
)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user();
  sid uuid;
  squad_name text;
  old public.squad_commitments;
  new_rules text[];
  old_rules text[];
  old_consequence text;
  new_consequence text := nullif(btrim(coalesce(consequence, '')), '');
  material boolean;
  v int;
  m record;
  r text;
  i int := 0;
begin
  select sm.squad_id, s.name into sid, squad_name
  from public.squad_members sm join public.squads s on s.id = sm.squad_id
  where sm.user_id = uid and sm.left_at is null and sm.role = 'captain';
  if sid is null then
    raise exception 'not_captain' using errcode = 'P0001';
  end if;

  -- Rules: trimmed, blanks dropped, duplicates dropped, at most five.
  select coalesce(array_agg(b order by o), '{}') into new_rules
  from (select distinct on (lower(btrim(x))) btrim(x) as b, o
        from unnest(coalesce(rules, '{}')) with ordinality u(x, o)
        where btrim(x) <> '' order by lower(btrim(x)), o) d;
  if cardinality(new_rules) > 5 then
    raise exception 'too_many_rules' using errcode = 'P0001';
  end if;
  if weekly_workouts is not null and weekly_workouts not between 1 and 7 then
    raise exception 'invalid_commitments' using errcode = 'P0001';
  end if;

  select * into old from public.squad_commitments c where c.squad_id = sid for update;
  select coalesce(array_agg(sr.body order by sr.body), '{}') into old_rules
    from public.squad_rules sr where sr.squad_id = sid and sr.kind = 'rule' and sr.removed_at is null;
  select sr.body into old_consequence
    from public.squad_rules sr where sr.squad_id = sid and sr.kind = 'consequence' and sr.removed_at is null;

  material := old.squad_id is null
    or old.weekly_workouts is distinct from weekly_workouts::smallint
    -- Same rules in a different order aren't a change anyone needs to agree to.
    or old_rules is distinct from (select coalesce(array_agg(x order by x), '{}') from unnest(new_rules) x)
    or old_consequence is distinct from new_consequence;
  v := case when old.squad_id is null then 1 when material then old.version + 1 else old.version end;

  insert into public.squad_commitments as c (squad_id, weekly_workouts, preferred_days, group_days, rest_days, schedule,
                                             reminders, version, updated_at, updated_by)
  values (sid, weekly_workouts, coalesce(preferred_days, '{}'), coalesce(group_days, '{}'), coalesce(rest_days, '{}'),
          nullif(btrim(coalesce(schedule, '')), ''), coalesce(reminders, false), v, now(), uid)
  on conflict (squad_id) do update set
    weekly_workouts = excluded.weekly_workouts, preferred_days = excluded.preferred_days, group_days = excluded.group_days,
    rest_days = excluded.rest_days, schedule = excluded.schedule, reminders = excluded.reminders,
    version = excluded.version, updated_at = excluded.updated_at, updated_by = excluded.updated_by;

  -- Rules that stay keep their id (and their reports); the rest are taken out, new ones added.
  update public.squad_rules sr set removed_at = now()
  where sr.squad_id = sid and sr.removed_at is null
    and ((sr.kind = 'rule' and not (sr.body = any (new_rules)))
         or (sr.kind = 'consequence' and sr.body is distinct from new_consequence));
  foreach r in array new_rules loop
    i := i + 1;
    update public.squad_rules sr set position = i where sr.squad_id = sid and sr.kind = 'rule' and sr.removed_at is null and sr.body = r;
    if not found then
      insert into public.squad_rules (squad_id, kind, body, position, created_by) values (sid, 'rule', r, i, uid);
    end if;
  end loop;
  if new_consequence is not null and not exists (
    select 1 from public.squad_rules sr where sr.squad_id = sid and sr.kind = 'consequence' and sr.removed_at is null
  ) then
    insert into public.squad_rules (squad_id, kind, body, position, created_by) values (sid, 'consequence', new_consequence, 0, uid);
  end if;

  -- The captain agrees to what they wrote; everyone else hears about it.
  update public.squad_members set commitments_version = v where squad_id = sid and user_id = uid and left_at is null;
  for m in select sm.user_id from public.squad_members sm where sm.squad_id = sid and sm.left_at is null and sm.user_id <> uid loop
    perform public.enqueue_notification(m.user_id, 'commitments', squad_name,
      case when material then 'Your squad''s commitments changed. Open your squad to read them and agree.'
           else 'Your squad updated its training days.' end,
      '/squad', 'commitments:' || sid || ':' || m.user_id || ':' || v || ':' || clock_timestamp()::text);
  end loop;
  return v;
end;
$$;
revoke all on function public.set_squad_commitments(int, int[], int[], int[], text, boolean, text[], text) from public, anon;
grant execute on function public.set_squad_commitments(int, int[], int[], int[], text, boolean, text[], text) to authenticated;

-- 4. Agreeing and reporting (members) ----------------------------------------------------------------
-- I've read my squad's commitments at this version. A stale version (changed since) is refused.
create function public.acknowledge_squad_commitments(seen_version int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user();
  sid uuid;
  current_version int;
begin
  select sm.squad_id into sid from public.squad_members sm where sm.user_id = uid and sm.left_at is null;
  if sid is null then
    raise exception 'not_in_squad' using errcode = 'P0001';
  end if;
  select c.version into current_version from public.squad_commitments c where c.squad_id = sid;
  if current_version is null or seen_version is distinct from current_version then
    raise exception 'commitments_changed' using errcode = 'P0001';
  end if;
  update public.squad_members set commitments_version = current_version where squad_id = sid and user_id = uid and left_at is null;
end;
$$;
revoke all on function public.acknowledge_squad_commitments(int) from public, anon;
grant execute on function public.acknowledge_squad_commitments(int) to authenticated;

-- Report a rule or consequence as inappropriate (once per person per rule).
create function public.report_squad_rule(rule uuid, reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user();
begin
  if not exists (select 1 from public.squad_rules sr where sr.id = rule and sr.removed_at is null) then
    raise exception 'rule_not_found' using errcode = 'P0001';
  end if;
  insert into public.squad_rule_reports (rule_id, reporter_id, reason)
  values (rule, uid, nullif(left(btrim(coalesce(reason, '')), 500), ''))
  on conflict (rule_id, reporter_id) do nothing;
end;
$$;
revoke all on function public.report_squad_rule(uuid, text) from public, anon;
grant execute on function public.report_squad_rule(uuid, text) to authenticated;

create trigger notify_moderators after insert on public.squad_rule_reports
  for each row execute function public.notify_moderators_on_report('a squad rule', 'rule_id');

-- 5. Reminders ---------------------------------------------------------------------------------------
-- Same as before (goal progress and the opt-in reminder at 17:00 local), plus, for squads that turned
-- reminders on and members who haven't turned them off:
--   - 08:00 on a group day: "Group workout today".
--   - 17:00 on Thursday, below the squad's weekly expectation: how many so far. Never mentions consequences.
create or replace function public.queue_scheduled_notifications(at timestamptz default now())
returns int language plpgsql security definer set search_path = '' as $$
declare
  r record;
  n int := 0;
  c public.squad_commitments;
  squad_name text;
  so_far int;
begin
  for r in
    select pp.user_id, pp.weekly_commitment as goal, (at at time zone pp.home_timezone) as local_ts,
           date_trunc('week', (at at time zone pp.home_timezone))::date as week_start,
           extract(hour from at at time zone pp.home_timezone)::int as local_hour
    from public.profile_private pp
    where pp.home_timezone is not null
      and extract(hour from at at time zone pp.home_timezone) in (8, 17)
  loop
    if r.local_hour = 17 then
      -- Thursday to Saturday (ISO 4–6), one workout short of the goal.
      if r.goal is not null and extract(isodow from r.local_ts) between 4 and 6 and (
           select count(distinct w.local_date) from public.workout_sessions w
           where w.user_id = r.user_id and w.local_date >= r.week_start and w.state in ('submitted', 'accepted', 'needs_review')
         ) = r.goal - 1 then
        if public.enqueue_notification(r.user_id, 'goal_progress', 'One more for your weekly goal',
             format('One more workout reaches your goal of %s this week.', r.goal), '/', 'goal:' || r.user_id || ':' || r.week_start) then
          n := n + 1;
        end if;
      end if;
      -- Opt-in reminder: nothing in the last 3 days.
      if not exists (select 1 from public.workout_sessions w where w.user_id = r.user_id and w.started_at > at - interval '3 days') then
        if public.enqueue_notification(r.user_id, 'reminders', 'Ready for your next workout?',
             'Your squad is counting on you this week. Even 20 minutes counts.', '/', 'reminder:' || r.user_id || ':' || r.local_ts::date) then
          n := n + 1;
        end if;
      end if;
    end if;

    -- Squad commitment reminders (only when the squad turned them on).
    c := null;
    select c2.* into c from public.squad_commitments c2
      join public.squad_members sm on sm.squad_id = c2.squad_id and sm.user_id = r.user_id and sm.left_at is null
      where c2.reminders;
    if c.squad_id is not null then
      select s.name into squad_name from public.squads s where s.id = c.squad_id;
      if r.local_hour = 8 and extract(isodow from r.local_ts)::smallint = any (c.group_days) then
        if public.enqueue_notification(r.user_id, 'commitments', squad_name, 'Group workout today. See you there.',
             '/squad', 'commit-group:' || r.user_id || ':' || r.local_ts::date) then
          n := n + 1;
        end if;
      elsif r.local_hour = 17 and extract(isodow from r.local_ts) = 4 and c.weekly_workouts is not null then
        select count(*)::int into so_far from public.workout_sessions w
        where w.user_id = r.user_id and w.local_date >= r.week_start and w.state in ('submitted', 'accepted', 'needs_review');
        if so_far < c.weekly_workouts and public.enqueue_notification(r.user_id, 'commitments', squad_name,
             format('Your squad aims for %s workouts a week. You have %s so far.', c.weekly_workouts, so_far),
             '/squad', 'commit-week:' || r.user_id || ':' || r.week_start) then
          n := n + 1;
        end if;
      end if;
    end if;
  end loop;
  return n;
end;
$$;

-- 6. Moderation: squad rules on the moderation page ---------------------------------------------------
drop function public.mod_overview();
create function public.mod_overview()
returns table (social int, chat int, dm int, profile_photos int, squad_photos int, squad_rules int, workouts int,
               suspended int, moderator_name text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_moderator();
  return query select
    (select count(distinct coalesce(r.post_id, r.comment_id))::int from public.social_reports r where r.reviewed_at is null),
    (select count(distinct r.message_id)::int from public.squad_message_reports r where r.resolved_at is null),
    (select count(distinct r.message_id)::int from public.dm_reports r where r.resolved_at is null),
    (select count(distinct r.photo_path)::int from public.profile_photo_reports r where r.resolved_at is null),
    (select count(distinct r.photo_path)::int from public.squad_photo_reports r where r.resolved_at is null),
    (select count(distinct r.rule_id)::int from public.squad_rule_reports r where r.resolved_at is null),
    (select count(*)::int from public.workout_scores ws where ws.status = 'needs_review'),
    (select count(*)::int from public.account_suspensions),
    (select p.display_name from public.profiles p where p.id = auth.uid());
end;
$$;
revoke all on function public.mod_overview() from public, anon;
grant execute on function public.mod_overview() to authenticated;

-- Every reported item still open, one row each, most reported first.
--   kind: social_post, social_comment, chat, dm, profile_photo, squad_photo, squad_rule
create or replace function public.mod_reports()
returns table (
  kind text, target_id uuid, author_id uuid, author_name text, content text, context text,
  media_bucket text, media_path text, report_count int, reasons text[], first_reported timestamptz,
  last_reported timestamptz, hidden boolean, removed boolean
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_moderator();
  return query
  select * from (
    select 'social_post'::text, p.id, p.author_id, a.display_name,
           coalesce(p.body, p.card ->> 'title', p.kind), 'Social post (' || p.visibility || ')',
           case when coalesce(p.poster_path, p.media_path) is null then null else 'social-media' end,
           coalesce(p.poster_path, p.media_path),
           count(*)::int, array_remove(array_agg(r.reason), null), min(r.created_at), max(r.created_at),
           p.hidden_at is not null, p.deleted_at is not null
      from public.social_reports r join public.social_posts p on p.id = r.post_id
      left join public.profiles a on a.id = p.author_id
      where r.reviewed_at is null group by p.id, a.display_name
    union all
    select 'social_comment', c.id, c.author_id, a.display_name, c.body,
           'Comment on: ' || left(coalesce(p.body, p.kind), 120), null, null,
           count(*)::int, array_remove(array_agg(r.reason), null), min(r.created_at), max(r.created_at),
           c.hidden_at is not null, c.deleted_at is not null
      from public.social_reports r join public.social_comments c on c.id = r.comment_id
      join public.social_posts p on p.id = c.post_id left join public.profiles a on a.id = c.author_id
      where r.reviewed_at is null group by c.id, p.body, p.kind, a.display_name
    union all
    select 'chat', m.id, m.user_id, a.display_name, coalesce(m.body, m.workout ->> 'title', '(shared workout)'),
           'Squad chat: ' || s.name, null, null,
           count(*)::int, array_remove(array_agg(r.reason), null), min(r.created_at), max(r.created_at),
           false, m.deleted_at is not null
      from public.squad_message_reports r join public.squad_messages m on m.id = r.message_id
      join public.squads s on s.id = m.squad_id left join public.profiles a on a.id = m.user_id
      where r.resolved_at is null group by m.id, s.name, a.display_name
    union all
    select 'dm', m.id, m.sender_id, a.display_name, coalesce(m.body, '(deleted)'), 'Direct message', null, null,
           count(*)::int, array_remove(array_agg(r.reason), null), min(r.created_at), max(r.created_at),
           false, m.deleted_at is not null
      from public.dm_reports r join public.dm_messages m on m.id = r.message_id
      left join public.profiles a on a.id = m.sender_id
      where r.resolved_at is null group by m.id, a.display_name
    union all
    select 'profile_photo', r.user_id, r.user_id, a.display_name, null::text,
           case when a.avatar_path = r.photo_path then 'Current profile picture' else 'Old profile picture (already changed)' end,
           'avatars', r.photo_path,
           count(*)::int, array_remove(array_agg(r.reason), null), min(r.created_at), max(r.created_at),
           false, a.avatar_path is distinct from r.photo_path
      from public.profile_photo_reports r left join public.profiles a on a.id = r.user_id
      where r.resolved_at is null group by r.user_id, r.photo_path, a.display_name, a.avatar_path
    union all
    select 'squad_photo', r.squad_id, s.created_by, s.name, null::text,
           case when s.photo_path = r.photo_path then 'Current squad picture' else 'Old squad picture (already changed)' end,
           'squad-avatars', r.photo_path,
           count(*)::int, array_remove(array_agg(r.reason), null), min(r.created_at), max(r.created_at),
           false, s.photo_path is distinct from r.photo_path
      from public.squad_photo_reports r join public.squads s on s.id = r.squad_id
      where r.resolved_at is null group by r.squad_id, r.photo_path, s.name, s.created_by, s.photo_path
    union all
    select 'squad_rule', sr.id, sr.created_by, a.display_name, sr.body,
           (case sr.kind when 'consequence' then 'Squad consequence: ' else 'Squad rule: ' end) || s.name, null, null,
           count(*)::int, array_remove(array_agg(r.reason), null), min(r.created_at), max(r.created_at),
           false, sr.removed_at is not null
      from public.squad_rule_reports r join public.squad_rules sr on sr.id = r.rule_id
      join public.squads s on s.id = sr.squad_id left join public.profiles a on a.id = sr.created_by
      where r.resolved_at is null group by sr.id, s.name, a.display_name
  ) x order by 9 desc, 12 desc;
end;
$$;

create or replace function public.mod_dismiss_reports(kind text, target uuid, note text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_moderator();
  case kind
    when 'social_post' then
      update public.social_posts set hidden_at = null where id = target;
      update public.social_reports set reviewed_at = now() where post_id = target and reviewed_at is null;
    when 'social_comment' then
      update public.social_comments set hidden_at = null where id = target;
      update public.social_reports set reviewed_at = now() where comment_id = target and reviewed_at is null;
    when 'chat' then
      update public.squad_message_reports set resolved_at = now() where message_id = target and resolved_at is null;
    when 'dm' then
      update public.dm_reports set resolved_at = now() where message_id = target and resolved_at is null;
    when 'profile_photo' then
      update public.profile_photo_reports set resolved_at = now() where user_id = target and resolved_at is null;
    when 'squad_photo' then
      update public.squad_photo_reports set resolved_at = now() where squad_id = target and resolved_at is null;
    when 'squad_rule' then
      update public.squad_rule_reports set resolved_at = now() where rule_id = target and resolved_at is null;
    else
      raise exception 'unknown_kind' using errcode = 'P0001';
  end case;
  perform public.mod_record('dismiss_reports', kind, target::text, note, null);
end;
$$;

-- mod_remove_content gains squad_rule: the rule is taken out of the squad's commitments for everyone (no
-- new agreement is asked for: removing a rule only ever asks less of members). Other kinds are unchanged.
create or replace function public.mod_remove_content(kind text, target uuid, note text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  p public.social_posts;
  c public.social_comments;
  m public.squad_messages;
  d public.dm_messages;
  sr public.squad_rules;
  old_path text;
  files jsonb := '[]'::jsonb;
begin
  perform public.require_moderator();
  case kind
    when 'social_post' then
      select * into p from public.social_posts where id = target;
      if p.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
      update public.social_posts
        set deleted_at = coalesce(deleted_at, now()), body = null, media_path = null, poster_path = null, card = null,
            workout_session_id = null, award_id = null
        where id = target;
      delete from public.social_likes where post_id = target;
      update public.social_reports set reviewed_at = now() where post_id = target and reviewed_at is null;
      select coalesce(jsonb_agg(jsonb_build_object('bucket', 'social-media', 'path', f)), '[]') into files
        from unnest(array_remove(array[p.media_path, p.poster_path], null)) f;
      perform public.mod_record('remove', kind, target::text, note,
        jsonb_build_object('author_id', p.author_id, 'kind', p.kind, 'body', p.body, 'media_path', p.media_path, 'card', p.card));
    when 'social_comment' then
      select * into c from public.social_comments where id = target;
      if c.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
      if c.deleted_at is null then
        update public.social_comments set deleted_at = now(), body = '[deleted]' where id = target;
        update public.social_posts set comment_count = greatest(comment_count - 1, 0) where id = c.post_id;
      end if;
      update public.social_reports set reviewed_at = now() where comment_id = target and reviewed_at is null;
      perform public.mod_record('remove', kind, target::text, note, jsonb_build_object('author_id', c.author_id, 'body', c.body));
    when 'chat' then
      select * into m from public.squad_messages where id = target;
      if m.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
      update public.squad_messages sm set body = null, workout = case when sm.kind = 'workout' then '{}'::jsonb end,
        workout_session_id = null, deleted_at = coalesce(sm.deleted_at, now()) where sm.id = target;
      update public.squad_message_reports set resolved_at = now() where message_id = target and resolved_at is null;
      perform public.mod_record('remove', kind, target::text, note, jsonb_build_object('author_id', m.user_id, 'body', m.body));
    when 'dm' then
      select * into d from public.dm_messages where id = target;
      if d.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
      update public.dm_messages set body = null, deleted_at = coalesce(deleted_at, now()) where id = target;
      update public.dm_reports set resolved_at = now() where message_id = target and resolved_at is null;
      perform public.mod_record('remove', kind, target::text, note, jsonb_build_object('author_id', d.sender_id, 'body', d.body));
    when 'profile_photo' then
      select avatar_path into old_path from public.profiles where id = target;
      update public.profiles set avatar_path = null where id = target;
      update public.profile_photo_reports set resolved_at = now() where user_id = target and resolved_at is null;
      select coalesce(jsonb_agg(distinct jsonb_build_object('bucket', 'avatars', 'path', f)), '[]') into files
        from (select r.photo_path f from public.profile_photo_reports r where r.user_id = target
              union select old_path where old_path is not null) x;
      perform public.mod_record('remove', kind, target::text, note, jsonb_build_object('avatar_path', old_path));
    when 'squad_photo' then
      select photo_path into old_path from public.squads where id = target;
      update public.squads set photo_path = null where id = target;
      update public.squad_photo_reports set resolved_at = now() where squad_id = target and resolved_at is null;
      select coalesce(jsonb_agg(distinct jsonb_build_object('bucket', 'squad-avatars', 'path', f)), '[]') into files
        from (select r.photo_path f from public.squad_photo_reports r where r.squad_id = target
              union select old_path where old_path is not null) x;
      perform public.mod_record('remove', kind, target::text, note, jsonb_build_object('photo_path', old_path));
    when 'squad_rule' then
      select * into sr from public.squad_rules where id = target;
      if sr.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
      update public.squad_rules set removed_at = coalesce(removed_at, now()), removed_by_moderator = true where id = target;
      update public.squad_rule_reports set resolved_at = now() where rule_id = target and resolved_at is null;
      perform public.mod_record('remove', kind, target::text, note,
        jsonb_build_object('author_id', sr.created_by, 'squad_id', sr.squad_id, 'kind', sr.kind, 'body', sr.body));
    else
      raise exception 'unknown_kind' using errcode = 'P0001';
  end case;
  return files;
end;
$$;
