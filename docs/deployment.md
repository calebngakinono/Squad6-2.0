# Deployment

`.github/workflows/deploy.yml` runs when a PR is merged into `staging` or `main`.

```
merge to staging ─► CI ─► migrate staging DB ─► railway up (staging) ─► health check
merge to main    ─► CI ─► ⏸ Caleb approves ─► migrate production DB ─► railway up (production) ─► health check
```

## Where configuration lives

| What | Where | Notes |
|---|---|---|
| `SUPABASE_DB_URL` | GitHub Environment secret (`staging`, `Production`) | Session-pooler connection string for that environment's database. Used only to apply migrations. |
| `RAILWAY_TOKEN` | GitHub Environment secret | Railway *project token* scoped to one Railway environment. |
| `APP_URL` | GitHub Environment variable | Public URL, used for the health check and shown on the deployment. |
| `RAILWAY_SERVICE` | GitHub Environment variable | Railway service name: `web2` (staging), `web` (production). |
| `SUPABASE_PROJECT_REF` | GitHub Environment variable | Expected project; the deploy refuses a `SUPABASE_DB_URL` for any other project. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Railway service variables (per environment) | Needed at build time; Railway injects them into the build. |

Nothing is stored as a repository-level secret, so PR workflows cannot read any of it.
The Railway service has **no GitHub repo connected**, so Railway never deploys on its own. Every deploy goes
through this workflow and, for production, through your approval.

## Approving a production release

1. Merge the `staging → main` PR. Its diff shows any new files under `supabase/migrations/`; those are
   exactly what will run on production, and they already ran on staging.
2. Open **Actions → Deploy** for that run. It shows **Waiting for review** on *Deploy production*.
3. Check that the staging deploy for the same commits succeeded and staging works.
4. Click **Review deployments → Production → Approve and deploy**.
5. The log shows **Pending migrations (dry run)** first, then applies them, deploys and runs the health check.

## Rolling back

- **App:** Railway → project `WrenchAi` → `production` → `web` (staging: `web2`) → **Deployments** → previous good
  deployment → **Redeploy**. Then fix forward through the normal branch flow.
- **Database:** never reset. Write a new migration that reverses the change and ship it through the
  normal flow. Before a risky production migration, take a manual backup first:
  `pnpm exec supabase db dump --remote="<prod session pooler url>" -f backup.sql` (keep it out of the repo).

## Leftover Wrench AI names outside the repo

The pipeline was built for Wrench AI and kept for Squad Six. These names live in dashboards, not code:

| Name | Where | Safe to rename? |
|---|---|---|
| Railway project `WrenchAi` | Railway dashboard | Yes. Display name only; tokens keep working. |
| Supabase projects `wrench-staging`, `wrench-prod` | Supabase dashboard | Yes. Display names only; the project refs in `SUPABASE_PROJECT_REF` never change. |
| `wrenchaiprod.up.railway.app` (staging is now `squad6stage.up.railway.app`) | Railway service domains | Yes, but change `APP_URL` in the matching GitHub Environment at the same time, or the post-deploy health check fails. |

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| "Missing in the ... GitHub Environment" | A secret or variable was not added to that environment (names are case-sensitive). |
| `db push` cannot connect | Use the **Session pooler** string (GitHub runners have no IPv6); password with special characters must be URL-encoded. |
| `railway up` unauthorized | Token belongs to a different Railway environment or was revoked. |
| Health check fails, build passed | Missing `NEXT_PUBLIC_*` variables in Railway, or the app crashed on start: check Railway logs. |

## Switching competitive scoring on

Deploying the scoring migration does **not** start scoring. Each environment's rule version stays off
(`active_from` is empty) until someone runs this once in that environment's SQL editor:

```sql
select public.set_scoring_active('v1', now());
```

Workouts that start after that moment are scored; earlier ones never are. The database refuses a date in the past when
workouts exist since then, and refuses to move a version that has judged workouts. To switch scoring off:
`select public.set_scoring_active('v1', null);`. Nothing is scored or re-scored while it is off, and workouts started in
that time are never paid afterwards. Switch on again with `now()`. With a second version in force, switching one off is
refused, because the older rules would silently take over. Staging can be switched on for testing at any time. **Production needs Caleb's explicit
sign-off** (hard rule 10 in `CLAUDE.md`).

## Competition switches

Scoring points, official competition, titles and prizes are separate decisions (`20261223020000_competition_switches.sql`).
All start **off**. An operator changes them in that environment's SQL editor, always with a reason and a name; every change
is kept in `competition_settings_log`.

| Switch | Off means | On |
|---|---|---|
| Points | Workouts are saved, nothing is scored | `set_scoring_active('v1', now())`, see above |
| Pause points | | `select public.set_competition_switch('points_paused', 'true', '<why>', '<who>');` |
| Ranked play | Boards and closed seasons are practice | `select public.set_competition_switch('ranked_from', '2027-03-01', '<why>', '<who>');` |
| Titles | Months and seasons close without awards | `select public.set_competition_switch('titles_from', '2027-03-01', '<why>', '<who>');` |
| Points for minutes 60 to 120 | No rule version may pay them | `second_tier_enabled`, plus a new rule version |
| Sponsored rewards | They don't exist | Not possible without a new, reviewed migration |

- **Order:** titles need ranked play, ranked play needs scoring. Turning one on never turns on the next.
- **Dates must be ahead.** A period that has started keeps what it started with, so a practice season never becomes
  official. `null` instead of a date switches off for the periods still to come.
- **When this was first deployed,** months and seasons already under way with points in them stayed ranked with titles.
  Look before relying on it: `select id, ranked, titles from public.competition_periods order by starts_on;`
- **Hold titles back** before a period closes: `select public.set_period_titles('2027-spring', false, '<why>', '<who>');`.
  A season's championships can be given after review with `true`, from its frozen standings. A month's awards can't.

### If points look wrong: pause, don't switch off

1. `set_competition_switch('points_paused', 'true', …)`. Nothing is scored or re-scored, under any version. Points already
   given stay. Workouts are saved as always, and their days wait in `scoring_waiting_days`. A period with waiting days
   doesn't close. Only two things still change points: an athlete deleting an Apple Health record (it takes its points
   back at once) and `correct_workout_points()`.
2. Fix the problem with a migration.
3. `set_competition_switch('points_paused', 'false', …)`. New days are scored again. **The waiting days are not paid yet.**
4. Decide about them. `select public.release_waiting_days(true, '<why>', '<who>');` pays them as if there had been no
   pause, under the version they belong to. With `false` they stay unpaid for good. It works in batches of 1,000: repeat
   until it returns 0. Do this soon after step 3, because an athlete's current day may be among them.

## Moderation

Reports, flagged workouts, certified badges, suspensions and the word filter are handled on the website's
moderation page: **`/admin`** (for example `https://<staging site>/admin`). It is plain on purpose and never
indexed. Sign in with your normal Squad Six account (password, or a code emailed to you). The badge at the top
right says which database you're on: **PRODUCTION** (red) or **Staging** (yellow).

**Make someone a moderator** (once per environment, in that project's Supabase SQL editor):

```sql
insert into public.moderators (user_id)
select id from auth.users where email = '<their sign-in email>';
-- Remove: delete from public.moderators where user_id = (select id from auth.users where email = '<email>');
```

What it does (supabase/migrations/20261215010000_moderation.sql):

| Tab | What you can do |
|---|---|
| Reports | Every open report (Social posts and comments, squad chat, direct messages, profile and squad pictures), most reported first, with the reasons and the picture. **Keep it** closes the reports (and shows a post hidden by three reports again). **Remove for everyone** deletes it for good, its author included, and deletes its files. **Suspend author**. |
| Workouts | Workouts scoring flagged. Accept or reject with a reason; the athlete's day is re-scored. |
| Accounts | Search by name, email or id. **Certify** / **Remove badge** (the ✔ next to a name in the app), **Suspend** / **Lift suspension**, **Rename** an offensive display name. |
| Word filter | Words and phrases refused everywhere people write (posts, comments, chat, DMs, squad names and descriptions, display names). Whole words only, capitals and swaps like `0`→`o`, `@`→`a` don't get around it. Starts with a list of slurs and "kill yourself" taunts. |
| Log | Every decision: who, when, a note and a copy of what was removed. |

A **suspended** account can still sign in and read, but can't post, comment, like, send chat or direct messages,
create a squad or ask to join one; the app tells them they're suspended and to contact support. Suspension
doesn't remove anything they already wrote; use Reports or ask in the SQL editor for that.

**Alerts:** every moderator gets a push notification ("New report") the first time an item is reported, as long
as they have the Squad Six app signed in with notifications allowed (always on for moderators; there's no
switch for it in the app). App
Store review expects reports to be acted on within about 24 hours, so keep at least one moderator on push.

The SQL below still works and is the fallback if the website is down.

## Reviewing flagged workouts

A workout the automatic checks flag (for example a "run" at car speed) earns 0 points and waits for a person. It
is never accepted automatically. Review it on the moderation page (above), or in the environment's SQL editor:

```sql
-- 1. What is waiting (summaries only, no routes):
select * from public.workouts_awaiting_review;

-- 2. Decide. The reason is shown to the athlete when you reject.
select public.review_workout('<session_id>', 'accepted', 'Downhill race, checked with the athlete', 'Caleb');
select public.review_workout('<session_id>', 'rejected', 'This was recorded in a car', 'Caleb');
```

The athlete's day is re-scored immediately and the points change through new ledger rows. A decision can be
reversed by deciding again (the latest one wins). `review_workout` also works on a workout that was accepted
automatically, for example after a report from a squad. Nothing notifies you when a workout is flagged, so
check the Workouts tab regularly once scoring is on.

## Reviewing reported chat messages

Members can report a squad-chat message (once each). Moderators get a push; review it on the moderation page,
or in the environment's SQL editor:

```sql
-- 1. What is waiting:
select * from public.chat_reports_awaiting_review;

-- 2. Remove a message for everyone (keeps a "Message deleted" placeholder), then close its reports:
update public.squad_messages set body = null, workout = case when kind = 'workout' then '{}'::jsonb end,
  workout_session_id = null, deleted_at = now() where id = '<message_id>';
update public.squad_message_reports set resolved_at = now() where message_id = '<message_id>';
```

A captain can also delete any message in their own squad from the app.

## City list

Cities come from GeoNames (`cities15000`, licensed CC BY 4.0), loaded by the `*_cities.sql` migration. The
licence requires credit: show "City data © GeoNames (geonames.org), CC BY 4.0" somewhere users can find it (an
About or Settings screen, and the marketing site footer) **before release**. To refresh the list later, run
`scripts/build-cities-seed.py` on a new download and ship the difference as a new migration (never edit the
merged one). Profiles and squads created before the list existed keep their old typed city as a label but have
no `city_id`, so they do not appear in city or country standings until a city is chosen.

## Password reset email

The app resets passwords with a 6-digit code (Sign in > Forgot password?), so it never depends on an email link
opening the app. The reset email must therefore contain the code. Locally this comes from
`supabase/templates/recovery.html` (wired up in `supabase/config.toml`). On **staging and production**, set it once
in the dashboard: Authentication → **Emails** → **Reset password**:

- Subject: `Your Squad Six code`
- Body: the contents of `supabase/templates/recovery.html` (the important part is `{{ .Token }}`, the code).

**Before launch: send email through your own SMTP provider.** Supabase's built-in sender is meant for testing:
it sends only a few emails an hour and may only deliver to your project team's addresses. Sign-up confirmations
and password resets for real people need a provider (for example Resend, Postmark or Amazon SES), set under
Authentication → Emails → SMTP settings on the production project.

## Reviewing reported Social posts

Posts and comments reported by three different people are hidden from everyone but their author until you
review them. In the Supabase SQL editor (production project):

```sql
select * from public.social_reports_awaiting_review order by reported_at;
-- Keep it (show it again):
update public.social_posts set hidden_at = null where id = '<post_id>';
update public.social_comments set hidden_at = null where id = '<comment_id>';
-- Then mark its reports reviewed either way:
update public.social_reports set reviewed_at = now() where post_id = '<post_id>' or comment_id = '<comment_id>';
```

To remove a post for good (for its author too, with its photo or video), use **Remove for everyone** on the
moderation page.

## Push notifications

Pushes are sent by the database (no extra service): events queue rows in `notification_outbox`, and a pg_cron
job posts due ones every minute to Expo's push service, which relays them to Apple. Two one-time steps:

1. **Apple push key (once, for the app).** The first build after this change asks whether to set up push
   notifications; answer yes and sign in with your Apple ID, and EAS creates and stores the APNs key. To do it
   without building: `cd apps/mobile && npx eas-cli@latest credentials` → iOS → testflight/production →
   Push Notifications: set up. There is nothing to put in the repo.
2. **Switch sending on per environment** (it is off everywhere by default, so local and test databases never
   send). In the Supabase SQL editor of staging (and production when it's released):

   ```sql
   update public.push_config set enabled = true;
   ```

To check it: `select kind, title, send_after, sent_at, error from public.notification_outbox order by created_at
desc limit 20;` (`error = 'delivered_to_expo'` means Expo accepted it; `no_device` means the person has no
phone registered yet: they need a build with push and to allow notifications). To stop all pushes at once:
`update public.push_config set enabled = false;`

## Exercise videos

The app plays our own small copies of the wger.de exercise clips from the public `exercise-videos` bucket,
and falls back to the originals on wger.de when a copy is missing, so nothing breaks before this is done.
The copies have to be uploaded once to each Supabase project, after the `exercise_videos` migration has
reached it:

| Project | When the bucket exists |
|---|---|
| `wrench-staging` | after the `qa → staging` PR merges and the staging deploy finishes |
| `wrench-prod` | after the `staging → main` PR merges and you approve the production deploy |

`qa` has no database of its own (it only runs CI), so there is nothing to upload for it.

**1. Make the copies on your Mac (once).** From the repo root, on any branch that has this script:

```bash
node scripts/exercise-videos/sync.mjs --encode
```

It downloads the 39 originals from wger.de (about 330 MB) and shrinks them with macOS's built-in
`avconvert` into a temporary folder (about 55 MB). It takes a few minutes. It also rewrites `videos.json`
with the sizes; another Mac can come out a few kilobytes different, which doesn't matter, so discard that
change (`git checkout apps/mobile/src/features/strength/videos.json`).

**2. Get the project's URL and secret key** (Supabase dashboard → the project → **Project Settings**):

- **URL:** **Data API** → *Project URL*, like `https://abcdefghijkl.supabase.co`.
- **Secret key:** **API Keys** → *Secret keys*. Reveal and copy one (it starts with `sb_secret_`). Better:
  click **Add new secret key**, name it `exercise-videos-upload`, use it, and delete it in step 5. The secret
  key bypasses every access rule, so it never goes in the repo, in an `EXPO_PUBLIC_*` value, in chat or in a
  file.

**3. Upload**, typing the key at a hidden prompt so it doesn't land in your shell history:

```bash
read -rs SUPABASE_SECRET_KEY && export SUPABASE_SECRET_KEY   # paste the key, press Enter (nothing shows)
SUPABASE_URL=https://abcdefghijkl.supabase.co node scripts/exercise-videos/sync.mjs --upload
unset SUPABASE_SECRET_KEY
```

It prints the project's host first; check it's the one you meant. Each clip then prints `uploaded`. It is safe
to run again (files are replaced). A `Bucket not found` error means the migration hasn't reached that project
yet: wait for the deploy.

**4. Check it worked:** open
`https://abcdefghijkl.supabase.co/storage/v1/object/public/exercise-videos/bench_press.v1.mp4` in a browser.
The clip should play. Storage → `exercise-videos` in the dashboard should list 39 files.

**5. Delete the temporary key** if you made one (API Keys → the key's menu → Delete).

When the encoding changes, or an exercise gets a different clip, bump `VIDEO_VERSION` in
`apps/mobile/src/features/strength/videos.ts`, run `--encode`, commit `videos.json`, and upload to both projects
again. A clip that is added, or moved to another exercise, has a new file name: encode and upload again, no bump
(until then the app plays that one from wger.de). The last such change was on 2026-12-25: the Romanian deadlift clip
shows dumbbells, so it moved to `db_romanian_deadlift`.

## TestFlight builds

TestFlight builds are store-signed builds of the iPhone app that testers install from Apple's TestFlight app.
Since 2026-12-08 there are **two apps**, so the same phone can have both (plus a third, the development build):

| App (home screen) | Bundle ID | Data | Built from | Command (repo root, your own terminal) |
|---|---|---|---|---|
| **Squad Six** | `com.squadsix.app.prod` | production | GitHub's `main` | `git checkout main && git pull && pnpm build:testflight:production --auto-submit` |
| **S6 Staging** (STAGING band on the icon) | `com.squadsix.app` | staging | GitHub's `staging` | `git checkout staging && git pull && pnpm build:testflight --auto-submit` |
| S6 Dev (DEV band) | `com.squadsix.app.dev` | `.env.local` | your folder, via Metro | `cd apps/mobile && npx eas-cli@latest build --profile development --platform ios` |

Caleb chose (2026-12-08) to keep the TestFlight app testers already had (`com.squadsix.app`) as the staging
app and give production a new App Store Connect app. Apple app names are unique across the store and the
existing record holds "Squad Six": rename that record (App Store Connect → the app → App Information → Name,
e.g. "Squad Six Staging") before creating the production app, or give the production app another store name.
The name on the home screen comes from `app.config.ts` either way. The production bundle ID is permanent once
the app is on the App Store.

How it works: `apps/mobile/app.config.ts` reads `EXPO_PUBLIC_APP_VARIANT`, which each profile in `eas.json` sets,
and gives each variant its own name, bundle ID, icon and URL scheme (`squadsix`, `squadsix-staging`,
`squadsix-dev`, so invite links open the app they were shared from). Profiles: `production` (production data,
EAS **production** environment), `testflight` (staging data, EAS **preview** environment), `development`.
Each EAS environment holds `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and
`EXPO_PUBLIC_WEBSITE_URL` for its data, all plain text because they ship inside the app anyway (check with
`npx eas-cli@latest env:list production`). A store build bundles the code on EAS's servers, where `.env.local`
never goes.

**First build of each new bundle ID** (once): EAS asks to sign in to Apple, registers the bundle ID, creates its
provisioning profile and, with `--auto-submit`, the app in App Store Connect; answer yes to push notifications.
Then, for sign-in to work in that app:
- **Sign in with Apple:** in the Supabase dashboard of the project it talks to → Authentication → Providers →
  Apple → **Client IDs**, add the bundle ID (`com.squadsix.app` on staging, already there; `com.squadsix.app.prod`
  on production), comma-separated with any already there.
- **Sign in with Google:** Google ties an iOS OAuth client to one bundle ID. The existing client is for
  `com.squadsix.app`, so staging works as before. For production, create an iOS client for
  `com.squadsix.app.prod` in Google Cloud, add its ID to the production project's Google provider (Client IDs),
  and set it in the EAS **production** environment as `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` (app.config.ts and the
  app both read it). Until then Google sign-in refuses in Squad Six; email and Apple work.

`scripts/build-testflight.sh` refuses to start if your copy isn't on the right branch, has uncommitted or new
files, or isn't exactly at GitHub's copy, and prints the commit it builds. EAS uploads whatever is in your
folder, not what is on GitHub, so an un-pulled copy silently builds an old app (builds 9–11 on 2026-12-01 came
from the #92 merge while #95–#104 were already merged). To see which commit an existing build came from:
`npx eas-cli@latest build:list --limit 5` (the "Commit" line).

After Apple finishes processing (usually 10–30 minutes), add yourself as an **internal tester** in App Store
Connect → TestFlight. Internal testing needs no review. External testers need a short beta review, and Apple
asks what the app does with Health data and for the privacy policy URL.

## Testing on staging

Staging is the online copy of the whole system, with its own database, used with test accounts before
production. To use it after a promotion:

1. **Promote**: merge the `dev → qa` PR, then the `qa → staging` PR. The deploy applies every new migration to the
   staging database (dry run first, then apply; it never resets) and deploys the web app.
2. **Dashboard settings** (once): follow [Supabase dashboard setup](mobile-setup.md#supabase-dashboard-setup-staging-and-production)
   for the staging project (passwords, email confirmation, redirect URLs, Apple and Google sign-in).
3. **Mark the database as staging** (once), in the staging SQL editor:
   ```sql
   insert into public.deployment_environment (name) values ('staging');
   ```
   Never run this on production. On production, run `insert ... values ('production')` instead.
4. **Load the demo data** (optional, repeatable): paste `supabase/demo/staging-demo.sql` into the staging SQL editor
   and run it. It refuses to run unless step 3 was done. It switches scoring on for staging and adds 8 demo squads
   and 40 demo athletes, 8 weeks of workouts up to today, this week's challenges, squad chat with shared workouts
   and reactions, a planned home-city move and one athlete hidden from rankings (details at the top of the file).
   Everything is labelled "Demo", the demo accounts cannot sign in, and every point comes from the real scoring
   engine. Run it again any day to top the workouts up to today.
   Version 4 (2026-12-10) also gives the demo gym sets the app's exercise names and weights (exercise history and
   progress charts), and, with a presenter, two direct-message conversations with squadmates (one unread). The
   messages part needs the direct-messages migration, so promote it first; without it that part is skipped. A run
   leaves no push notifications behind: the backdated scoring, challenge, chat and message activity would
   otherwise queue hundreds, a few of them to the presenter's phone.

   **Presenter account** (for presenting the app): in the app pointed at staging, sign up with an email you
   control (name it so it reads as demo, e.g. "Caleb (demo)"), finish onboarding, and do not join a squad. Put
   that email on the `insert into demo_settings` line near the top of the script, then run it. The presenter
   becomes captain of "Demo · Summit Crew" with 8 weeks of training, a goal streak, a high place in Saint George,
   unread chat and someone waiting to join. Today is left open, so finishing a workout live paints today's mark.

   **Demo photos** (version 3: profile pictures of 9 demo athletes, photos on their Social posts; CC0 stock in
   `supabase/demo/media`): upload them to staging once, the same way as the exercise videos:
   `SUPABASE_URL=https://<staging>.supabase.co SUPABASE_SECRET_KEY=<staging secret key> node scripts/demo-media/upload.mjs`
   (it refuses the production project). Until then demo avatars show initials and photo posts an empty frame.

   **Remove it all**: `supabase/demo/staging-demo-remove.sql` deletes the demo athletes, the "Demo · ..." squads and
   their chat, the seed's workouts and the points awarded for them. The presenter account is kept (out of the
   squad, its demo workouts and points removed). It refuses to run outside staging or local.
5. **Point the app at staging**: in `apps/mobile/.env.local`, set `EXPO_PUBLIC_SUPABASE_URL` and
   `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the staging project's values (publishable key only, never the secret
   key), restart Metro, sign up, choose a city, and start a squad or a workout.

The same demo script works on a local database after
`insert into public.deployment_environment (name) values ('local');`.
