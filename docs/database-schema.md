# Database schema

Revised 2026-11-10 for Squad Six. ✅ migrated · 🔁 migrated, to be reshaped · 📝 planned (added in the
migration for the feature that needs it). The migration is the source of truth; columns here are indicative.

| Table | Status | Purpose | Access |
|---|---|---|---|
| `profiles` | ✅ | **Public** profile, 1:1 with `auth.users`, created by the signup trigger: display name, `city_id` (a city from `cities`) and `city`, its label such as "Denver, Colorado", written by the database (avatar later). Wrench `experience_level` removed 2026-11-11 (approved). | Signed-in users read; owner updates `display_name`, `city_id` only (column grants); a city can no longer be typed |
| `cities` | ✅ | Fixed list of 34,215 cities: every city over 15,000 people plus smaller capitals (GeoNames `cities15000`, CC BY 4.0, built by `scripts/build-cities-seed.py`). Name, accent-free search name, region, country code and name, population. `search_cities(query, max_rows)` finds cities by the start of the name, biggest first (ignores case, accents and dots; "St" finds "Saint") | Read and search: signed in and visitors (`anon`, public GeoNames data, needed by onboarding before sign-up). Changed by migrations only |
| `profile_private` | ✅ | Home timezone (set only via `set_home_timezone()`: valid IANA name, at most one change per 7 days), weekly goal `weekly_commitment` (not scored; shared with the squad only through `squad_week_goals()`), onboarding answers (`onboarding_flow_version`, `onboarding_answers` ≤ 16 KB; `onboarding_step` unused since v3, which keeps progress on the phone) and completion | Owner only; owner updates `weekly_commitment`; progress via `save_onboarding_progress()`, completion via `complete_onboarding()` Also `hide_from_rankings` (owner-editable): off the People board for others. |
| `squads` | ✅ | Name, `city_id` (from `cities`, required when created) and its label `city`, description, created_by, archived_at (set when the last member leaves). **Names are unique** among active squads, ignoring capitals and extra spaces (Caleb, 2026-12-14): `create_squad()` raises `squad_name_taken`, and `squad_name_available(name)` lets the app check while typing. Enforced in the function, not a unique index, because staging already had duplicate names and no squad is renamed; an archived squad frees its name | Signed-in read; writes via functions only |
| `squad_home_cities` | ✅ | A squad's home city from a season on (Caleb, 2026-11-22). Before any row, the founding city (`squads.city_id`) applies; `squad_city_for(squad, season)` picks the latest row at or before the season. The captain schedules next season's city with `set_squad_home_city()` (one city per season; choosing the current one cancels the plan); `my_squad_home_city()` returns this season's city and the plan. Since 2026-12-17 keyed by `from_date` (first day of a competition season); `from_season` = that season's year (legacy) | Members read; writes via the function only |
| `athlete_home_cities` | ✅ | The city a person competes in on the People board, per season. Written by a trigger on `profiles.city_id`: a new city counts this season until the person has points this season, then from next season (no mid-season move to a weaker city). `athlete_city_for(user, season)` reads it. Since 2026-12-17 keyed by `from_date` (first day of a competition season); `from_season` = that season's year (legacy) | Owner reads; trigger writes only |
| `squad_messages` | ✅ | Squad chat (Caleb, 2026-11-22): text (≤ 2,000 characters) or a shared workout whose `workout` snapshot the server builds from the score (activity, minutes, counted points or unverified, and since 2026-12-27 how many sets each exercise had, from the internal `shared_sets`). Soft delete keeps a placeholder. Realtime-published. Photos (2026-12-01): `kind = 'photo'` with `photo_path` (squad-photos bucket), `photo_width`/`photo_height` and an optional caption in `body`, sent with `send_squad_photo` (the file must be in my own folder for my current squad and not used before). Deleting a message clears its photo. Writes only through `send_squad_message`, `share_workout_to_squad`, `send_squad_photo`, `delete_squad_message` (sender or captain); 20 messages a minute per person | Current members read (`is_current_member`); leaving ends access |
| `profile_photo_reports` | ✅ | Reported profile pictures (`report_profile_photo`, once per person per picture, never your own); operators review `photo_reports_awaiting_review` and remove a picture with `update profiles set avatar_path = null` | Reporter reads own |
| `squad_message_reactions` | ✅ | Like / strong / fire / clap per person per message, toggled by `toggle_squad_reaction`; carries `squad_id` so realtime can filter by squad. Realtime-published | Current members read |
| `dm_threads` | ✅ | Direct messages (Caleb, 2026-12-10): one conversation per pair (`user_a < user_b`, unique), `last_message_at`. Opened only with `open_dm(target)` when both follow each other and neither blocked; an existing one stays readable after an unfollow, but sending stops (`dm_mutual`) | The two people (`dm_is_participant`, hidden while either blocks the other); no direct writes |
| `dm_messages` | ✅ | Text 1–2,000 characters, sent only with `send_dm` (mutual follow checked every time, 20 a minute). `delete_dm` (sender only) clears the words and keeps a "Message deleted" placeholder. Realtime-published. Push through `notify_on_dm` → outbox, kind `direct_messages`, grouped per 10 minutes, off with `notification_preferences.direct_messages` | The two people; no direct writes |
| `dm_reads` | ✅ | How far each person has read a conversation (`mark_dm_read`); feeds `my_dm_unread()` and the unread counts in `my_dm_inbox()` | Own rows |
| `dm_reports` | ✅ | Reported direct messages (`report_dm`, once per person per message, never your own); operators review `dm_reports_awaiting_review` | Reporter reads own |
| `squad_message_reports` | ✅ | One report per person per message (`report_squad_message`); operators review `chat_reports_awaiting_review` (docs/deployment.md) | Reporter reads own |
| `squad_chat_reads` | ✅ | When each member last read the chat (`mark_squad_chat_read`); `my_squad_chat_unread()` counts others' messages since then | Owner reads |
| Storage: `avatars`, `squad-photos` | ✅ | Private buckets, JPEG only (2 MB / 5 MB). Profile pictures at `avatars/<user id>/<random>.jpg`, set with `set_my_avatar(path)` (returns the old path to delete; null removes) into `profiles.avatar_path`, which only that function writes. `profile_avatars(ids)` maps ids to pictures; `athlete_standings` returns `avatar_path`. Chat photos at `squad-photos/<user id>/<squad id>/<random>.jpg`. The phone strips photo metadata (GPS) before upload (`lib/jpeg.ts`) | Upload and delete in your own folder only (chat: only for your current squad). A file is readable only while something points at it: anyone signed in reads someone's **current** picture; current squad members read photos of messages that aren't deleted (`is_current_avatar`, `can_see_squad_photo`). Owners always read their own |
| `social_posts` | ✅ | Social posts (2026-12-01): text, photo, video (≤ 60 s), or a workout, challenge tier or achievement the author chose to share, whose `card` the server builds (activity, minutes, date, outcome, points; since 2026-12-27 how many sets each exercise had, `20261227030000_shared_workout_sets.sql`; distance only when asked; never routes, heart rate, location, exercises, weights or repetitions). An achievement is the author's own or their squad's (`athlete_achievement_id`, `squad_achievement_id`; once per person), its card has the name, artwork, date, period and city or country, none of the numbers behind it, and its posts are deleted if the award is revoked (`20261226030000_share_achievements.sql`). A season (`20261227010000_share_season.sql`) is a card with `season` in it, see [Season recaps](#season-recaps-2026-12-19). `visibility` everyone or squad (the author's squad at posting); the author's `city_id` for Your city; like and comment counts; soft delete clears words, media and card; `hidden_at` after 3 reports | Author reads own rows; everyone else reads through `social_list` (`social_can_see`: not deleted, not hidden, not blocked either way, and for everyone or my current squad). "For you" begins with its scope `following`: my own posts, those of my current squad's members, of people I follow and of the members of squads I follow (`20261227020000_squad_posts_in_feed.sql`); `trending` leaves all of these out. Writes only through `create_social_post`, `share_workout_to_social`, `share_award_to_social`, `share_achievement_to_social`, `share_season_to_social`, `delete_social_post` (10 posts an hour) |
| `social_likes`, `social_comments` | ✅ | Likes (one per person) and comments (≤ 500 characters, soft delete, hidden after 3 reports) | Own rows only; through `toggle_social_like`, `add_social_comment` (30 per 10 minutes), `delete_social_comment` (comment or post author), `social_comments_for` |
| `social_reports` | ✅ | Reports of a post or comment, for review (`social_reports_awaiting_review`) | Reporter reads own; `report_social` |
| `moderators` | ✅ | Who may use the moderation page (2026-12-15). Added in the SQL editor only (docs/deployment.md, Moderation); `is_moderator()` answers for the caller | No API access |
| `moderation_actions` | ✅ | Append-only log of every moderation decision, with a snapshot of what was removed or renamed | Moderators through `mod_log()` |
| `account_suspensions` | ✅ | Suspended accounts: a `moderation_guard` trigger refuses their new posts, comments, likes, chat and DMs, squads and join requests (`account_suspended`). Set with `mod_set_suspended` | Own row |
| `blocked_terms` | ✅ | Word filter: lower-case words and phrases. The same trigger refuses new or changed posts, comments, chat, DMs, squad names and descriptions and display names that contain one as whole words after `moderation_normalize` (case, `0`→`o`, `@`→`a` …) (`content_not_allowed`) | Moderators through `mod_*` |
| `user_blocks`, `user_follows`, `squad_follows` | ✅ | Blocking (hides people from each other both ways and ends follows), following people and squads (a followed squad shows its members' public posts, never chat or squad-only posts) | Own rows; through the block/follow functions, `my_blocked_users`, `social_follow_list`, `social_profile`, `social_squad` |
| Storage: `social-media` | ✅ | Private bucket, JPEG and MP4, 30 MB: `social-media/<user id>/<random>.jpg|mp4`. The phone strips photo and video metadata (location) before upload | Upload and delete in your own folder; read while a post you can see uses the file (`social_can_see_media`) |
| Storage: `exercise-videos` | n/a | Public bucket, mp4 only (10 MB): our re-encoded copies of the wger.de exercise clips (CC BY-SA 4.0), at `<exercise id>.v<version>.mp4`. Filled by `scripts/exercise-videos/sync.mjs` with the secret key | Anyone reads (public URL). No insert, update or delete policy: only the secret key writes |
| `squad_members` | ✅ | Membership **history**: squad, user, role, joined_at, left_at, left_reason. One active squad per athlete, one captain per squad (unique indexes). Max six, enforced by locking the squad row on approval (race-tested) | Squadmates and self read; writes via functions only |
| `squad_invite_codes` | ✅ | One 8-character code per squad (no look-alike characters); captain can regenerate | Active members read |
| `squad_join_requests` | ✅ | pending → approved / declined / cancelled / expired. Max 3 pending per athlete; joining a squad cancels the others. After leaving a squad that carries on, asking to join a *different* one waits 7 days (`squad_switch_wait`, squad hopping; not after being removed or the squad closing). Optional `note` (≤ 280 characters) from the person asking, for the captain | Requester and captain read; writes via functions only |
| `workout_sessions` | ✅ | Live session state machine (see architecture.md): activity, state, version, server `started_at`/`ended_at`, server-computed `active_seconds`, home time zone + scoring day + squad locked at start, `started_offline`. One open workout per athlete (partial unique index, race-tested); idempotent start on `client_session_id`; open > 12 h → `expired` | Owner reads; writes via functions only. Squad summary view comes with the feed |
| `workout_session_events` | ✅ | Append-only start/pause/resume/finish/cancel/expire log: server time, client time, clamped `effective_at`, `offline` flag; unique per client event id | Owner reads; written by functions only |
| `workout_route_points` | ✅ | Phone GPS fixes for a workout: time, latitude, longitude, accuracy, altitude, speed, `mocked` flag. One row per instant (re-sent batches add nothing). Only for run / walk / hike / ride | **Owner reads only** (precise location is never visible to anyone else); written by `add_route_points()` only |
| `workout_motion_samples` | ✅ | Phone steps per clock minute (`seconds` measured, `steps` 0–400). Re-sending a minute keeps the larger count | Owner reads; written by `add_motion_samples()` only |
| `workout_metrics` | ✅ | **Server-computed** measurements per workout with `source` and `provenance`: `distance_m`, `gps_coverage`, `gps_points`, `gps_mocked_points`, `gps_excluded_m` (source `gps`), `steps`, `motion_coverage` (source `pedometer`). Recomputed at finish and when late measurements arrive | Owner reads; written by the server only |
| `strength_sets` | ✅ | Exercise, reps (1–100) or, for a timed hold, `duration_s` (1–3600; exactly one of the two), optional weight (manual, never scored); clamped time, `offline`, `after_finish` (logged ≤ 1 h after finishing: kept, not live evidence); soft delete while open | Owner reads; writes via functions only |
| `scoring_rule_versions` | ✅ | Versioned scoring config as JSON (v1 = approved rules). `active_from` null = scoring off; set per environment by `set_scoring_active()` (operators only). A guard refuses edits to a version in use, starts before existing workouts, and switching off a version while an older one would take over | Read: signed in. Write: migrations and operators only |
| `workout_scores` | ✅ | Scoring outcome per finished workout: status (`accepted`, `recorded`, `needs_review`, `merged`), evidence categories, base / verification / performance, daily factor, total, and a `detail` JSON with the facts and reasons shown to the athlete | Owner reads; written by the scorer only |
| `points_ledger` | ✅ | Append-only awards and adjustments: user, squad (locked at workout start), season (legacy calendar year), `month_id` and `season_id` (derived from the scoring day, e.g. `2026-12`, `2027-winter`; indexed), scoring day, source, rule version, kind (`award` / `adjustment`), revision, points, reason. Unique per source + revision, whatever the rule version, so a workout is awarded once and each correction is its own row. A guard refuses every edit and delete, except blanking the person or squad link when that is deleted. `user_id` becomes null on account deletion (the row still counts for the squad) | Owner reads own; squad/leaderboards via views (later) |
| `points_corrections` | ✅ | One row per correction made after a season closed: ledger row, before, after, reason, who asked, who approved. Written by `correct_workout_points()` | Operators only |
| `competition_settings` | ✅ | One row: the competition switches (`points_paused`, `ranked_from`, `titles_from`, `second_tier_enabled`; `sponsored_enabled` is locked to false). Changed with `set_competition_switch()` | Operators only; the app reads the outcome from `competition_now()` |
| `competition_settings_log` | ✅ | Every change of a switch: old and new value, reason, who. Append-only | Operators only |
| `scoring_waiting_days` | ✅ | Athlete and day that would have been scored during a pause, and whether they were paid afterwards (`release_waiting_days()`) | Operators only |
| `competition_periods` | ✅ | One row per month (`2026-12`) and season (`2027-winter`): kind, season type, year, first and last day, `finalized_at` (set once when results are frozen), `ranked` (official or practice) and `titles` (whether closing gives awards), both fixed before the period starts. Created ahead daily by `ensure_competition_periods()` (pg_cron) | Read: signed in. Write: functions only |
| `workout_reviews` | ✅ | Append-only review decisions (`accepted` / `rejected`, reason, reviewer name); the latest per workout wins. `accepted` clears a plausibility flag; `rejected` sets the score to `rejected` with 0 points. Written by `review_workout()` (operators only), which re-scores the day. View `workouts_awaiting_review` lists flagged workouts (summaries only, operators only) | Owner reads decision and reason; operators write |
| `workout_evidence` | ✅ | Summary of a health-platform workout attached as evidence: provider (`healthkit`, later `health_connect`), platform record id, source app and device, times, the record's own `active_seconds` (without pauses), server-computed `overlap`, optional distance, energy and heart-rate summary. A platform record backs one workout only (unique); one record per provider per workout. Summaries only: no raw samples, no routes | Owner reads; written by `attach_workout_evidence()` and `import_health_workout()`; heart rate added once to a record that arrived without any by `recheck_workout_heart_rate()` (same record, within 7 days, then rescored) |
| `challenges` | ✅ | Official weekly challenge templates: `kind` (`individual_tiered`, `squad_participation`), title, description, `config` (tiers / squad rule), first and last week, sort order. Seeded: `weekly-tiers-v1`, `squad-week-v1`. A joined challenge's rules cannot be edited (trigger `challenge_locked`); a change is a new row | Read: signed in. Changed by migrations only |
| `challenge_participants` | ✅ | One athlete in one week (Monday, home time zone) of one challenge: week span locked at join, `joined_at`, squad at join, and server-computed progress (`accepted_workouts`, `distance_m` (validated metres per distance goal, e.g. `{"run": 12000, "walk_hike": 31000}`), `tier`) | Owner reads; written only by `join_challenge()` and the evaluator |
| `challenge_awards` | ✅ | Each tier a participant reached (unique per participant + tier), with its value and rule version. It is the `source_id` of the `points_ledger` rows (`source_type = 'challenge'`) that pay it | Owner reads; written by the evaluator only |
| `season_champions` | — | Superseded by `season_standings` (frozen boards) and championship achievements, shown by `hall_of_fame()` (2026-12-19) | — |
| `seasons` | — | Not a table. Since 2026-12-17 months and four seasons a year are rows in `competition_periods` (ids `2027-01`, `2027-winter`); a ledger row's period comes from its `local_date`. The ledger's `season` column (calendar year) is kept for history | — |
| `season_standings` | ✅ (functions) | Not stored: derived from the ledger on request. `squad_standings(season, scope, max_rows)` ranks **squads only** by the plain total of points earned in them, for scope `city`, `country` or `world` (centred on the caller's squad's city, or their own). Ranked from 4 current members; smaller squads are listed with points and no rank. Always includes the caller's squad. `my_season_points(season)` is the athlete's own total; `my_standings_place()` their city and country. **Superseded** by `leaderboard()` (squads and athletes, city and country, month or season; frozen per closed season in `season_standings`); `squad_standings` stays for installed builds only. Materialize per season if this gets slow | Signed-in users (squad totals, names and cities only; the ledger stays owner-only) |
| `squad_messages` | 📝 | Basic squad chat | Squad members |
| `entitlements` | ✅ | Squad Six Nutrition subscription status from the RevenueCat webhook via `apply_revenuecat_event` (never read by scoring or standings). With `revenuecat_events` (audit, no client access) and `nutrition_settings` (one row: live switch, daily allowances, price text, sandbox), 2026-12-19 | Owner reads; server key writes; settings readable by all, changed by SQL |
| `deployment_environment` | ✅ | One row naming the environment (`local`, `staging`, `production`), set once by an operator. Operator scripts check it, e.g. the staging demo data refuses to run elsewhere | No access for app users |
| `onboarding_flows` | ✅ | Versioned onboarding config (steps, types, branches, layouts, profile-field mapping); one active. v9 (active, 2026-12-25) = v8 with the Apple Health screen naming what to allow, Workouts and Heart Rate, instead of a button iOS 27 dropped (copy only). v8 (2026-12-19) = v7 with "How Squad Six works" brought up to date (copy only). v7 (2026-12-19) = v6 plus "Where do you mostly train?" (copied to `profile_private.training_environment` by `complete_onboarding`), a commitments screen, the watch question widened to any watch or tracker (`other_tracker` explains syncing through Apple Health) and an optional Squad Six Nutrition intro: 23 screens in all, fewer on any one path (branches skip the ones that don't apply). Progress is also saved to the account once signed in (`save_onboarding_progress`), so another phone carries on from the same step. v6 (2026-12-17) = v5's screens with the Pro offer replaced by "Free to compete. Always." (copy only). v5 (2026-12-13) = v4 plus "Do you wear an Apple Watch?" after the account step and, for a yes, a screen on allowing heart rate in Apple Health (`watch_setup`, existing `how_it_works` layout): 18 screens with a watch, 17 without. v4 (2026-12-08) = v3's flow with copy refreshed for the current app (workout types, evidence, Challenges, standings, Nutrition) plus a privacy screen: 16 screens, account on 15, Pro offer on 16. It runs **before sign-up**: answers stay on the phone until sign-up, then `complete_onboarding()` saves them; time zone comes from the phone. v1–v4 kept for history. Structure validated by `onboardingFlowSchema` (packages/shared), which a unit test runs against the migration | Read: signed in (all versions); visitors (`anon`) the active flow only; changed by migrations only |

## Squad functions (the app's API)

`create_squad(name, city_id, description)` (max 3 per 30 days) · `preview_squad(code)` · `request_to_join(code, note?)` · `squad_join_request_details(squad)` (captain only: name, note, city, member since, this season's accepted workouts and points) ·
`cancel_join_request(id)` · `decide_join_request(id, approve)` (captain) · `leave_squad()` ·
`remove_squad_member(user)` (captain) · `transfer_captaincy(user)` (captain) · `regenerate_invite_code()` (captain).
When a captain leaves, the longest-standing member becomes captain; when the last member leaves, the squad is
archived. Errors are stable codes (`already_in_squad`, `squad_full`, `invalid_invite_code`, …) the app maps to text.

## Workout functions

`start_workout(client_session_id, activity, client_started_at, device_id)` · `pause_workout` / `resume_workout` /
`finish_workout` / `cancel_workout(session_id, expected_version, client_event_id, client_at, device_id)` ·
`get_open_workout()` · `log_strength_set(..., duration_s)` · `delete_strength_set(...)` ·
`update_strength_set(session_id, set_id, exercise, reps, weight_kg, duration_s)` (corrects a set while the workout
is open; its logged time never changes). Strength plans (suggested or custom workouts) are not stored on the
server: only sets ticked done are logged. Every call is idempotent on its client
id and version-checked. Client times are clamped to `[previous event, now]` (start: not more than 12 h ago) and
flagged `offline` when more than 60 s from server time. Errors: `active_workout_exists`, `version_conflict`,
`invalid_transition`, `workout_not_found`, `timezone_required`, `invalid_activity`, `set_window_closed`.
Open workouts past 12 h are expired lazily (on the athlete's next call); a scheduled job can be added later.

## Tracking functions

`add_route_points(session_id, points)` (≤ 500 per call, ≤ 60 000 per workout) · `add_motion_samples(session_id, samples)`
(≤ 750 per call). Both accept measurements while the workout is open and up to 24 h after the finish (the
late-evidence window); cancelled and expired workouts accept nothing. Readings outside the workout's time span
are ignored. Errors: `workout_not_found`, `tracking_window_closed`, `location_not_used`, `invalid_points`,
`too_many_points`, `invalid_samples`.

The phone never uploads a distance. `refresh_workout_metrics()` (internal) computes it: only fixes taken while the
timer was running, not mocked, accuracy ≤ 30 m; a fix counts once it is ≥ 5 m from the last counted one; a jump
faster than 12.5 m/s (25 m/s for rides) is left out and recorded in `gps_excluded_m`; nothing is measured across
a pause. Coverage is the share of active time with good fixes ≤ 30 s apart. The same rules run on the phone for
the live number (`apps/mobile/src/features/workout/tracking/track.ts`); an integration test checks that both
agree. Thresholds are provisional until the device check results are in.

## Evidence function

`attach_workout_evidence(session_id, evidence)`: only after the finish and within 24 h. Refuses hand-typed records
(`manual_record`), Squad Six's own records (`own_record`), records that don't overlap (`no_overlap`), a record
already backing another workout (`evidence_already_used`) and a second record for the same workout
(`evidence_already_attached`); a retry returns the stored row. The server computes `overlap` (share of the
workout, start to finish, that the record covers) and adds the summary to `workout_metrics` with the provider
as `source` and provenance `synced` (`platform_overlap`, `distance_m`, `active_energy_kcal`, `avg_heart_rate`,
`max_heart_rate`, `hr_coverage`). Other errors: `workout_not_finished`, `evidence_window_closed`, `invalid_evidence`.
Whether evidence earns anything (the 80 % overlap rule and so on) is decided by the scoring engine, not here.

## Scoring functions (internal)

None are callable by app users. `score_day(user, date)` re-scores one athlete's day and is idempotent; it is run
by deferred triggers when a workout is finished and when its metrics or evidence change. `workout_scoring_facts()`
decides which evidence categories pass; `scoring_performance()` computes effort and intensity from the rule
config. `scoring_version_for(workout)` picks the version: the one that judged the workout or its day before, else the one in
force when the day began. `score_day()` leaves a closed season alone, and `review_workout()` refuses there (`season_closed`);
`correct_workout_points()` is the way then. `set_scoring_active(version, from)` switches a rule version on. Details and known gaps:
[`scoring-proposal.md` §9](scoring-proposal.md).

## Challenge functions

`join_challenge(challenge, week)` (`week` = `current` or `next`): joins this week during its first 25 % (Monday 00:00
to Tuesday 18:00 in the home time zone) or next week any time; idempotent; at most 3 per week. Errors:
`join_window_closed`, `too_many_challenges`, `not_in_squad`, `joined_squad_mid_week`, `timezone_required`,
`challenge_not_running`, `challenge_not_found`, `invalid_week`. `my_challenges()`: this week's challenges with join
state, progress, tier, points paid (from the ledger) and, for the squad challenge, roster / needed / done.

Internal (not callable by app users): `challenge_evaluate(user, date)` runs inside `score_day()` (which is now
`score_workouts_of_day()` followed by it), so it runs on finish, on late evidence and on `review_workout()`.
`challenge_reconcile()` brings one athlete-week's challenge ledger rows in line with the facts (award / top-up /
reversal, weekly cap 250). `challenge_join_at()` is the join rule with the time passed in (for tests). Details:
[`scoring-proposal.md` §10](scoring-proposal.md).

## Account functions

`delete_my_account()`: deletes the caller's auth user and, by cascade, profile, private settings, squad memberships,
join requests, workouts and everything attached to them. Leaves the squad first (captaincy passes on, an empty
squad is archived). Ledger rows stay for the squad with `user_id` set to null. Settings also use the existing
grants (`profiles.display_name`, `profiles.city_id`, `profile_private.weekly_commitment`) and `set_home_timezone()`.

## Squad activity

`squad_activity(days, max_rows)`: the caller's current squad's finished workouts from the last `days` (default 14):
member name, activity, day, end time, active minutes, scoring outcome and points. Current members only. Never any
route, distance or health data. Workouts themselves stay owner-only; this function is the only way teammates see them.

`squad_week_goals()`: for the caller and the current members of their squad (just the caller without a squad):
display name, weekly goal (`profile_private.weekly_commitment`, null if never set) and days trained this week.
A day counts once it has a finished workout (`submitted`, `accepted` or `needs_review`); weeks run Monday to Sunday
in each member's home time zone; a changed goal applies to the current week. Goals are always shared with the squad
(Caleb, 2026-11-19), never with other squads. Counts only: no workout details, location or health data. Earns and
costs no points.

## Rules for every migration

1. Create the table, enable RLS and add policies **in the same migration**.
2. Add a pgTAP test for each policy (allowed and denied).
3. Users never write points, scores, streaks, roles or verification fields. Revoke column privileges and
   write those through functions. Test that a direct `update` is refused.
4. Additive and safe on a populated database. Never edit a merged migration (the CI guard enforces this).
5. Functions use `set search_path = ''`; `security definer` only when needed, and they check `auth.uid()`.
6. Money is integer cents, times are `timestamptz`, durations are seconds, ids are `uuid`.
7. After schema changes, run `pnpm db:types` and commit the generated types.

### Imported workouts and notification preferences (2026-12-01)

- `workout_sessions.origin`: `live` (recorded in Squad Six) or `imported` (an Apple Health workout from another
  app the athlete confirmed). `import_health_workout(evidence, activity)` creates an imported workout with its
  evidence (or returns the existing one: `already_recorded`); `health_records_removed(record_ids)` withdraws
  imports whose record was deleted in Apple Health and reverses their points. `workout_scoring_facts` wraps the
  original evaluator (`workout_scoring_facts_base`): imported workouts need heart rate or GPS to keep any
  evidence category.
- `notification_preferences` (RLS: the owner reads, inserts and updates their row; pgTAP in
  `imported_workouts.test.sql`): workout detection, auto-import, scoring, weekly goal, squad activity, squad
  messages, requests to join, challenges, reminders, and quiet hours. No row means the defaults.

### Push notifications (2026-12-01)

- `push_tokens` (owner reads own; `register_push_token`, `unregister_push_token`): Expo push token per device install.
- `notification_outbox` (owner reads own): what to push, with `dedupe_key` (unique), `send_after` (after quiet
  hours), and delivery state. Queued only by `enqueue_notification`, which checks `notification_preferences` and a
  per-kind daily cap. Producers: `notify_on_score` (workout verified; teammates' workouts), `notify_on_squad_message`
  (bundled per 10 minutes), `notify_on_join_request` (2026-12-26, kind `join_requests`: the captain when somebody asks to
  join, that person when they are in. Once a day per person and squad, at most 6 a day, never the note, never a "no", not
  across a block. An unsent one goes when the request ends), `notify_on_award` (challenge tiers), `queue_scheduled_notifications` (hourly: weekly-goal
  nudge, opt-in reminders, at 5 PM in the person's home time zone).
- `push_config` (no client access): one row; `enabled` switches sending on for the environment.
- pg_cron: `squadsix-send-notifications` every minute (`process_push_responses`, `send_due_notifications` via pg_net);
  `squadsix-scheduled-notifications` hourly.


### Strength preferences (2026-12-02)

- `strength_prefs` (RLS: the owner selects, inserts and updates their own row; no deletes; `anon` has no access;
  pgTAP in `strength_prefs.test.sql`): one row per athlete with `prefs` (a JSON object under 4 KB: equipment,
  experience, weight unit, the program setup (goal, weekdays, minutes, split, priorities, limitations), the plan
  session last started, and `overrides`: the athlete's own swaps and the exercises they said hurt, at most 12 each) and `updated_at` (when it last changed, stamped by the phone that changed it; the newer of
  the phone's and the account's copy wins). Preferences only, nothing scored, so the owner writes it directly. The
  app checks it with `strengthPrefsSchema` (packages/shared) when reading it back; an invalid copy counts as none.
  Removed with the account (cascade from `profiles`).

### Nutrition (2026-12-08)

Private food diary; see [nutrition-proposal.md](nutrition-proposal.md). Migrations `20261208120000_nutrition.sql`
and `20261208130000_foods_usda.sql` (data only); pgTAP in `nutrition.test.sql`. Everything is owner-only and
removed with the account (cascade from `profiles`); `anon` has no access. Nothing here is shared with the squad
or Social, and nothing here awards points.

- `nutrition_goals`: one row per person (goal, calories 1,200–5,000, protein/carbs/fat, `suggested` or
  `custom`, optional sex, birth year, height, weight and activity used only for the suggestion). The owner
  selects, inserts and updates.
- `meals` and `meal_items`: select only for the owner. Written only through `save_meal(meal jsonb)` (security
  definer): it upserts on `(user_id, client_meal_id)` so a retry never duplicates, replaces the items, sums
  the totals on the server and refuses impossible items (`implausible_item`: macro calories above the total
  by more than 30 % + 25, or more than 9.5 kcal per gram) and photos outside the caller's folder
  (`photo_not_mine`). `delete_meal(meal_id)` soft-deletes. Each item records `source` (`usda`,
  `open_food_facts`, `label`, `manual`, `estimate`), `source_ref`, `confidence` and `estimated`.
- `saved_meals` (items as JSON, at most 30 and 16 KB) and `weight_entries` (one per day): owner CRUD.
- `foods`: USDA FoodData Central reference foods (public domain), per 100 g with portions. Authenticated users
  read; nobody writes from the app. `search_foods(q, max_rows)` matches every word in any order (pg_trgm).
- `nutrition_scans`: one row per photo/text estimate, written only by `begin_food_scan(kind)`, which allows 40
  per rolling 24 h (`scan_limit`). The owner can read their own rows.
- Storage bucket `meal-photos`: private, JPEG, 5 MB; the owner inserts, reads and deletes in `<uid>/` only.
- `my_fuel(season)` (2026-12-08, `20261208140000_fuel_xp.sql`, pgTAP `fuel.test.sql`): personal Fuel XP, read-only
  and worked out from `meals` on every call, nothing stored. A day counts with 2+ meals (each with a food)
  eaten 2+ hours apart and logged by the end of the next day (UTC); 10 XP a day, at most 5 days a Monday
  week. Never touches points, the ledger or squads.
- `20261208150000_nutrition_extras.sql` (pgTAP `nutrition_extras.test.sql`): `water_days` (one total per day in
  ml, 0–10,000; owner CRUD, never shared), `nutrition_goals.water_ml` (optional, 500–6,000), and `label` as a
  third `nutrition_scans` kind (reading a nutrition label photo), counted in the same 40-a-day allowance.
  Weight uses the existing `weight_entries`. Meal photos are deleted when their meal is deleted.

### Achievements and trophy cabinet (2026-12-19)

`20261219020000_achievements.sql`, pgTAP `achievements.test.sql`. Replaces the milestones the app worked out on
the phone (`reachedMilestones` / `nextMilestone` in `packages/shared/src/progress.ts`, removed).

- `achievement_definitions`: what can be earned. Columns:
  - `key`;
  - `kind`: `milestone`, `consistency` or `special`, and later `monthly_award`, `season_trophy`,
    `championship`;
  - `subject`: `athlete` or `squad`;
  - `exclusive`;
  - `name`, `description`;
  - `criteria` (JSON) and `criteria_version`;
  - `artwork`: a reference the app maps to art later;
  - `sort`, `active`.

  Signed-in users read it; it changes only through migrations. Seeded with:
  - workouts 1, 5, 10, 25, 50, 100, 250, 500 and 1,000;
  - 4, 8, 12, 26, 52 and 104 weeks in a row with at least two workouts;
  - Founding Athlete (`criteria.limit`, 1,000);
  - squad workouts 50, 100, 250, 500 and 1,000.
- `athlete_achievements` and `squad_achievements`: one permanent row per award. Columns:
  - `award_key`, unique, so an award is never given twice;
  - `earned_at`, the time of the workout that reached it;
  - `criteria_version`;
  - `period_id`, `scope`, `city_id`, `country_code`, for monthly awards and championships later;
  - `stats`: the numbers behind it;
  - `source`: e.g. the session;
  - `revoked_at` and `revoked_reason`, set by an operator only.

  No client writes. Athletes read their own; others read them unless the owner hides them or the award was
  revoked. Squad awards are readable by anyone signed in, except revoked ones.
- **Awarding:** `award_athlete_achievements(user)` and `award_squad_achievements(squad)`.
  - Both are internal and idempotent.
  - They run from the `workout_scores_achievements` trigger when a score is inserted or becomes `accepted`.
  - Only **accepted** workouts count, which are the ones that earn points.
  - Thresholds are fixed and never use the athlete's own weekly goal.
  - Weeks run Monday to Sunday by `local_date`.
  - Squad counts use the squad a workout was done in.
  - **Founding Athlete** is numbered in the order it's given, under an advisory lock, so the limit is never
    passed. The migration backfills existing athletes in the order of their first accepted workout.
- `profile_private.hide_achievements`: owner-editable. When it's on, others see no cabinet and no badge.
- `profiles.featured_achievement_id`: set only with `set_featured_achievement(id or null)`, which accepts only
  one of the caller's own unrevoked awards.
- `featured_badges(ids)`: at most 100 ids. Hidden athletes and revoked awards are left out. `period_id` is the month or
  season it was won in, null for milestones (`20261226020000_badge_season.sql`).
- `achievement_progress()`: my accepted workouts and current run of weeks with two or more workouts.

### Squad commitments and custom rules (2026-12-19)

`20261219030000_squad_commitments.sql`, pgTAP `squad_commitments.test.sql`. **Social only**: nothing here reads
or writes points, scores, eligibility, rankings or achievements, and there are no payments, fines or debts.

- `squad_commitments`: one row per squad. Columns:
  - `weekly_workouts`: 1–7 or null;
  - `preferred_days`, `group_days`, `rest_days`: ISO weekdays 1–7, where a rest day can't be a group day;
  - `schedule`: up to 120 characters;
  - `reminders`;
  - `version`;
  - `updated_at`, `updated_by`.
- `squad_rules`:
  - `kind`: `rule` (up to five) or `consequence` (at most one, voluntary);
  - `body`: 3–160 characters;
  - `position`;
  - `removed_at`, `removed_by_moderator`. Removed rules are kept for reports and the log.
- Both tables pass the word filter (`moderation_guard`), and anyone signed in can read them, so commitments are
  seen before joining. No client writes.
- `set_squad_commitments(...)`: captain only. It replaces the whole set:
  - Rules are trimmed and deduplicated.
  - Unchanged rules keep their id.
  - A **material** change raises `version`. Material means the weekly expectation, the set of rules (order
    ignored) or the consequence.
  - The captain is recorded as agreeing. Every other member gets a `commitments` notification.
- `squad_members.commitments_version`: what the member agreed to.
  - Set by `acknowledge_squad_commitments(version)`, which refuses a stale version (`commitments_changed`).
  - On joining it is set to the current version, because commitments are shown before joining.
  - Squadmates can read it.
- `squad_rule_reports` and `report_squad_rule(rule, reason)`: one report per person per rule. Reports reach
  moderators, and `mod_reports` shows them as kind `squad_rule`. `mod_remove_content` takes a rule out, and
  `mod_overview` gains `squad_rules`.
- **Reminders:** `notification_preferences.commitments` defaults to on, and members can turn it off. The
  `commitments` outbox kind is capped at 3 a day. If the squad turned reminders on,
  `queue_scheduled_notifications` adds:
  - "Group workout today" at 08:00 local on a group day;
  - a Thursday 17:00 note to anyone below the weekly expectation.

  Reminders never mention the consequence.

### Monthly awards (2026-12-19)

`20261219040000_monthly_awards.sql`, pgTAP `monthly_awards.test.sql`. Adds no table: monthly awards are rows in
`athlete_achievements` and `squad_achievements` with `kind = 'monthly_award'`, `period_id` (e.g. `2026-10`),
and for exclusive awards `scope` (`city` or `country`), `city_id`, `country_code` and `stats.place` (the city or
country name, never anything more precise). Never touches points.

- **The eight awards** (definitions; thresholds in `criteria`, changed only by a migration with a new
  `criteria_version`):

  | Key | Subject | Exclusive | Rule |
  |---|---|---|---|
  | `athlete_of_the_month` | athlete | per city and country | most points |
  | `most_consistent` | athlete | per city and country | most days with an accepted workout, at least 12 |
  | `most_improved` | athlete | per city and country | biggest rise in points over the month before (which needed ≥ 200) |
  | `rookie_of_the_month` | athlete | per city and country | most points among athletes whose first accepted workout was this month |
  | `perfect_month` | athlete | no | at least 3 accepted workouts in every week ending in the month |
  | `squad_of_the_month` | squad (4+ members) | per city and country | most squad points |
  | `most_improved_squad` | squad (4+ members) | per city and country | biggest rise over the month before (which needed ≥ 800) |
  | `unbroken_squad` | squad (4+ members) | no | every member: at least 2 accepted workouts in every week ending in the month |

  A week is Monday to Sunday by `local_date`; "weeks ending in the month" are 4 or 5 per month. Members are
  counted on the month's last day, as on the boards.
- **Fair play:**
  - No minimum number of competitors (Caleb, 2026-12-19, `20261219060000_titles_no_minimum.sql`): a city
    with one athlete has an Athlete of the Month. `criteria.min_competitors` is still honoured if set again.
  - Athletes hidden from rankings neither win nor count. Squads closed before the month ended don't compete.
  - Ties go to the award's measure, then points, then the earlier last day with points. If still equal, the
    award goes to co-winners (`stats.co_winners`).
- **Closing a month:** `finalize_month(month, announce)` (internal). Gives awards only if the month's `titles` is on, and
  refuses while days wait for their points (`days_are_waiting`).
  - Runs only once the month is final (`period_final_at`, 8 days after it ends). Otherwise it raises
    `period_not_over`.
  - Gives the awards, dated at that moment, and sets `competition_periods.finalized_at`, in one transaction.
  - A month that's already final returns 0, and `award_key` is unique, so nothing is given twice.
- **Running it:** `finalize_due_months()` (replaced by `finalize_due_periods()`, below) closed every due
  month, oldest first.
  - Winners are notified (kind `awards`, preference `notification_preferences.awards`, default on). For squad
    awards, every current member is notified.
  - Months that became final more than 7 days earlier are closed without notifications. This covers the first
    run on a database with old data.

### Season close, championships and Hall of Fame (2026-12-19)

`20261219050000_season_archive.sql`, pgTAP `season_archive.test.sql`. Never touches points.

- `season_standings`: the final city and national standings of each closed season. Columns:
  - `period_id`, `board` (`athletes` or `squads`), `scope` (`city` or `country`);
  - `place`: the city id or the country code;
  - `city_id`, `country_code`;
  - `user_id` or `squad_id`: set to null when the account or squad is deleted, so the rows around it keep their
    ranks;
  - `rank`: shared on equal points, like the boards;
  - `points`, `last_day`, `members` (squads), `total_ranked`.

  RLS is on with no policies and no grants: it is read only through `leaderboard()`.
- `leaderboard()`: for a **closed season**, the city and national boards are read from `season_standings`.
  - Deleted accounts are left out. So is anyone who has since hidden from rankings; their rank number stays
    as a gap.
  - There is no movement after a season closes.
  - My Squad boards and all other periods are computed live, as before.
- **Championships:** twelve `championship` definitions: City / National Champion, Runner-up and Third Place,
  for athletes and squads (`criteria.board`, `scope`, `place_rank`, `min_competitors`).
  - No minimum number of competitors (removed by `20261219060000_titles_no_minimum.sql`, criteria version 2).
  - Placing: points, then the earlier last day with points. An exact tie shares the place.
  - Anyone (athlete, or squad by its workouts) with a `needs_review` workout that season is not eligible;
    the next one moves up.
- **Closing a season:** `finalize_season(season, announce)` (internal). Standings are always frozen; championships are given
  (`issue_championships()`) only if the season's `titles` is on. It runs once the season is final,
  14 days after it ends; otherwise it raises `period_not_over`. In one transaction it:
  - closes the season's open months;
  - freezes the standings;
  - gives the championships, which are notified as `awards`;
  - sets `finalized_at`.

  Running it again returns 0.
- **Running it:** `finalize_due_periods()` replaces `finalize_due_months()`. pg_cron
  `squadsix-finalize-periods` runs hourly and closes months and seasons in the order they became final.
- `hall_of_fame(scope)`: every championship in my current city (`city`) or country (`country`), newest season
  first.
  - Revoked titles are left out, and so are athletes who hide their achievements.
  - Rows: season, board, place (1–3), subject, name, picture, points, place name.

### Season recaps (2026-12-19)

`20261219070000_season_recaps.sql`, newest version `20261226040000_recap_weeks.sql`, pgTAP
`season_recaps.test.sql`. Two read-only functions; no table, nothing written. `period`: `this_season`, `last_season` or a season id; anything else raises `invalid_period`.
`status`: `running`, `provisional` (over, not closed) or `final`.

- `season_recap(period)`: my season.
  - Points from the ledger.
  - Accepted workouts, the days with one, and active minutes.
  - Weeks with a workout, and the best week.
  - What I trained most, by name.
  - My city and national rank, taken from `leaderboard()` itself (the frozen standings once a season is closed).
  - Titles: monthly awards and championships won in the season.
- `squad_season_recap(period)`: my current squad (`no_squad` without one), as **squad totals only**.
  - Points, workouts done as the squad, members, and members who trained.
  - Minutes, city and national rank, and titles.
  - No member's own numbers.
- Both: `by_week` (2026-12-26), the accepted workouts of every week the season touches, Monday to Sunday, from the
  first week to the last, or to the current one while the season runs.
  - A week without a workout is 0. Days outside the season don't count, so a week that two seasons share is in
    both with its own days. A season that hasn't begun has none.
  - The app draws them as mountains and works out the best week and the weeks with a workout from them.
    `weeks_active`, `best_week`, `period_name` and `titles` stay for versions of the app that read them.
- Neither returns times, places, routes, heart rate, body or food data. On the phone the athlete chooses what goes
  on the shared picture; ranks start off, because they name the city, and a practice season offers none.
- `share_season_to_social(season, show, awards, of_squad, body, visibility)` (2026-12-26,
  `20261227010000_share_season.sql`) posts my season, or that of the squad I am in. The phone only says what of it to
  show; the card is built here from the two functions above.
  - Always there: the season, whether it still runs, and `heights`, each week in percent of the best one (of three
    workouts, if no week had more). How many workouts a week had is not on the card.
  - Only when chosen: up to three numbers, city, country, what I trained most, and the awards won in the season.
  - Errors: `nothing_to_share` without a workout that counted, `invalid_choice` for a fourth number, an unknown part or a
    place in a practice season, `achievement_not_found`, `no_squad`, `already_shared`, and those of every post.
  - One post while the season runs and one when it is over, mine and the squad's apart
    (`social_posts_one_season`).
  - An award that is taken back leaves the card, and the post stays.
  - The kind of these posts is `achievement`, because versions of the app that don't know the card read its words that way
    instead of failing on an unknown kind.

### Home gyms and training places (2026-12-19)

`20261219080000_home_gyms.sql`, pgTAP `home_gyms.test.sql`. **Owner-only**; never shown to others; never
points.

- `profile_private.training_environment`: `gym`, `home`, `outdoors` or `mixed`. Owner-editable.
- `training_places`: up to 5 per athlete (the trigger raises `too_many_places`). Columns:
  - `name` (1–40, trimmed);
  - `kind`: `gym`, `home` or `outdoors`;
  - `location_check`.

  Owner select, insert, update and delete through RLS and column grants. **No coordinates:** a place's spot is
  kept in the phone's keychain (`features/places/spots.ts`).
- `workout_places`: which place a workout was at. Columns:
  - `session_id` (primary key);
  - `place_id`: null once the place is removed;
  - `place_name`, `place_kind`: kept so past workouts keep the name;
  - `location_checked`.

  The owner can read it; writes go only through `set_workout_place(session, place or null, location_checked)`.
  - Only my own workout and my own place (`workout_not_found`, `place_not_found`).
  - `location_checked` is stored only when the place has the check on and it's within 2 hours of the workout's
    start.
  - Nothing in scoring, challenges or awards reads it.
