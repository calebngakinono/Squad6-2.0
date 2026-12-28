-- destructive-ok: the only DELETE is inside notify_on_join_request(): a question to the captain that hasn't been sent yet is taken
-- out of the queue once nobody needs to ask it (the request was decided or taken back, or the account is gone). No other row is touched.
-- Requests to join a squad: the captain hears that somebody has asked, and that person hears when they are in.
--
-- Until now nobody was told. A request waited until the captain happened to open the Squad tab, and whoever had
-- asked found out by looking.
--
-- - A kind of its own, which people can turn off (notification_preferences.join_requests). Sharing "squad_activity"
--   would have lost requests: that one stops at four a day, so a squad that trains a lot has none left.
-- - What somebody writes to the captain is not in it. That is a stranger's text, and a lock screen shows it to
--   anyone. It is on the Squad tab, next to the request.
-- - Someone the captain has blocked, or who has blocked the captain, doesn't ring.
-- - Nobody is told about a "no".
-- Who may ask, how often, and who decides is unchanged.

alter table public.notification_preferences add column join_requests boolean not null default true;
alter table public.notification_outbox drop constraint notification_outbox_kind_check;
alter table public.notification_outbox add constraint notification_outbox_kind_check
  check (kind in ('scoring', 'goal_progress', 'squad_activity', 'squad_messages', 'challenges', 'reminders',
                  'direct_messages', 'moderation', 'commitments', 'awards', 'join_requests'));

-- Same as before, with requests to join capped at 6 a day: an invite code can travel further than intended.
create or replace function public.enqueue_notification(target uuid, kind text, title text, body text, url text, dedupe_key text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  wants boolean;
  cap int := case kind when 'squad_activity' then 4 when 'squad_messages' then 12 when 'reminders' then 1
                       when 'goal_progress' then 1 when 'commitments' then 3 when 'join_requests' then 6 else 20 end;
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

create function public.notify_on_join_request() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r public.squad_join_requests := case when tg_op = 'DELETE' then old else new end;
  -- One person rings once a day for one squad, however often they ask and take it back.
  asked text := 'join:' || r.squad_id || ':' || r.user_id || ':' || (r.created_at at time zone 'UTC')::date;
  squad_name text;
  captain uuid;
  who text;
begin
  select s.name into squad_name from public.squads s where s.id = r.squad_id;

  if tg_op = 'INSERT' then
    select m.user_id into captain from public.squad_members m
      where m.squad_id = r.squad_id and m.role = 'captain' and m.left_at is null;
    if captain is null or public.social_blocked(captain, r.user_id) then
      return null;
    end if;
    select coalesce(nullif(btrim(p.display_name), ''), 'Someone') into who from public.profiles p where p.id = r.user_id;
    perform public.enqueue_notification(captain, 'join_requests', squad_name, who || ' would like to join your squad.', '/squad', asked);
    return null;
  end if;

  -- Decided, taken back, or their account is gone. If quiet hours still hold the question back, nobody needs to ask it.
  delete from public.notification_outbox o where o.dedupe_key = asked and o.sent_at is null;
  if tg_op = 'UPDATE' and r.status = 'approved' then
    perform public.enqueue_notification(r.user_id, 'join_requests', squad_name, 'You’re in. Say hello to your squad.', '/squad',
      'joined:' || r.id);
  end if;
  return null;
end;
$$;
revoke all on function public.notify_on_join_request() from public, anon, authenticated;

create trigger notify_on_join_request after insert on public.squad_join_requests
  for each row when (new.status = 'pending') execute function public.notify_on_join_request();
create trigger notify_on_join_request_end after update of status on public.squad_join_requests
  for each row when (old.status = 'pending' and new.status <> 'pending') execute function public.notify_on_join_request();
create trigger notify_on_join_request_gone after delete on public.squad_join_requests
  for each row when (old.status = 'pending') execute function public.notify_on_join_request();

comment on function public.notify_on_join_request() is
  'Tells a squad''s captain that somebody would like to join, and that person when they are in. Never what they wrote, never a no.';
