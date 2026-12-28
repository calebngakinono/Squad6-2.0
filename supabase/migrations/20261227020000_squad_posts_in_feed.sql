-- My own squad's posts in my feed (2026-12-26).
--
-- "For you" begins with the people I follow and the members of squads I follow. My own squad wasn't among them, so a post for the
-- squad only didn't reach its feeds at all unless they happened to follow its author. Now the current members of my squad count
-- too, for as long as I am in it. Who may see a post doesn't change (social_can_see), and neither does whom I follow.
--
-- The function is the one from 20261201040000_social.sql with that one source more in `followed`.
create or replace function public.social_list(scope text, target uuid default null, before_at timestamptz default null,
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
      select m.user_id from public.squad_members me
        join public.squad_members m on m.squad_id = me.squad_id and m.left_at is null
        where me.user_id = uid and me.left_at is null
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
