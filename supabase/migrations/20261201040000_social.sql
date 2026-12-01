-- destructive-ok: the functions below delete only the caller's own likes, follows and blocks (unlike, unfollow,
-- unblock, blocking), and athlete_standings() is dropped and recreated to add user_id (a function, no data).
-- Social (2026-12-01): a community feed open to everyone signed in, with or without a squad. Separate from
-- squad chat (private to a squad): nothing here reads or exposes chat, and nothing is ever posted
-- automatically. A post is text, a photo, a short video, or a workout or achievement the athlete
-- chooses to share; for those two the server builds the card from the record (activity, minutes,
-- points; distance only if the athlete ticks it), never health data, routes or precise location.
--
-- Who sees a post: everyone signed in, or only my squad (the squad I'm in when I post). Blocking hides
-- people from each other in both directions. Three reports from different people hide a post or comment
-- until an operator reviews it. All reads and writes go through the functions below; clients read
-- tables only for their own rows.

-- 1. Tables -------------------------------------------------------------------------------------------

create table public.social_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('text', 'photo', 'video', 'workout', 'achievement')),
  body text check (char_length(body) between 1 and 2000),
  visibility text not null default 'everyone' check (visibility in ('everyone', 'squad')),
  squad_id uuid references public.squads (id) on delete cascade,
  -- The author's city when posting (the city at most; never anything more precise), for "Your city".
  city_id bigint references public.cities (id) on delete set null,
  -- Photo (jpeg) or video (mp4) in social-media/<author>/..., with its size; a video also has a poster.
  media_path text,
  media_width int check (media_width between 1 and 10000),
  media_height int check (media_height between 1 and 10000),
  media_seconds numeric(5, 1) check (media_seconds > 0 and media_seconds <= 60),
  poster_path text,
  -- Workout or achievement card, built by the server from the record.
  workout_session_id uuid references public.workout_sessions (id) on delete set null,
  award_id uuid references public.challenge_awards (id) on delete set null,
  card jsonb,
  like_count int not null default 0 check (like_count >= 0),
  comment_count int not null default 0 check (comment_count >= 0),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  hidden_at timestamptz,
  check ((visibility = 'squad') = (squad_id is not null)),
  check (deleted_at is not null or case kind
    when 'text' then body is not null
    when 'photo' then media_path is not null
    when 'video' then media_path is not null and poster_path is not null and media_seconds is not null
    else card is not null end)
);

comment on table public.social_posts is
  'Social feed posts. Written only by the social functions; read through social_feed / social_post.';

create index social_posts_feed on public.social_posts (created_at desc, id desc) where deleted_at is null;
create index social_posts_city on public.social_posts (city_id, created_at desc, id desc) where deleted_at is null;
create index social_posts_author on public.social_posts (author_id, created_at desc, id desc) where deleted_at is null;
-- A workout or an achievement is shared once (deleting the post frees it to be shared again).
create unique index social_posts_one_workout on public.social_posts (workout_session_id) where deleted_at is null;
create unique index social_posts_one_award on public.social_posts (award_id) where deleted_at is null;

create table public.social_likes (
  post_id uuid not null references public.social_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index social_likes_user on public.social_likes (user_id);

create table public.social_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.social_posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  hidden_at timestamptz
);
create index social_comments_post on public.social_comments (post_id, created_at);

create table public.social_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.social_posts (id) on delete cascade,
  comment_id uuid references public.social_comments (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  check ((post_id is null) <> (comment_id is null))
);
create unique index social_reports_post on public.social_reports (post_id, reporter_id) where post_id is not null;
create unique index social_reports_comment on public.social_reports (comment_id, reporter_id) where comment_id is not null;

create table public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index user_blocks_blocked on public.user_blocks (blocked_id);

create table public.user_follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followed_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  check (follower_id <> followed_id)
);
create index user_follows_followed on public.user_follows (followed_id);

create table public.squad_follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  squad_id uuid not null references public.squads (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, squad_id)
);
create index squad_follows_squad on public.squad_follows (squad_id);

-- 2. Access: own rows only; everything else through functions ----------------------------------------

alter table public.social_posts enable row level security;
alter table public.social_likes enable row level security;
alter table public.social_comments enable row level security;
alter table public.social_reports enable row level security;
alter table public.user_blocks enable row level security;
alter table public.user_follows enable row level security;
alter table public.squad_follows enable row level security;

create policy "social_posts: author reads own" on public.social_posts for select to authenticated
  using (author_id = (select auth.uid()));
create policy "social_likes: owner reads own" on public.social_likes for select to authenticated
  using (user_id = (select auth.uid()));
create policy "social_comments: author reads own" on public.social_comments for select to authenticated
  using (author_id = (select auth.uid()));
create policy "social_reports: reporter reads own" on public.social_reports for select to authenticated
  using (reporter_id = (select auth.uid()));
create policy "user_blocks: blocker reads own" on public.user_blocks for select to authenticated
  using (blocker_id = (select auth.uid()));
create policy "user_follows: follower reads own" on public.user_follows for select to authenticated
  using (follower_id = (select auth.uid()));
create policy "squad_follows: follower reads own" on public.squad_follows for select to authenticated
  using (follower_id = (select auth.uid()));

revoke all on public.social_posts, public.social_likes, public.social_comments, public.social_reports, public.user_blocks,
  public.user_follows, public.squad_follows from anon, authenticated;
grant select on public.social_posts, public.social_likes, public.social_comments, public.social_reports, public.user_blocks,
  public.user_follows, public.squad_follows to authenticated;

-- 3. Media --------------------------------------------------------------------------------------------
-- social-media/<my user id>/<random>.jpg|mp4. Private: a file is readable while a post I can see uses it.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('social-media', 'social-media', false, 31457280, array['image/jpeg', 'video/mp4'])
on conflict (id) do nothing;

-- Blocked in either direction.
create function public.social_blocked(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_blocks x
                 where (x.blocker_id = a and x.blocked_id = b) or (x.blocker_id = b and x.blocked_id = a));
$$;

-- Whether a viewer may see a post: not deleted; hidden only from others; not blocked; and either for
-- everyone, or for a squad the viewer is in now.
create function public.social_can_see(p public.social_posts, viewer uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p.deleted_at is null
     and (p.author_id = viewer or (
           p.hidden_at is null
           and not public.social_blocked(p.author_id, viewer)
           and (p.visibility = 'everyone' or public.is_current_member(p.squad_id, viewer))));
$$;

create function public.social_can_see_media(path text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.social_posts p
                 where (p.media_path = path or p.poster_path = path)
                   and public.social_can_see(p, (select auth.uid())));
$$;

create policy "social-media: owner uploads to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'social-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "social-media: owner deletes own files" on storage.objects for delete to authenticated
  using (bucket_id = 'social-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "social-media: viewers of the post read it" on storage.objects for select to authenticated
  using (bucket_id = 'social-media'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or public.social_can_see_media(name)));

-- 4. Reading ------------------------------------------------------------------------------------------

-- One row per post, as the app shows it.
--   following: posts by people I follow, by current members of squads I follow, and my own (newest first).
--   trending:  the last 7 days' posts for everyone, by likes and comments with newer posts ahead, without
--              the ones already in "following" (so For you can show following first, then trending).
--   everyone / city / author / squad / post: newest first, or one post.
-- Newest-first pages continue from the last row's created_at and id; trending pages use page_offset.
create function public.social_list(scope text, target uuid default null, before_at timestamptz default null,
                                   before_id uuid default null, max_rows int default 20, page_offset int default 0)
returns table (
  id uuid, author_id uuid, author_name text, author_avatar text, author_city text, kind text, body text,
  visibility text, media_path text, media_width int, media_height int, media_seconds numeric, poster_path text,
  card jsonb, like_count int, comment_count int, liked_by_me boolean, mine boolean, hidden boolean,
  following_author boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := public.require_user_uid();
  my_city bigint := (select pr.city_id from public.profiles pr where pr.id = uid);
  lim int := least(greatest(coalesce(max_rows, 20), 1), 50);
begin
  if scope not in ('following', 'trending', 'everyone', 'city', 'author', 'squad', 'post') then
    raise exception 'invalid_scope' using errcode = 'P0001';
  end if;
  return query
    with followed as (
      select f.followed_id as person from public.user_follows f where f.follower_id = uid
      union
      select m.user_id from public.squad_follows sf
        join public.squad_members m on m.squad_id = sf.squad_id and m.left_at is null
        where sf.follower_id = uid
      union
      select uid
    ),
    visible as (
      select p.*, (p.author_id in (select person from followed)) as followed_author
      from public.social_posts p
      where public.social_can_see(p, uid)
        and case scope
              when 'following' then p.author_id in (select person from followed)
              when 'trending' then p.visibility = 'everyone' and p.created_at > now() - interval '7 days'
                                   and p.author_id not in (select person from followed)
              when 'everyone' then true
              when 'city' then my_city is not null and p.city_id = my_city
              when 'author' then p.author_id = target
              when 'squad' then p.author_id in (select m.user_id from public.squad_members m
                                                where m.squad_id = target and m.left_at is null)
              else p.id = target end
        and (scope = 'trending' or before_at is null
             or (p.created_at, p.id) < (before_at, coalesce(before_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid)))
    ),
    ranked as (
      select v.*,
             case when scope = 'trending'
               then (v.like_count + 2 * v.comment_count + 1)
                    / power(extract(epoch from (now() - v.created_at)) / 3600 + 2, 1.5)
               else 0 end as score
      from visible v
      order by score desc, v.created_at desc, v.id desc
      offset case when scope = 'trending' then greatest(coalesce(page_offset, 0), 0) else 0 end
      limit lim
    )
    select r.id, r.author_id, pr.display_name, pr.avatar_path, c.name, r.kind, r.body,
           r.visibility, r.media_path, r.media_width, r.media_height, r.media_seconds, r.poster_path,
           r.card, r.like_count, r.comment_count,
           exists (select 1 from public.social_likes l where l.post_id = r.id and l.user_id = uid),
           r.author_id = uid, r.hidden_at is not null,
           r.author_id <> uid and exists (select 1 from public.user_follows f where f.follower_id = uid and f.followed_id = r.author_id),
           r.created_at
    from ranked r
    join public.profiles pr on pr.id = r.author_id
    left join public.cities c on c.id = pr.city_id
    order by r.score desc, r.created_at desc, r.id desc;
end;
$$;

-- Someone's public profile: name, picture, city, when they joined, how many posts I can see, followers
-- and following, whether I follow them, and (only if they appear in the rankings) their squad and season
-- points. Errors (P0001): profile_not_found (also when they blocked me).
create function public.social_profile(target uuid)
returns table (id uuid, display_name text, avatar_path text, city text, joined_at timestamptz, posts int,
               followers int, following int, i_follow boolean, season_points bigint, squad_id uuid, squad_name text,
               i_blocked boolean, is_me boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := public.require_user_uid();
begin
  if not exists (select 1 from public.profiles pr where pr.id = target)
     or exists (select 1 from public.user_blocks b where b.blocker_id = target and b.blocked_id = uid) then
    raise exception 'profile_not_found' using errcode = 'P0001';
  end if;
  return query
    select pr.id, pr.display_name, pr.avatar_path, c.name, pr.created_at,
           (select count(*)::int from public.social_posts p where p.author_id = target and public.social_can_see(p, uid)),
           (select count(*)::int from public.user_follows f where f.followed_id = target),
           (select count(*)::int from public.user_follows f where f.follower_id = target)
             + (select count(*)::int from public.squad_follows f where f.follower_id = target),
           exists (select 1 from public.user_follows f where f.follower_id = uid and f.followed_id = target),
           case when shown then (select coalesce(sum(l.points), 0)::bigint from public.points_ledger l
                                 where l.user_id = target and l.season = extract(year from now())::int) end,
           case when shown then sq.id end,
           case when shown then sq.name end,
           exists (select 1 from public.user_blocks b where b.blocker_id = uid and b.blocked_id = target),
           target = uid
    from public.profiles pr
    left join public.cities c on c.id = pr.city_id
    cross join lateral (select target = uid or not coalesce(
      (select pp.hide_from_rankings from public.profile_private pp where pp.user_id = target), false) as shown) v
    left join lateral (select s.id, s.name from public.squad_members m join public.squads s on s.id = m.squad_id
                       where m.user_id = target and m.left_at is null and s.archived_at is null limit 1) sq on true
    where pr.id = target;
end;
$$;

-- A squad's public page: name, city, description, members, season points, followers, whether I follow it.
-- Errors (P0001): squad_not_found.
create function public.social_squad(target uuid)
returns table (id uuid, name text, city text, description text, members int, season_points bigint,
               followers int, i_follow boolean, is_mine boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := public.require_user_uid();
begin
  if not exists (select 1 from public.squads s where s.id = target and s.archived_at is null) then
    raise exception 'squad_not_found' using errcode = 'P0001';
  end if;
  return query
    select s.id, s.name, s.city, s.description,
           (select count(*)::int from public.squad_members m where m.squad_id = target and m.left_at is null),
           (select coalesce(sum(l.points), 0)::bigint from public.points_ledger l
             where l.squad_id = target and l.season = extract(year from now())::int),
           (select count(*)::int from public.squad_follows f where f.squad_id = target),
           exists (select 1 from public.squad_follows f where f.follower_id = uid and f.squad_id = target),
           public.is_current_member(target, uid)
    from public.squads s where s.id = target;
end;
$$;

-- Comments on a post I can see, oldest first (up to 200), without people blocked either way.
create function public.social_comments_for(target uuid)
returns table (id uuid, author_id uuid, author_name text, author_avatar text, body text, created_at timestamptz,
               mine boolean, can_delete boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := public.require_user_uid();
  p public.social_posts;
begin
  select * into p from public.social_posts where social_posts.id = target;
  if p.id is null or not public.social_can_see(p, uid) then
    raise exception 'post_not_found' using errcode = 'P0001';
  end if;
  return query
    select x.id, x.author_id, pr.display_name, pr.avatar_path, x.body, x.created_at, x.author_id = uid,
           x.author_id = uid or p.author_id = uid
    from (select * from public.social_comments sc
          where sc.post_id = target and sc.deleted_at is null
            and (sc.hidden_at is null or sc.author_id = uid)
            and not public.social_blocked(sc.author_id, uid)
          order by sc.created_at desc limit 200) x
    join public.profiles pr on pr.id = x.author_id
    order by x.created_at, x.id;
end;
$$;

-- 5. Writing ------------------------------------------------------------------------------------------

-- At most 10 posts an hour and 30 comments in 10 minutes per person. Error (P0001): slow_down.
create function public.social_rate_limit(uid uuid, what text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if what = 'post' and (select count(*) from public.social_posts where author_id = uid and created_at > now() - interval '1 hour') >= 10
     or what = 'comment' and (select count(*) from public.social_comments where author_id = uid and created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'slow_down' using errcode = 'P0001';
  end if;
end;
$$;

-- Common checks for a new post; returns the squad (visibility 'squad') or null. Errors (P0001):
-- invalid_visibility, no_squad, post_too_long.
create function public.social_post_checks(uid uuid, visibility text, body text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  squad uuid;
begin
  if visibility not in ('everyone', 'squad') then
    raise exception 'invalid_visibility' using errcode = 'P0001';
  end if;
  if char_length(body) > 2000 then
    raise exception 'post_too_long' using errcode = 'P0001';
  end if;
  if visibility = 'squad' then
    squad := public.my_current_squad();
    if squad is null then
      raise exception 'no_squad' using errcode = 'P0001';
    end if;
  end if;
  perform public.social_rate_limit(uid, 'post');
  return squad;
end;
$$;

-- Media I uploaded to my own folder and haven't used in another post.
create function public.social_media_ok(uid uuid, path text, expected_ext text)
returns boolean language sql stable security definer set search_path = '' as $$
  select path is not null and path ~ ('\.' || expected_ext || '$')
     and exists (select 1 from storage.objects o where o.bucket_id = 'social-media' and o.name = path
                 and (storage.foldername(o.name))[1] = uid::text)
     and not exists (select 1 from public.social_posts p where p.media_path = path or p.poster_path = path);
$$;

-- A text, photo or video post. Errors (P0001): invalid_kind, empty_post, invalid_media, and the checks above.
create function public.create_social_post(kind text, body text default null, visibility text default 'everyone',
                                          media_path text default null, media_width int default null,
                                          media_height int default null, media_seconds numeric default null,
                                          poster_path text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
  clean text := nullif(btrim(coalesce(create_social_post.body, '')), '');
  squad uuid;
  new_id uuid;
begin
  if kind not in ('text', 'photo', 'video') then
    raise exception 'invalid_kind' using errcode = 'P0001';
  end if;
  squad := public.social_post_checks(uid, visibility, clean);
  if kind = 'text' and clean is null then
    raise exception 'empty_post' using errcode = 'P0001';
  end if;
  if kind = 'photo' and not public.social_media_ok(uid, media_path, 'jpg')
     or kind = 'video' and not (public.social_media_ok(uid, media_path, 'mp4') and public.social_media_ok(uid, poster_path, 'jpg')
                                and media_seconds is not null)
     or kind = 'text' and (media_path is not null or poster_path is not null) then
    raise exception 'invalid_media' using errcode = 'P0001';
  end if;
  insert into public.social_posts (author_id, kind, body, visibility, squad_id, city_id, media_path, media_width,
                                   media_height, media_seconds, poster_path)
  values (uid, kind, clean, visibility, squad, (select pr.city_id from public.profiles pr where pr.id = uid),
          case when kind = 'text' then null else media_path end, media_width, media_height,
          case when kind = 'video' then media_seconds end, case when kind = 'video' then poster_path end)
  returning id into new_id;
  return new_id;
end;
$$;

-- Shares one of my finished workouts. The card is built here from the record: activity, minutes, the
-- date, the outcome and points, and the GPS-validated distance only when include_distance is true.
-- Errors (P0001): workout_not_found, workout_not_finished, already_shared, and the checks above.
create function public.share_workout_to_social(target uuid, body text default null, visibility text default 'everyone',
                                               include_distance boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
  clean text := nullif(btrim(coalesce(share_workout_to_social.body, '')), '');
  s public.workout_sessions;
  sc public.workout_scores;
  dist numeric;
  squad uuid;
  new_id uuid;
begin
  select * into s from public.workout_sessions where id = target and user_id = uid;
  if s.id is null then
    raise exception 'workout_not_found' using errcode = 'P0001';
  end if;
  if s.state not in ('submitted', 'accepted', 'needs_review') then
    raise exception 'workout_not_finished' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.social_posts p where p.workout_session_id = s.id and p.deleted_at is null) then
    raise exception 'already_shared' using errcode = 'P0001';
  end if;
  squad := public.social_post_checks(uid, visibility, clean);
  select * into sc from public.workout_scores where session_id = s.id;
  if include_distance then
    select m.value into dist from public.workout_metrics m
      where m.session_id = s.id and m.metric = 'distance_m' and m.source in ('gps', 'healthkit', 'health_connect')
      order by (m.source = 'gps') desc limit 1;
  end if;
  insert into public.social_posts (author_id, kind, body, visibility, squad_id, city_id, workout_session_id, card)
  values (uid, 'workout', clean, visibility, squad, (select pr.city_id from public.profiles pr where pr.id = uid), s.id,
          jsonb_strip_nulls(jsonb_build_object(
            'activity', s.activity,
            'active_minutes', round(coalesce(s.active_seconds, 0) / 60.0),
            'local_date', s.local_date,
            'outcome', case when sc.status = 'accepted' then 'counted'
                            when sc.status = 'recorded' and cardinality(sc.categories) = 0 then 'unverified'
                            else 'other' end,
            'points', case when sc.status = 'accepted' then sc.total else 0 end,
            'distance_m', case when dist > 0 then round(dist) end)))
  returning id into new_id;
  return new_id;
end;
$$;

-- Shares a challenge tier I reached. Errors (P0001): award_not_found, already_shared, and the checks above.
create function public.share_award_to_social(target uuid, body text default null, visibility text default 'everyone')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
  clean text := nullif(btrim(coalesce(share_award_to_social.body, '')), '');
  a record;
  squad uuid;
  new_id uuid;
begin
  select aw.id, aw.tier, aw.tier_points, aw.reached_at, ch.title, cp.week_start into a
    from public.challenge_awards aw
    join public.challenge_participants cp on cp.id = aw.participant_id
    join public.challenges ch on ch.id = cp.challenge_id
    where aw.id = target and cp.user_id = uid;
  if a.id is null then
    raise exception 'award_not_found' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.social_posts p where p.award_id = a.id and p.deleted_at is null) then
    raise exception 'already_shared' using errcode = 'P0001';
  end if;
  squad := public.social_post_checks(uid, visibility, clean);
  insert into public.social_posts (author_id, kind, body, visibility, squad_id, city_id, award_id, card)
  values (uid, 'achievement', clean, visibility, squad, (select pr.city_id from public.profiles pr where pr.id = uid), a.id,
          jsonb_build_object('challenge', a.title, 'tier', a.tier, 'points', a.tier_points, 'week_start', a.week_start))
  returning id into new_id;
  return new_id;
end;
$$;

-- Deletes my post. Its words, media and card are cleared at once (files stop being readable); returns
-- the media paths so the phone can delete the files. Errors (P0001): post_not_found.
create function public.delete_social_post(target uuid)
returns text[] language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
  p public.social_posts;
begin
  select * into p from public.social_posts where id = target and author_id = uid and deleted_at is null;
  if p.id is null then
    raise exception 'post_not_found' using errcode = 'P0001';
  end if;
  update public.social_posts
    set deleted_at = now(), body = null, media_path = null, poster_path = null, card = null,
        workout_session_id = null, award_id = null
    where id = target;
  delete from public.social_likes where post_id = target;
  return array_remove(array[p.media_path, p.poster_path], null);
end;
$$;

-- Likes a post I can see, or takes the like back. Returns whether it is liked now. Errors: post_not_found.
create function public.toggle_social_like(target uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
  p public.social_posts;
begin
  select * into p from public.social_posts where id = target for update;
  if p.id is null or not public.social_can_see(p, uid) then
    raise exception 'post_not_found' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.social_likes where post_id = target and user_id = uid) then
    delete from public.social_likes where post_id = target and user_id = uid;
    update public.social_posts set like_count = greatest(like_count - 1, 0) where id = target;
    return false;
  end if;
  insert into public.social_likes (post_id, user_id) values (target, uid);
  update public.social_posts set like_count = like_count + 1 where id = target;
  return true;
end;
$$;

-- Comments on a post I can see. Errors (P0001): post_not_found, empty_comment, comment_too_long, slow_down.
create function public.add_social_comment(target uuid, body text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
  clean text := nullif(btrim(coalesce(add_social_comment.body, '')), '');
  p public.social_posts;
  new_id uuid;
begin
  select * into p from public.social_posts where id = target for update;
  if p.id is null or not public.social_can_see(p, uid) then
    raise exception 'post_not_found' using errcode = 'P0001';
  end if;
  if clean is null then
    raise exception 'empty_comment' using errcode = 'P0001';
  end if;
  if char_length(clean) > 500 then
    raise exception 'comment_too_long' using errcode = 'P0001';
  end if;
  perform public.social_rate_limit(uid, 'comment');
  insert into public.social_comments (post_id, author_id, body) values (target, uid, clean) returning id into new_id;
  update public.social_posts set comment_count = comment_count + 1 where id = target;
  return new_id;
end;
$$;

-- The comment's author or the post's author can delete it. Errors (P0001): comment_not_found.
create function public.delete_social_comment(target uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
  c public.social_comments;
begin
  select sc.* into c from public.social_comments sc join public.social_posts p on p.id = sc.post_id
    where sc.id = target and sc.deleted_at is null and (sc.author_id = uid or p.author_id = uid);
  if c.id is null then
    raise exception 'comment_not_found' using errcode = 'P0001';
  end if;
  update public.social_comments set deleted_at = now(), body = '[deleted]' where id = target;
  update public.social_posts set comment_count = greatest(comment_count - 1, 0) where id = c.post_id;
end;
$$;

-- Reports a post or comment I can see (once each). The third report from different people hides it from
-- everyone but its author until an operator reviews it. Errors (P0001): not_found, cannot_report_own.
create function public.report_social(post uuid default null, comment uuid default null, reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
  p public.social_posts;
  c public.social_comments;
  why text := left(nullif(btrim(coalesce(report_social.reason, '')), ''), 500);
begin
  if (post is null) = (comment is null) then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if comment is not null then
    select * into c from public.social_comments where id = comment and deleted_at is null;
    if c.id is null then
      raise exception 'not_found' using errcode = 'P0001';
    end if;
    select * into p from public.social_posts where id = c.post_id;
    if c.author_id = uid then
      raise exception 'cannot_report_own' using errcode = 'P0001';
    end if;
  else
    select * into p from public.social_posts where id = post;
  end if;
  if p.id is null or not public.social_can_see(p, uid) then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if comment is null and p.author_id = uid then
    raise exception 'cannot_report_own' using errcode = 'P0001';
  end if;
  if comment is null then
    insert into public.social_reports (post_id, reporter_id, reason) values (p.id, uid, why) on conflict do nothing;
    if (select count(*) from public.social_reports r where r.post_id = p.id and r.reviewed_at is null) >= 3 then
      update public.social_posts set hidden_at = coalesce(hidden_at, now()) where id = p.id;
    end if;
  else
    insert into public.social_reports (comment_id, reporter_id, reason) values (c.id, uid, why) on conflict do nothing;
    if (select count(*) from public.social_reports r where r.comment_id = c.id and r.reviewed_at is null) >= 3 then
      update public.social_comments set hidden_at = coalesce(hidden_at, now()) where id = c.id;
    end if;
  end if;
end;
$$;

-- Blocking: neither person sees the other's posts, comments or profile, and neither can like or comment
-- on the other's posts. Errors (P0001): profile_not_found, cannot_block_self.
create function public.block_user(target uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
begin
  if target = uid then
    raise exception 'cannot_block_self' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = target) then
    raise exception 'profile_not_found' using errcode = 'P0001';
  end if;
  insert into public.user_blocks (blocker_id, blocked_id) values (uid, target) on conflict do nothing;
  delete from public.user_follows where (follower_id = uid and followed_id = target) or (follower_id = target and followed_id = uid);
end;
$$;

create function public.unblock_user(target uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.user_blocks where blocker_id = (select auth.uid()) and blocked_id = target;
$$;

-- People I blocked, for Settings.
create function public.my_blocked_users()
returns table (id uuid, display_name text, avatar_path text, blocked_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select pr.id, pr.display_name, pr.avatar_path, b.created_at
  from public.user_blocks b join public.profiles pr on pr.id = b.blocked_id
  where b.blocker_id = (select auth.uid())
  order by b.created_at desc;
$$;

-- Following people and squads ---------------------------------------------------------------------------
-- Following is public in counts only (lists show people who haven't blocked me). Following a squad
-- means seeing posts its current members share with everyone; it never gives access to squad chat or
-- squad-only posts. Errors (P0001): profile_not_found, squad_not_found, cannot_follow_self.

create function public.follow_user(target uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
begin
  if target = uid then
    raise exception 'cannot_follow_self' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = target) or public.social_blocked(uid, target) then
    raise exception 'profile_not_found' using errcode = 'P0001';
  end if;
  insert into public.user_follows (follower_id, followed_id) values (uid, target) on conflict do nothing;
end;
$$;

create function public.unfollow_user(target uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.user_follows where follower_id = (select auth.uid()) and followed_id = target;
$$;

create function public.follow_squad(target uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
begin
  if not exists (select 1 from public.squads where id = target and archived_at is null) then
    raise exception 'squad_not_found' using errcode = 'P0001';
  end if;
  insert into public.squad_follows (follower_id, squad_id) values (uid, target) on conflict do nothing;
end;
$$;

create function public.unfollow_squad(target uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.squad_follows where follower_id = (select auth.uid()) and squad_id = target;
$$;

-- Followers of a person, or who a person follows (people and squads), newest first, up to 200.
create function public.social_follow_list(target uuid, which text)
returns table (kind text, id uuid, name text, avatar_path text, city text, i_follow boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := public.require_user_uid();
begin
  if which not in ('followers', 'following') then
    raise exception 'invalid_scope' using errcode = 'P0001';
  end if;
  if public.social_blocked(uid, target) and target <> uid then
    raise exception 'profile_not_found' using errcode = 'P0001';
  end if;
  return query
    select x.kind, x.id, x.name, x.avatar_path, x.city, x.i_follow from (
      select 'person'::text as kind, pr.id, pr.display_name as name, pr.avatar_path, c.name as city,
             exists (select 1 from public.user_follows m where m.follower_id = uid and m.followed_id = pr.id) as i_follow,
             f.created_at
      from public.user_follows f
      join public.profiles pr on pr.id = case when which = 'followers' then f.follower_id else f.followed_id end
      left join public.cities c on c.id = pr.city_id
      where (case when which = 'followers' then f.followed_id else f.follower_id end) = target
        and not public.social_blocked(uid, pr.id)
      union all
      select 'squad', s.id, s.name, null, s.city,
             exists (select 1 from public.squad_follows m where m.follower_id = uid and m.squad_id = s.id), f.created_at
      from public.squad_follows f join public.squads s on s.id = f.squad_id
      where which = 'following' and f.follower_id = target and s.archived_at is null
    ) x
    order by x.created_at desc
    limit 200;
end;
$$;

-- 6. Review (operators, in the SQL editor; see docs/deployment.md) -------------------------------------

create view public.social_reports_awaiting_review with (security_invoker = true) as
  select r.id as report_id, r.created_at as reported_at, r.reason,
         coalesce(r.post_id, c.post_id) as post_id, r.comment_id,
         coalesce(c.author_id, p.author_id) as author_id,
         coalesce(c.body, p.body) as text, p.kind, p.media_path,
         coalesce(c.hidden_at, p.hidden_at) is not null as hidden,
         (select count(*) from public.social_reports r2
           where r2.reviewed_at is null and (r2.post_id = r.post_id or r2.comment_id = r.comment_id)) as reports
  from public.social_reports r
  left join public.social_comments c on c.id = r.comment_id
  join public.social_posts p on p.id = coalesce(r.post_id, c.post_id)
  where r.reviewed_at is null;
revoke all on public.social_reports_awaiting_review from anon, authenticated;

-- 7. Who may call what ---------------------------------------------------------------------------------

revoke all on function
  public.social_blocked(uuid, uuid), public.social_can_see(public.social_posts, uuid), public.social_can_see_media(text),
  public.social_list(text, uuid, timestamptz, uuid, int, int), public.social_profile(uuid), public.social_squad(uuid),
  public.social_comments_for(uuid), public.follow_user(uuid), public.unfollow_user(uuid), public.follow_squad(uuid),
  public.unfollow_squad(uuid), public.social_follow_list(uuid, text),
  public.social_rate_limit(uuid, text), public.social_post_checks(uuid, text, text), public.social_media_ok(uuid, text, text),
  public.create_social_post(text, text, text, text, int, int, numeric, text),
  public.share_workout_to_social(uuid, text, text, boolean), public.share_award_to_social(uuid, text, text),
  public.delete_social_post(uuid), public.toggle_social_like(uuid), public.add_social_comment(uuid, text),
  public.delete_social_comment(uuid), public.report_social(uuid, uuid, text),
  public.block_user(uuid), public.unblock_user(uuid), public.my_blocked_users()
from public, anon, authenticated;

-- Helpers used inside storage policies must be callable by signed-in users; the rest are internal.
grant execute on function
  public.social_can_see_media(text),
  public.social_list(text, uuid, timestamptz, uuid, int, int), public.social_profile(uuid), public.social_squad(uuid),
  public.social_comments_for(uuid), public.follow_user(uuid), public.unfollow_user(uuid), public.follow_squad(uuid),
  public.unfollow_squad(uuid), public.social_follow_list(uuid, text),
  public.create_social_post(text, text, text, text, int, int, numeric, text),
  public.share_workout_to_social(uuid, text, text, boolean), public.share_award_to_social(uuid, text, text),
  public.delete_social_post(uuid), public.toggle_social_like(uuid), public.add_social_comment(uuid, text),
  public.delete_social_comment(uuid), public.report_social(uuid, uuid, text),
  public.block_user(uuid), public.unblock_user(uuid), public.my_blocked_users()
to authenticated;

-- 8. Profiles from the People board --------------------------------------------------------------------
-- Same rows and ranks as before, plus each person's id, so a row opens their Social profile. The return
-- type changes, so the function is recreated (it holds no data).

drop function public.athlete_standings(int, text, int);
create function public.athlete_standings(season int, scope text default 'world', max_rows int default 50)
returns table (rank bigint, display_name text, city text, points bigint, is_me boolean, avatar_path text, user_id uuid)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  place record;
  top int := least(greatest(coalesce(max_rows, 50), 1), 100);
begin
  if scope is null or scope not in ('city', 'country', 'world') then
    raise exception 'invalid_scope' using errcode = 'P0001';
  end if;
  select c.id as city_id, c.country_code into place from public.cities c
    where c.id = public.athlete_city_for(uid, athlete_standings.season);
  if scope <> 'world' and place.city_id is null then
    return;
  end if;

  return query
  with totals as (
    select l.user_id, sum(l.points)::bigint as points
    from public.points_ledger l
    where l.season = athlete_standings.season
    group by l.user_id
  ),
  people as (
    -- Hidden people are left out for everyone else; I always see my own row.
    select p.id, p.display_name, p.avatar_path, public.athlete_city_for(p.id, athlete_standings.season) as city_id,
           coalesce(t.points, 0) as points, coalesce(pp.hide_from_rankings, false) as hidden
    from public.profiles p
    left join public.profile_private pp on pp.user_id = p.id
    left join totals t on t.user_id = p.id
    where (coalesce(t.points, 0) > 0 and not coalesce(pp.hide_from_rankings, false)) or p.id = uid
  ),
  in_area as (
    select a.id, a.display_name, a.avatar_path, public.city_label(a.city_id) as city, a.points, a.hidden
    from people a
    left join public.cities c on c.id = a.city_id
    where scope = 'world'
       or (scope = 'city' and a.city_id = place.city_id)
       or (scope = 'country' and c.country_code = place.country_code)
  ),
  ranked as (
    -- Only visible athletes with points hold a rank, so a hidden person never shifts anyone's place.
    select case when a.points > 0 and not a.hidden then rank() over (partition by a.points > 0 and not a.hidden order by a.points desc) end as r, a.*
    from in_area a
  )
  select r.r, r.display_name, r.city, r.points, r.id = uid, r.avatar_path, r.id
  from ranked r
  where r.r <= top or r.id = uid
  order by r.r nulls last, r.display_name
  limit top + 1;
end;
$$;
revoke all on function public.athlete_standings(int, text, int) from public, anon;
grant execute on function public.athlete_standings(int, text, int) to authenticated;
