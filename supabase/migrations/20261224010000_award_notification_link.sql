-- "You reached Bronze!" opened /challenges, a tab that moved into Squad on 2026-12-08, so tapping it led to an
-- error page. It now opens the squad's challenges, on app versions already installed too: the address comes with
-- the notification. Notifications still waiting to be sent get the new address as well.
create or replace function public.notify_on_award()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  p record;
begin
  select cp.user_id, c.title into p from public.challenge_participants cp join public.challenges c on c.id = cp.challenge_id
    where cp.id = new.participant_id;
  if p.user_id is null then
    return null;
  end if;
  perform public.enqueue_notification(p.user_id, 'challenges',
    format('You reached %s!', initcap(new.tier)), format('%s: +%s points this week.', p.title, new.tier_points),
    '/squad?view=challenges', 'award:' || new.id);
  return null;
end;
$$;

update public.notification_outbox set url = '/squad?view=challenges' where url = '/challenges' and sent_at is null;
