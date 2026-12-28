# Production checks

Nine read-only queries that tell us what production holds. **Status: not run. Production scoring is unconfirmed**, so nobody
may assume it is empty.

**Who:** Caleb, or someone Caleb names, in the SQL editor of the production project. An AI assistant must not run them and must not
be given credentials. **How:** one at a time (the editor may show only the last result). Each is a single `SELECT`. They return
counts, dates, settings and version names: no names, ids or health data. Send back the output.

The queries were tried in read-only mode on a local Supabase database (schema up to `20261219120000`) on 2026-12-23. All nine run.

## Which ones block what

| Before | Must be done | Must be true |
|---|---|---|
| The migration in #221 (one history) reaches production | 1, 2, 3, **5** | Query 1 shows the production project. **Both numbers in 5 are 0.** If not, stop: the migration refuses to run by itself when entries are doubled, but a person must look first |
| The migration in #223 (switches) reaches production | 2, 3, 6, 7 | You accept which months and seasons stay ranked: every one that has started **and** holds points. Query 7 shows whether titles were already given |
| Points are switched on, or a new rule version starts | All nine | 5 is 0 and 0; 8 shows the hourly jobs active; 9 is understood (below) |
| Ranked play or titles are switched on | 6, 7, plus the approvals in the [checklist](checklist.md) | No period that should be closed is open |

These gates apply to the promotion **to production** (`staging → main`). Merging to `dev` doesn't need them.

## What the answers mean

| Result | Means | Then |
|---|---|---|
| 2: no `active_from` in the past, 3: no rows | Never on | v2 can be the first version |
| 2: no `active_from` in the past, 3: rows | Was on, then off. History exists | Keep every row. v2 starts at a season start |
| 2: `on_now` true | On now. History grows daily | Same, and decide about ranked play **before** #223 arrives |
| 7: more than 0 | Results were announced | Never touch them |
| 9: more than 0 | Finished workouts nobody judged | They must not be paid later by accident. Since #221 a workout from before any version was in force stays without points. Check again after switching on: old workouts must still be in this count |

## The queries

### Query 1. Which database is this, and which code does it have?

```sql
select (select name from public.deployment_environment) as environment,
       (select max(version) from supabase_migrations.schema_migrations) as last_migration,
       (select count(*) from supabase_migrations.schema_migrations) as migrations,
       now() as checked_at;
```

### Query 2. Is point calculation switched on?

```sql
select version, active_from, coalesce(active_from <= now(), false) as on_now, created_at
from public.scoring_rule_versions order by version;
```

### Query 3. Have points been stored?

```sql
select source_type, rule_version, kind, count(*) as entries, count(distinct user_id) as athletes, sum(points) as points,
       min(local_date) as first_day, max(local_date) as last_day, max(created_at) as last_written
from public.points_ledger group by 1, 2, 3 order by 1, 2, 3;
```

### Query 4. Have workouts been judged, and are any waiting for a person?

```sql
select status, rule_version, count(*) as workouts, min(scored_at) as first, max(scored_at) as last
from public.workout_scores group by 1, 2 order by 1, 2;
```

### Query 5. Has any workout been paid twice, or under two rule versions?

Both numbers must be 0.

```sql
select count(*) filter (where awards > 1) as sources_paid_twice, count(*) filter (where versions > 1) as sources_under_two_versions
from (select count(*) filter (where kind = 'award') as awards, count(distinct rule_version) as versions
      from public.points_ledger group by source_type, source_id) x;
```

### Query 6. Which months and seasons are closed, open or overdue?

```sql
select kind, count(*) filter (where finalized_at is not null) as closed,
       count(*) filter (where finalized_at is null and ends_on < current_date) as ended_not_closed,
       count(*) filter (where finalized_at is null and ends_on >= current_date) as running_or_future, max(finalized_at) as last_closed
from public.competition_periods group by kind order by kind;
```

### Query 7. Have official results or titles been given out?

```sql
select 'frozen season places' as what, count(*) as total, max(created_at) as last from public.season_standings
union all select 'athlete titles and monthly awards', count(*), max(a.created_at) from public.athlete_achievements a
  join public.achievement_definitions d on d.key = a.definition_key where d.kind in ('championship', 'monthly_award')
union all select 'squad titles and monthly awards', count(*), max(a.created_at) from public.squad_achievements a
  join public.achievement_definitions d on d.key = a.definition_key where d.kind in ('championship', 'monthly_award')
union all select 'challenge tiers reached', count(*), max(reached_at) from public.challenge_awards;
```

### Query 8. Which scheduled jobs exist, and are they switched on?

Expect `squadsix-competition-periods` and `squadsix-finalize-periods`, both active. A job that is switched on can still fail; query 6 shows whether periods really close.

```sql
select jobname, schedule, active from cron.job where jobname like 'squadsix%' order by jobname;
```

### Query 9. How many finished workouts have never been judged?

```sql
select count(*) as finished_never_judged, min(s.local_date) as first_day, max(s.local_date) as last_day
from public.workout_sessions s
where s.state in ('submitted', 'accepted', 'needs_review') and not exists (select 1 from public.workout_scores w where w.session_id = s.id);
```

## After #223 is deployed

One more look, also read-only:

```sql
select id, kind, ranked, titles, finalized_at is not null as closed
from public.competition_periods order by starts_on, kind;
```
