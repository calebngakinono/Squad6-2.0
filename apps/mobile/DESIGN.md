---
name: Squad Six
description: The Track, floodlit. Graphite night ground, a floodlit black field for identity moments, chalk lane lines, condensed caps, brand teal for the action and for "you".
colors:
  night: "#111112"
  surface: "#1A1A1C"
  surface-raised: "#222225"
  chalk: "#ECEAE6"
  stone: "#A9A7A2"
  paper: "#F3F0EB"
  ink: "#28241F"
  ink-bar: "#1A1917"
  floodlit: "#08080A"
  floodlit-well: "#141417"
  chalk-on-floodlit: "#E6E4E0"
  floodlit-muted: "#A7A5A0"
  teal: "#2EE6C5"
  teal-deep: "#00715E"
typography:
  timer:
    fontFamily: "Barlow Condensed"
    fontSize: "80px"
    fontWeight: 700
    lineHeight: "84px"
  display:
    fontFamily: "Barlow Condensed"
    fontSize: "48px"
    fontWeight: 800
    lineHeight: "50px"
  sign:
    fontFamily: "Barlow Condensed"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: "36px"
    textTransform: "uppercase"
  title:
    fontFamily: "Barlow Condensed"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: "34px"
  heading:
    fontFamily: "Barlow Condensed"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: "22px"
    letterSpacing: "0.8px"
    textTransform: "uppercase"
  action:
    fontFamily: "Barlow Condensed"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: "24px"
    textTransform: "uppercase"
  body:
    fontFamily: "Figtree"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: "24px"
rounded:
  field: "12px"
  bar: "12px"
  tile: "14px"
  card: "16px"
  sheet: "28px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.chalk}"
    textColor: "{colors.night}"
    rounded: "{rounded.bar}"
    height: "56px"
  button-secondary:
    backgroundColor: "{colors.accentSoft}"
    textColor: "{colors.accentText}"
    rounded: "{rounded.bar}"
    height: "56px"
  list-group:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    border: "hairlines between rows (ruled lanes only for the live workout's steps)"
---

# Squad Six mobile design system: The Track

## Overview

**North star: Squad Six is a running track.** Your season is a lap of the oval, your squad's week is six
numbered lanes racing to a goal line, and the one thing to press is a chalk-white bar like the line paint on a
track. Lane lines, condensed capitals and big figures do the work that rounded cards used to.

Chosen on 2026-12-09 (Caleb asked for an ambitious redesign "with premium athletic-brand confidence" and
delegated the choice of direction). Three directions were sketched: a games identity programme (light ground,
colour bands), a race bib (the season as your number), and the track. The track won because it is the only one
where the product's own structure (six people, a weekly goal, a season) *is* the picture: lanes are squad
members, the goal line is the weekly goal, the oval is the season. It replaced "Carbon & Volt" (2026-12-08). Home v2 (2026-12-09) dropped the
oval from Home: a lap nobody could read is not a quantity, so Home shows points and the gap to the next athlete.
Every value lives in `src/theme/tokens.ts`, so a Figma designer can keep role names and change values.

**Floodlit, not tartan (2026-12-09).** The first version put identity moments on the red of a running track's
surface (tartan). Caleb found the red cheap rather than premium, so the same day it became a floodlit stadium
at night: deeper black than the everyday dark ground, chalk lines, one accent only for you. Big moments now stand out
by scale, light and motion, not by colour. There is no red anywhere in the system except errors.

**Brand teal replaces volt (2026-12-09, Home v2).** Caleb set the brand accent to #2EE6C5. It takes volt's
job unchanged: it marks **you** (your points, your week, your teammates' "trained" rings) and nothing else.
In light mode text and fills use the deeper #00715E so they pass contrast on paper. Success moved to a
plain green so teal never means "OK".

**Where the floodlit field goes.** It is for identity moments only: onboarding, sign-in, Home's header (the
today's workout panel), a
finished workout's result and the standings podium. Profile headers (athlete, squad, your own) left the field on
2026-12-10: in light mode a black block on paper read as a mistake, so they sit on the screen's own ground. A screen opts in by wrapping in `<Field>` (from
`src/theme/theme.tsx`); every themed component inside switches to the `field` palette on its own. Dense reading
(chat, food logging, settings, long lists) stays on the everyday ground, because a tester found strong colour and
glare tiring (2026-12-08).

## Colors

Three palettes with the same roles: `dark` (default), `light`, and `field` (floodlit black, the same in both
appearances). The app follows the phone unless the person picks Light or Dark in Settings > Appearance. Read
colours with `useTheme().color`; never hard-code one outside `tokens.ts` (Home's track pieces read them through
`useInk()` in `features/home/track.tsx`, so they draw right on the floodlit header and on the ground below).

| Role | Light | Dark | Field (floodlit) | Use |
|---|---|---|---|---|
| `background` | paper #F3F0EB | graphite #111112 | floodlit #08080A | Screen ground. The field is a step deeper than the dark ground, so a big moment sits further back under the lights. |
| `surface` / `surfaceRaised` | white / white | #1A1A1C / #222225 | #141417 / #1C1C20 | Inputs, wells, the occasional block / sheets. |
| `text` / `textMuted` | ink #28241F / #4A443E | chalk #ECEAE6 / #C2BFB9 | #E6E4E0 / #C0BDB7 | Reading / secondary text. Chalk, never pure white: reading text stays at or under 16:1. |
| `accent` / `onAccent` | teal #2EE6C5 / ink #0B1A17 | teal #2EE6C5 / #07140F | teal / #07140F | **The action fill**: primary buttons and bars, checkmarks, switches. Progress fills, the segment underline and thin lines use `accentText` (deep teal on paper) so they show on the pale track. Brand teal with ink lettering in every appearance (2026-12-10, Caleb: one brand colour on every screen, Social included; it was a black or chalk bar). |
| `accentText` / `accentSoft` | teal #00715E / #DDF5EF | teal #2EE6C5 / #0F2420 | teal #2EE6C5 / #0A1E1A | **You**: your lane, your rows, your numbers, your name on your posts; season points; avatars (soft teal disc, teal initials, never the solid action teal). |
| `board` / `onBoard` / `boardTrack` / `boardFill` | #121214, #ECEAE6, #3A3A3F, teal | #1E1E21, the same | #141417, chalk, #2B2B30, teal | The board (week board, totals, the oval's infield): a floodlit black block in every appearance. |
| `border` / `borderStrong` | #DDD6CD / #7C7269 | #2A2A2E / #7A7880 | #2B2B30 / #8C8A92 | Hairline lanes between rows / the 2pt lane lines that open and close a list, and control outlines. On the field Home's lane lines are chalk paint. |
| `success`, `warning`, `danger` | #00785A, #8A5A00, #B3261E | #34D3A0, #F5B94A, #FF7A6E | #7FE3B8, #F5C96A, #FF8A7A | Status only, always with words. |

**Links** are text you tap that goes somewhere: `T tone="link"` and the `ghost` button, in body colour,
underlined. Header buttons ("Finish", "Cancel", "Settings") are plain `text`. Teal is never a link colour.

`src/theme/tokens.test.ts` checks every text pairing at 4.5:1 and every control and fill at 3:1 in all three
palettes, and caps reading text at 16:1 (no glare), so a palette change that breaks either fails `pnpm test`.

**App icon and splash**: S6 in a five-sixths ring on carbon. The ring (and the staging banner, Android foreground
and notification colour) turned teal #2EE6C5 on 2026-12-10, matching the action colour; it was volt before.

## Typography

Two families, loaded at runtime in `app/_layout.tsx`: **Barlow Condensed** (`display`) for figures, titles,
headings and actions, and **Figtree** (`text`) for everything people read. Hierarchy comes from scale contrast:
one big figure per screen beats several medium ones. Always go through `T` or `useTheme().text(variant)`.
Numbers use tabular figures. Everything follows the iOS text size (big figures stop growing at a cap) and the
phone's **Bold Text** setting.

| Variant | Face | Size / line | Weight | Use |
|---|---|---|---|---|
| `timer` | Barlow Condensed | 80 / 84 | 700 | The live workout timer (screens may scale it up). |
| `display` | Barlow Condensed | 48 / 50 | 800 | One hero figure per screen. |
| `sign` | Barlow Condensed | 34 / 36 | 800, caps | A squad's or athlete's name in a header. |
| `title` | Barlow Condensed | 32 / 34 | 800 | Screen titles and onboarding questions (sentence case, so questions stay readable). |
| `heading` | Barlow Condensed | 22 / 26 | 800, sentence case | Section headings (`SectionHeader`), native header titles, segment labels. (Spaced caps until 2026-12-10.) |
| `action` | Barlow Condensed | 20 / 24 | 800, caps | Text in action bars (primary and destructive buttons). Secondary buttons use `button`, sentence case. |
| `metric` | Barlow Condensed | 26 / 30 | 700 | Numbers in a row of stats, figures on rows. |
| `headline` | Figtree | 17 / 22 | 700 | Card and row titles that hold content (names, foods): not caps. |
| `body`, `label`, `button`, `small`, `caption` | Figtree | 17, 15, 16, 15, 13 | 400–700 | Reading text, labels, text links, helper lines, sources. 13pt is the smallest size. |

Content people wrote (squad names in lists, foods, posts) is never forced into capitals except in `sign`
headers. No eyebrow labels above headings.

**Words.** Say it once, short. No intro sentence that repeats what the screen shows; one line of help at most
where a choice has a real consequence (points, privacy). Facts about where numbers come from always stay.

## Photography

Real photographs (CC0, `assets/images/photos`, sources in `PHOTO_CREDITS.md`, `theme/photos.ts`) bring the
sport in, used sparingly: the "Train with a squad" card on Home and the Squad
tab's empty state (runners on a park road), and the first-post empty state in Social (two runners on a bridge).
`Photo` draws a rounded photo with optional words on a scrim; `Scrim` keeps white text readable on any photo in
both appearances. Never put photos behind numbers, in lists, or as decoration in the middle of a task.

## Layout

- Spacing: 4-point scale (`space`: xxs 2, xs 4, sm 8, md 16, lg 24, xl 32, xxl 48, xxxl 64). `layout.gutter`
  20 at the screen edges, `layout.sectionGap` 24 between blocks, `layout.cardPadding` 20.
- One thumb: the screen's main action sits in the `Screen` footer (no divider line; the glowing button floats).
  Everything tappable is at least 48pt.
- Nothing has a fixed height that clips larger text; use `minHeight`. Initials in fixed circles stop
  growing at 1.3x.

### Patterns

- **Screen layout:** every screen is a `Screen` → optional title → blocks separated by `layout.sectionGap`
  → main action in `footer`. A section is a `SectionHeader` plus its content, `layout.headingGap` apart.
- **Lists:** wrap `ListRow`s in a `ListGroup`: no box, a 2pt lane line above and below, hairline lanes
  between rows, rows reaching a little past the gutter so a pressed or "you" row has room. A row wrapper component must pass ListGroup's
  `inset` and `divider` props through to `ListRow`. Point totals pass `figure`; text values stay `label`.
- **Tab bar:** the native iOS tab bar (Liquid Glass, floating), chalk/ink tint (teal is for "you"), Figtree labels, SF Symbols: Home ·
  Squad · Standings · Nutrition · Social (2026-12-08: Nutrition replaced Challenges, which moved into Squad;
  2026-12-01: Social replaced Me). My profile opens from my avatar on
  Home, over the tabs with a back button. Full-screen tasks and short detours open over the tabs from the root Stack.
- **The week rings** (`features/goals/week-strip.tsx`), top of Home: a `board` card with the accent glow, in
  two tappable areas. Mine: a big ring (days this week over my goal, numbers inside) beside my goal line; it
  opens Me, or, with no goal yet, shows "Set a weekly goal ›" and opens Settings. The squad's: under a
  hairline, a small ring per teammate with initials inside (accent once their goal is reached, sage until
  then), dashed rings for open seats, and how many teammates trained; it opens the Squad tab. Rings sweep
  in, mine first. `ringShare` (days over goal, or over 7 without one) sets how full a ring is. No warning
  colours.
- **Home** (v2, 2026-12-09; contract in `.impeccable/surfaces/src-app-tabs-index-tsx.md`) is ordered by what
  matters, and sizes follow that order. A top line: a short athlete line that changes daily (`features/home/daily-line.ts`, written for
  Squad Six, never credited to a real person; Caleb, 2026-12-10, after "Two down." read as unclear), "Week 49 · Wed, Dec 9" under it, my avatar (opens Profile). → **Today** (`TodayPanel` in
  `features/home/home-parts.tsx`, the only floodlit block): the workout to do now as a 40pt title ("PULL
  DAY"), where it comes from ("Session 2 of 6 · Build muscle", from `useGymToday` in
  `features/strength/today.ts`, the same source as the Gym screen), the first four exercises with their targets,
  "and N more · sets · min", the white action bar ("START PULL DAY →"), and one row of links (Change · Gym
  options · Other workout). An open workout shows "Back to workout"; a finished one "View finished workout";
  without a gym plan it repeats the last activity. → workouts to import, if any → **This week** (`MyWeek`:
  one teal segment per goal day, "2 of 4 days", the streak) → **2026 season** (`SeasonPoints`: my points large
  in teal, and the gap to the next athlete above me, "117 points to pass Demo, #6"; opens Standings) → a ruled
  row of three centred figures (`Figures`: Your rank / Squad rank / Workouts, each with its place or context;
  a dash and a reason when there is none) → **the squad, compact** (`SquadGlance`: name, avatars ringed in teal
  if they trained this week, "4 of 6 trained", the latest teammate workout with its points, and a one-line
  join request with Review). Detail (lanes, the full feed, requests) lives on the Squad tab. Without a squad:
  the "Train with a squad" photo card and my recent workouts. At accessibility text sizes the figures,
  exercise rows, links and squad glance stack instead of truncating (`fontScale >= 1.35`).
- **Squad tab** (2026-12-08; v2 2026-12-10): a `Segmented` row under the title switches **Activity · Challenges ·
  Athletes**; the squad chat is the header's right button (bubble icon, accent unread count on it), one tap
  from any segment. Activity is about training: a join request is one teal row for the captain
  (`RequestsRow`, "Rafa M. wants to join", opens Athletes) → invite while short of members → This week as
  compact lanes (`SquadLanes`: avatar, name with "2 of 4 days" beside it, one segment per goal day filling
  in, dashed open seats; mine in teal; **no lane numbers**, which read as places: Standings ranks) → Recent
  workouts as one `ListGroup` of rows (avatar, "name · activity", "day · minutes", points or outcome).
  Challenges: the medal ladder below, with a pinned Join only while there's one to join this week. Athletes:
  join requests in full (no Approve while the squad is full) → the squad photo in one row with its home city
  and "6 of 6 athletes" (the name is the screen title) → the roster with avatars, captain first → home city
  and invite code at row size (no Share while full) → leave. **Without a squad** the
  segments are **Challenges · Find a squad** and it opens on Challenges, so the weekly Bronze, Silver and Gold
  tiers stay one tap from the tab bar for solo athletes; Squad week explains it needs a squad.
  `/squad?view=challenges` opens a segment directly.
- **Nutrition tab** (2026-12-08): private food diary. A seven-day strip (today last, a dot on days with
  meals) → the graphite board with calories **left** in `display` (or "over the target", never a negative
  and never red; with no target, calories eaten and "Set a daily target") and a thick accent bar → protein,
  carbs and fat as three thin bars → photo estimates in progress as cards (thumbnail, "Looking at your
  meal…", then "3 foods found. Check the portions") → the day's meals as one `ListGroup`. One footer button,
  **Log food**; targets behind the header's target icon. Any estimate shows "≈" and a caption says how
  rough estimates are.
- **Nutrition: first visit** (2026-12-08): with no targets yet the tab shows a welcome instead of the diary:
  three nested accent rings sweeping in → "Your daily target, in a minute" in `display` → three check lines →
  **Get started** and "Skip for now". Get started opens `nutrition-setup`, one question per screen in the
  onboarding style (goal, formula sex, age, height, weight, activity): one-tap answers move on by
  themselves, and numbers use the `Ruler` (big accent value over snapping marks, an accent needle, a selection
  haptic per mark; cm/ft and kg/lb pills). It ends on the reveal: a ring fills while the three steps of
  the real calculation fade in, then the target counts up on the graphite board and three macro rings
  sweep in one after another, with the explanation and the "not medical advice" caption.
- **Fuel card** (under today's meals): "Fuel", "3 of 5 days this week · 240 XP this season", five short bars
  that fill in turn with "+10" under each counted day, today's hint ("One more meal, 2 or more hours after
  your first…"), and an info button with the rules. Personal only; never shown to the squad.
- **Motion on the Nutrition tab:** blocks rise in with `Enter`, the calories-left number counts, and every
  bar glides to its value on the settle spring (macro bars staggered). All of it is skipped under Reduce
  Motion.
- **Extras on the Nutrition tab** (optional, off by default; Daily targets → Also show): a Water card under
  the macros (glasses with − / +, a bar toward the target) and a Weight row. Always: a "This week" row (days
  logged) leading to the week screen. Meals in the diary show their photo as a 44 pt thumbnail, or a plate
  icon on a sunken tile.
- **This week**: seven bars (today in accent, other days accentSoft, unlogged days a short track) under a
  dashed target line labelled once; three stat tiles (days logged, average calories, average protein); the
  days as a list, which is also the readable table for screen readers.
- **Weight**: kg/lb pills → the `Ruler` (±25 kg around the last entry) → a card with the 7-day average and
  the change since 4 weeks ago in neutral text (never red or green), a 90-day line with the latest point
  filled, and the "the average says more" caption → recent entries (tap to delete).
- **Read a label** (sheet): a document-scanner icon and "The nutrition panel, flat and close"; the values
  open in Enter the numbers with an info notice to check them against the pack.
- **Fix in words** (meal check, only with estimated foods): "Something off? Say what to change" field; the
  button appears once something is typed.
- **Log food** (sheet): search at the top (USDA foods) → one graphite **Scan a meal** row with an accent camera
  disc (camera in two taps from the tab) → the other ways as `ListRow`s with icons (Choose a photo, Scan a
  barcode, Describe it, Read a label, Enter the numbers) → Saved meals → Logged lately. Not a grid of equal cards.
- **Check your meal** (sheet): photo → a warning `Notice` counting foods that need a look → "Worth checking"
  questions (oil, sauce, sugar) → name and meal (`Segmented`) → one surface card per food: name and kcal,
  where the numbers came from (`caption`; "Unsure" `Badge` on low confidence), macros, − grams + stepper and
  common portions as chips, "Wrong food?" and "Remove" → Add a food → graphite total. A food without a
  reference match shows "No numbers yet" with Find it / Enter numbers; the app never fills them in.
- **Profile** (`app/profile.tsx`, the former Me tab, opened from my avatar on Home and the week board) is my history (Strava profile): big accent avatar, name and city → **Your season** as a tile grid
  (`SeasonCard`: Points, Workouts, Goal streak with the best, Next up, and a wide Last 12 weeks tile with the
  bar chart; numbers count up) → Activities.
- **Social** (2026-12-01): the community beyond the squad, open with or without one. A `Segmented` For you /
  Your city, then a pill-shaped "Share a win, a photo or a video" prompt with my avatar (and a compose icon in
  the header). For you lists posts from people and squads I follow first, newest first, then a **Trending**
  `SectionHeader` and the week's most-liked and most-commented posts (with a sunken "Follow people and squads
  you like" card when I follow nobody yet). Your city loads only when opened. Each post is a raised `Card`:
  avatar, name, "city · 3h", a "Squad only" `Badge` when it is, ⋯ (delete mine; unfollow, report or block
  others), up to six lines of text ("More"), then the media at its own shape between 4:5 and 16:9 with a 20pt
  radius: photos open full screen and double-tap to like (a white heart pops and fades); videos show their
  poster with a play disc and the length, and only load when tapped. A shared workout sits on the week
  board's deep accent (activity, minutes, distance only if the athlete chose it, "Counted workout", and "+214"
  points in `metric` accent); a challenge tier gets the podium's metal disc for its tier. Under it, Like (the
  heart pops and turns accent) and Comment counts. The post screen adds comments as bubbles beside small
  avatars and a comment box pinned at the bottom. Profiles and squad pages: avatar or name in `title`, city
  and joined date, the squad as an accent `Badge` (only when they appear in the rankings), season points as
  one large figure between lane lines with "points this 2026 season" beside it (`SeasonFigure`; only when
  ranked), then the social counts as one line of text, "1,284 posts · 23.4K followers · 987 following" or
  "6 of 6 athletes · 12 followers" (`SocialCounts`: each count bold, its word muted, each wraps whole, so no
  label ever breaks; 2026-12-10, replacing four squeezed columns), Follow / Following, then their posts. Standings rows open
  these pages. The composer: a caption field, Photo or video / Camera tiles, Everyone / My squad when in one,
  and a line saying what others will see; workout shares show the board preview and "Include the distance".
- **Standings** (v2, 2026-12-10): first a **your place** card (`accentSoft`, mint on paper and deep teal on
  dark): my rank in big teal `display`, my squad (or me) and the area, my points, and one line to chase, "N pts
  to pass X for #2", or "Leading X by N pts" when first. Then the top three stand on a `Podium` on the
  screen's own ground (no black panel in light mode; names in plain `label` over up to two lines, never cut
  to "DEMO · RED R…") whose steps are brushed gold, silver
  and bronze (`medal` tokens: a muted vertical gradient, a faint diagonal sheen, a light top edge, a soft glow
  in the metal's colour, dark ink for the rank; avatars ringed in the same metal)
  once there are three to show; the list carries on below ("The rest"). Rows keep one line under the name: the
  size ("6 athletes"), plus the city only when the board spans more than one city. Unranked squads show how
  close they are ("3/4") where the rank would be, and "1 more athlete to be ranked".
- **Challenges** (medal ladder, 2026-12-02; refined 2026-12-10): the week on top, not in a card ("4 days left"
  in `title`, this week's challenge points in `metric` against the 250 cap, a bar). Weekly tiers: Bronze, Silver
  and Gold as medals in the podium's metals on one track that fills teal up to the level reached; before a
  medal is won it is an empty disc outlined in its own metal, so the three can be told apart. Each has its
  short goal and points; once joined, a teal bar (my progress) toward the next workout level and one per
  distance goal. Squad week: one seat per member when the week started, teal with a tick once they've done
  their part (counts only; the server doesn't say who), "2 of 3 needed". The footer carries one primary Join,
  and **only to join this week**; signing up for next week is a small underlined "Sign up for next week" link
  inside its challenge, next to "How it works" (a pinned "Join … next week" outshouted a week already under
  way). One source note at the bottom: scoring counts workouts, distance from phone GPS or Apple Health.
- **Gym** (2026-12-02; renamed from Strength and refined 2026-12-07; the activity value stays `strength`): the
  first time, the Gym tile opens a short setup in the onboarding's style (`OnboardingHeader` back + progress,
  `StepHeading`, one `Choice` per answer, Continue pinned): What can you train with? · How much have you lifted? ·
  Want a weekly plan? Yes → What's your goal? (Build muscle / Get stronger / Stay fit / Tone and endurance, each
  with a one-line detail) · How many days a week? (`NumberKeys`, 2–6) · Your plan (numbered sessions, Save plan).
  No → What do you want to hit today? (focuses grouped, "Pick my own exercises" in the footer). **Pacing:** the
  three short either/or questions move on by themselves 420 ms after the check lands (`AUTO_ADVANCE`,
  `ADVANCE_DELAY_MS`); the goal, days and focus wait for Continue. The progress total counts the longer route until
  the plan question is answered, so it never runs backwards. The leaving question fades out towards where it came
  from (150 ms, ease-out) while the next lands on a soft spring 90 ms later. Going back keeps every answer.
  Finishing lands on the ready screen (blocks rise in with `Enter`), never a screen further in. The ready screen
  (no timer yet): a raised card with today's session ("Day 2 of 3 · Build muscle", "Your usual" or "Today's pick",
  its name in `title`, totals, each exercise with "3 × 8–12 reps", See or change, and "Back to day 2 of your plan"
  after Train something else), Your plan, then Or: Repeat last workout, saved routines, Train something else
  (asks just the focus, shown on this screen), Pick exercises, Just start. Start {session} is pinned; a ghost
  Change setup reruns the questions. The plan screen: one `ExerciseCard` per exercise (name, target, last time, a
  set table), a how-to button (play icon with a clip, info icon without), ⋯ (How to do it, Swap, Move, Remove),
  Add exercise, Save as routine, Start workout pinned.
  **While recording** the gym screen is built for the thumb: a compact bar at the top (time in `display`, the
  save state, a Pause pill), Finish as text in the header's right corner, and a dock in the footer
  (`GymDock`): the rest countdown after each set (`metric` time, −15 / +15 / Skip pills, a progress bar; a
  success haptic when it is up and a local "Rest's up" notification on a locked phone), then the next set
  (exercise, "Set 2 of 3", its numbers in `headline`) and the primary **Log set** (the same as ticking the set on
  its card). Paused, the dock is Resume; with every set done, Finish workout. The exercise the next set belongs to
  has a 2pt accent outline; finished exercises fold into one row (accent check disc, "3 sets · 70 kg × 5", tap to
  open). A set that beats the person's history shows "PB" in its set column and an accent `Badge` ("Heaviest
  yet", "Best set yet", "Most reps yet", "Longest hold yet") on the card, one per exercise, never on a first log.
  The exercise picker is a modal: search, muscle pills, Create your own (remembered), Good swaps, Your exercises,
  library; tapping a row adds it, the info button on the right previews it.
  **Reorder** (modal, from the plan, the live workout or ⋯): equal-height rows (number, name, sets) with a
  drag handle (three lines) on the right; the dragged row lifts (raised surface, 2pt accent outline, 1.03 scale)
  and the others spring aside; the order saves on release; VoiceOver gets Move up / Move down. Each exercise
  on the ready card shows "Last time 60 kg × 8" under its name. **Exercise library** (ready screen → Or) is
  the picker without adding: rows open the exercise screen.
  **Past gym workouts** list each exercise with its sets and top set, "Entered by you (manual)", and Do this
  workout again.
- **Exercise screen** (`app/exercise.tsx`, modal, 2026-12-07; replaces the video page): the demo at the top
  (16:9, `radius.card`, silent looping clip that mixes with music, tap to pause; without a clip or when it fails, a
  sunken panel with the figure in an accent disc, the muscles and "Search for a video"), the name in `title`, muscles
  and equipment, the tip, then **Your numbers** (entered by you: Heaviest, Estimated 1-rep max (Epley, explained
  in a caption), Most reps or Longest hold, Workouts; recent sessions as rows with the top set), **How to do it**
  (numbered steps, `features/strength/form.ts`). With two or more workouts, Your numbers leads with a
  progress chart (`ProgressChart`): a 24pt-max accent bar per workout (last eight, oldest left) from a zero
  baseline on a hairline, 4pt rounded tops, 2pt gaps; only the latest and the best carry their value in
  `caption`; tapping a bar dims the others and puts its day and value in the header; the session rows below
  are its table view, **Common mistakes**, **Alternatives** (open their own screen),
  and the clip's credit line with Source and License links. Opened with a target it has Add to workout / Swap in
  pinned. Media source is pending a licensing decision (`docs/exercise-media.md`).
- **Quick start** (run, walk, hike, ride; 2026-12-07): the tile opens a screen whose primary button is
  "Start run" (or "Start 5 km run" with a goal), so it starts in one tap. Above it, remembered per activity: a
  `Segmented` Outdoor / Treadmill (runs, walks) or Outdoor / Indoor (rides) with the points line for that place
  under it (`placeHint`), and **Goal (Optional)**: pills No goal · Distance · Time · Pace (pace for outdoor runs;
  indoors offers time only), the chosen one as a single `SettingsCard` stepper. Below: Your plans, then "Or follow a
  session" with the suggested sessions and Build my own. Indoors the phone records no GPS (the live screen titles it
  "Treadmill run" / "Indoor ride" and shows no GPS notes). A pace goal shows as a sunken card under the
  measurements: "Goal 5:30 /km" and "12 s ahead" / "On pace" (accent) / "8 s behind", from Phone GPS, live.
- **Home "again"** for a run, walk, hike or ride starts it at once with the place and goal used last time
  ("Treadmill run again", "Indoor ride again"); other activities still open their planner.
- **Yoga** (2026-12-07): opens on **Build a flow**: focus pills (Full body, Hips and legs, Back and shoulders, Calm),
  `Segmented` 10 / 20 / 30 min and Gentle / Flowing, and one row with the flow (poses, minutes, the first three; opens
  it to change). "Start 20-minute flow" is pinned. Suggested flows, Just start and Build my own follow. While
  recording yoga or HIIT, the step card adds a one-line cue for the pose or move under its name, and the step
  countdown is set in `display` (accent for work, plain for rest).
- **Planned sessions** (every activity except Strength and Other, 2026-12-01): the activity tile opens "What kind
  of run today?" (ride, swim, circuit, flow…): Your plans (Repeat last, saved) and Suggested sessions, each row
  with what it's for and its totals ("28 min · 2.4 km · 13 steps", never a guessed pace); footer Just start /
  Build my own. The plan screen shows the session's settings as −/+ steppers (`SettingsCard`), the moves or
  poses for circuits and flows, the steps (`StepList`, lengths editable in place, ⋯ to move, remove or make a
  step open-ended), Add step, Save this plan, and Start workout pinned at the bottom. While recording, a card
  under the timer shows the current step in `headline`, what's left of it in `metric` accent, a progress bar,
  "Step 3 of 13 · Next: …" and a Next step button; the step list below it tints the current step. Steps move
  on from the workout timer and GPS distance with a success haptic; distance in a pool waits for Next.
  With the phone locked, each step change is a local notification (title: the step; body: its length and what
  comes next). Time steps are scheduled ahead, distance steps fire from GPS updates; nothing shows while the app
  is open. If notifications are off, a Notice under the card offers Open Settings.
- **Workouts from other apps** (2026-12-01): a "Workout detected" notification, and a "A workout to add" list on
  Home under the week rings (title, "45 min · Ladder · 6:10 PM", chevron). The confirm screen
  (`import-workout`): the workout on the board (activity in `title`, duration · distance · "310 kcal
  (estimated)", day and times, "From Ladder on Apple Watch, via Apple Health"), then a raised row with a heart
  (accent and filled when a watch recorded heart rate through it, with the average; plain when not, saying it
  won't earn points), "Did you just complete this workout?", and Not mine · **Yes, add workout** in the footer.
  After adding: the `CelebrationRing` and "+215 points", or "Added to your workouts" with why there are no
  points, or "Already in Squad Six"; Done · See workout. Settings → Notifications: workouts from other apps
  (ask / add automatically, or Connect Apple Health), quiet hours as radio choices, and a Notice with Turn on
  when iOS notifications are off.
- **Notifications** (2026-12-01): iOS banners only while the app is closed or in the background. A push that
  arrives while the app is open shows as a small raised card at the top (title, two lines, slides down, gone
  after 4.5 s, tap to open), unless you're already on that screen. Every notification opens what it's about.
  Settings → Notifications lists each kind with what it says and how often (switches), and quiet hours.
- **Start a workout** (v2, 2026-12-10): two columns of rounded `surface` tiles, one per activity: the activity's
  figure (SF Symbols' fitness figures, `features/workout/activity-symbol.ts`) in a teal disc, the name in
  `headline`, and what lets it earn points in `caption` ("GPS records your distance", "Log 6 sets to earn
  points", "Earns points only with Apple Health"), so a 0-point workout is never a surprise. Below them, a
  mint "Train with a watch?" card while Apple Health is off. Replaced ten full-width numbered lanes.
- **Workout, recording** (v2): the timer sits in the middle of the screen (`T variant="timer"`, centred), a
  teal dot and "Recording" above it (grey "Paused"), "Active time" and the minute line under it, the save
  state below. Distance, pace and steps follow with their sources. Footer: Pause/Resume and Finish. Discard
  is a trash icon in the header (asks first); the gym keeps its own dock, Finish up top and Discard at the end.
- **Workout, finished** and **past workout** (v2): one ground, no black "floodlit" screen. The shared
  `ResultCard` (`features/workout/result-card.tsx`, the same card Social posts show) leads with the time,
  a confirmed GPS distance and the teal "+N pts" pill or why there are none, with "Share as image" under it.
  Then the outcome's explanation ("How your points add up" for counted ones: the total is on the card, not
  repeated as a giant figure), `FinishTrail`, the measurements with their sources (the time row only when
  there's no card, or for imported workouts where it names the app), sharing and Apple Health.
- **Gym session** (v2, 2026-12-10): each exercise is a rounded `surface` card (name in `headline`, not caps),
  the one the next set belongs to outlined in teal; a done set sits on an `accentSoft` row, so progress shows
  at a glance; a finished exercise folds to a slim card with a teal check. Empty: one mint prompt ("Add your
  first exercise", how sets log and earn points) and Add exercise only in the dock. The dock's rest controls
  (−15, +15, Skip) are filled pills. The same card shows in the plan preview.
- **Plan a workout** (v2, 2026-12-10): choices (Outdoor/Treadmill, goal, yoga focus, length, pace) are all
  pills; sessions to follow are `SessionCard`s (rounded `surface`, `headline` name, one line on what it is,
  length/distance/steps as mint chips; "1 step" is left out). The plan preview's settings sit on one card
  with mint round −/+ buttons, and its steps and moves use `ListGroup card` (rows on one rounded card rather
  than ruled lanes; the live workout keeps lanes).
- **Settings** (v2, 2026-12-10): every list is a `ListGroup card`; a setting that isn't a list row (Apple
  Health, the rankings switch) sits on its own `surface` card; Notifications and Blocked people share one
  "Notifications and privacy" card; Appearance is pills. Apple Health not connected shows no grey tag, just
  the teal Connect button. On Notifications, "notifications are off" is a `Notice tone="accent"` (mint, teal
  Turn on), not a red error, and the switches sit on one card.
- **Sections and lists** (2026-12-10): section headings (`heading`) are condensed sentence case, 22pt, no
  longer spaced caps. `ListGroup` is a rounded `surface` card by default (`card={false}` keeps lanes, used only
  by the live workout's step list). The thick 2pt rules that opened sections (season card, squad blocks,
  challenges, nutrition, weight, quick add, read label) are gone; groups that were boxed by two rules (squad
  week, profile season line, meal items, nutrition suggestion, week stats, onboarding plan) are cards. Kept on
  purpose: Home's track, the workout figure lanes, input underlines, chart baselines, and the reorder screen.
- **Onboarding** (modelled on the Stackr recording): back button and a progress bar that glides to each step
  on a spring; one question per screen in `title`; answer rows (`Choice`) that light up with an accent outline, a
  accent-tinted fill and a check that pops in; days-a-week keys with the chosen number popping in big and accent;
  one glowing primary button in the footer. Each step slides in from the side you are moving towards; the
  Pro offer rises from the bottom like a sheet. The welcome shows a mini week board whose accent marks rise seat
  by seat (a picture: no names or numbers). The gap screen's number counts up. The plan screen opens with the
  `CelebrationRing`.
- **Loading / errors / empty:** `Loading` while waiting; `Notice` with "Try again" next to what failed;
  `EmptyState` when there is nothing yet.

## Motion

Quick and physical. Tokens in `motion` (`tokens.ts`): `spring.press` (snappy, no wobble) for touch,
`spring.settle` (one small overshoot) for things that land, `stagger` 60ms between blocks, `duration.count`
900ms for numbers.

| Piece | What moves |
|---|---|
| `PressScale` | Squeezes to 0.96 on a spring while pressed. Used by `Button`, `Tile`, `Choice`, the onboarding keys and back button, and the week board. |
| `Enter` | A block fades up into place on first mount, `index × stagger` after the first. |
| `useCountUp` / `Stat` | Plain numbers ("1,280", "5.24") count up from 0 (or their old value) and land exactly on the given text. Times and words are shown as they are. |
| `Progress` | Glides to the new step on a spring. |
| `Segmented` | The accent underline slides between options. |
| `Ring` / `WeekStrip` | Rings sweep to their value, mine first then teammates one after another; after a workout my ring fills last. |
| Home | Season points count up; this week's segments fill in one after another. |
| Onboarding welcome | Six lane lines draw themselves round the track from the outside in, the inside lane (you) last, in teal. "How it works" lanes slide in one after another. |
| Finished workout | On the floodlit field, the points count up while a lap line draws beneath them (`LapLine`). |
| `CelebrationRing` | The ring springs in, the check pops, two soft pulses go out, success haptic. |

Everything honours Reduce Motion (Reanimated's `useReducedMotion` and layout animations): no movement, final
values at once. **Haptics** (`lib/haptics.ts`): `tap` on primary and destructive buttons and tiles, `select`
on answers, pills, keys and segments, `success` on a celebration and when onboarding is saved, `error` when
saving fails. Haptics never carry meaning on their own and stay quiet on builds without the native module.

## Elevation & Depth

Flat by default. Layers separate by lane lines and surface colour, not shadows; light mode keeps a soft
`raised` shadow for the rare raised block, and `overlay` for sheets. The floodlit field has no shadows at all.
Apply elevation with `elevationStyle(level, color)` from `src/theme/theme.tsx`.

## Shapes

Firm, with continuous corners: blocks `radius.card` (16), tiles and answer rows `radius.tile` (14), text fields
and action bars `radius.field`/`radius.bar` (12), sheets 28. Pills only for small chips, badges and text-link
pressed areas; circles for people. The shape language is the lane line: 2pt to open and close a group,
hairline between rows.

## Components

Import each from its own file, e.g. `import { Button } from "@/components/button"`.

| Component | When to use | Key props |
|---|---|---|
| `Field` (`theme/theme.tsx`) | Puts everything inside on the floodlit field (`field` palette). Identity moments only. | `on` |
| `Screen` (`screen.tsx`) | The frame of every screen: background, safe areas, scroll, keyboard, bottom action area. On the floodlit field it turns the status bar white (tab screens do this on focus). | `footer`, `header`, `scroll`, `refreshControl`, `contentStyle` |
| `T` (`screen-text.tsx`) | All text. | `variant`, `tone` (`text`, `textMuted`, `accent`, `success`, `warning`, `danger`, `onAccent`, `onBoard`, `onBoardMuted`), `numeric`, `align` |
| `Button` | Any action. One `primary` per screen, ideally in the footer. | `label`, `onPress`, `variant`, `busy`, `disabled` |
| `ButtonRow` | Two (at most three) related buttons sharing one row. | children |
| `PressScale` | Anything custom that is pressed (build new tappables on it). | Pressable props, `scaleTo` |
| `Enter` | A block that should rise in on first show. | `index` |
| `CelebrationRing` | A "you did it" moment. At most one per screen. | `size`, `buzz` |
| `Ring` | An activity ring (SVG) that sweeps to its value; anything in the middle as children. | `size`, `stroke`, `progress`, `color`, `track`, `delay`, `dashed` |
| `MetricTile` / `TileGrid` | Apple Fitness-style tiles, two to a row (`wide` for a full row): icon and accent title, period, big number, source, optional chart. | `title`, `icon`, `caption`, `value`, `unit`, `source`, `wide`, `onPress` |
| `WeekBars` | The last weeks as rounded bars with a dashed goal line; this week outlined. | `weeks`, `goal` |
| `Icon` | An SF Symbol (expo-symbols), decorative; draws nothing where symbols are unavailable. | `name`, `size`, `color` |
| `Podium` (`features/standings`) | The top three of a leaderboard. | `entries` |
| `Avatar` | A person's round profile picture, or their initials on accent (me) or graphite (others) until it loads or without one. Tapping someone else's picture offers Report. Used in the Home header, week rings, Squad member cards and feed, chat, and Standings (the podium rings it in its metal). On Me, tapping mine (camera badge) takes, chooses or removes a photo. | `name`, `path`, `size`, `tone`, `ringColor`, `reportable` |
| `PostCard` (`features/social`) | One Social post: header, text, media or a workout or achievement card, Like and Comment. | `post`, `full`, `onDeleted` |
| `FeedList` (`features/social`) | A paged list of posts (FlatList) with pull to refresh, the Trending heading and empty states. | `feed`, `header`, `empty`, `trendingIntro` |
| `StatRow` (`features/social`) | Two to four numbers in equal-width cells, number and label centered; a 2×2 grid at the largest text sizes. Big numbers use `compactNumber` ("12.4K", never rounded up) with the exact number for VoiceOver (`spoken`). | `items` |
| `ShowMoreRow` | The last row of a long list shown collapsed: "Show all 23 workouts ⌄" / "Show fewer ⌃". | `expanded`, `total`, `noun`, `onToggle` |
| `Card` | A contained block, used sparingly: prefer lane lines. Never nest cards. | `variant` (`raised` default, `outlined`, `sunken`) |
| `TextField` | Text input with a visible label. | `label`, `helper`, `error`, plus all `TextInput` props |
| `Segmented` | 2–4 options that switch a whole view, drawn as text tabs on a hairline with a sliding accent underline (no pill track). | `label`, `options`, `value`, `onChange` |
| `FilterChip` | A secondary filter (place, season): a small pill with the current choice and a chevron that opens the system sheet. Put several on one line. | `label`, `options`, `value`, `onChange` |
| `Pill` (`badge.tsx`) | Selectable chips from a short set. Selected is accent. | `label`, `selected`, `onPress` |
| `Badge` (`badge.tsx`) | One- or two-word status ("You", "Captain", "Verified"). | `label`, `tone` |
| `ListRow` / `ListGroup` | Lines in a list, ruled as lanes (see Patterns). | see the files |
| `Stat` | A number (ExtraBold, counts up) with its label and source. | `value`, `label`, `unit`, `source`, `size`, `align` |
| `Tile` | A large tappable card in a grid (activity picker). | `title`, `caption`, `onPress` |
| `Choice` | A full-width answer row: a plain well, and once chosen it is yours (teal outline, label and mark). | `label`, `selected`, `onPress`, `radio` |
| `SectionHeader` | Heading for a group; `level="screen"` for a screen title without a native header. | `title`, `subtitle`, `action`, `level` |
| `Notice` | An inline message next to what it is about. | `message`, `tone`, `action` |
| `Loading`, `Progress`, `EmptyState`, `CityPicker` | As named. | see the files |

Button looks: `primary` is the action bar (brand teal with ink caps, in every appearance); `secondary` (2026-12-10) is a mint (`accentSoft`) bar with `accentText` lettering in sentence case, no outline; `ghost` is an
underlined text link in body colour and `destructiveGhost` the same in the danger colour.

## Do's and Don'ts

- **Do** keep `accent` for the one action and `accentText`/`accentSoft` (teal) for "you"; status colours only for status.
- **Do** contain with lane lines and type before reaching for a box; keep the floodlit field for identity moments and never put long reading on it.
- **Do** build anything pressable on `PressScale`, and give real moments a haptic.
- **Do** show where every fitness number came from (`Stat` `source`); missing data shows as not recorded.
- **Do** keep counting-up and celebration to real, server-confirmed values and events.
- **Don't** add a second accent colour or gradients on buttons.
- **Don't** animate for decoration in the middle of a task (the live workout stays still and readable).
- **Don't** show reviews, ratings or user counts the app does not actually have.
- **Don't** use warning or danger colours on people (a teammate who hasn't trained is not an alert).

### Words

- **Counted workout**: a workout Squad Six scored and accepted. Never "accepted workout" in the UI.
- **Where a number came from**: "Phone GPS", "Phone step counter", "Squad Six timer", "Synced from Apple
  Health", "Phone GPS or Apple Health", and "Squad Six scoring" for points and counted workouts.
- **Workout outcomes** (`workoutOutcome` in packages/shared, shown by `OutcomeCard`): every finished workout
  has one, so nothing waits on "Scoring…" for more than a minute (then: "hasn't been scored yet" + Try again).
  - **Unverified**: only the timer recorded it. "Saved. It counts for your week." + why + "To earn points next
    time" tips for that activity. It counts for the weekly goal and history, never for points or rankings.
  - **Not scored**: started before points were being awarded. Only pre-launch test workouts see this.
  - **Too short**: the server's reason ("under the 20-minute minimum") plus one "To earn points next time" tip
    with the minimum read from that reason (`tooShortTip`).
  - Never punish: a workout that earned nothing still counts for the person's week, and the copy says so first.
    In lists it reads "No points" (quiet text), never a "0 pts" figure.
- **Missing measurements**: after a workout, a GPS distance of zero shows "Not recorded", not "0.00 mi".

## Not done yet

- Icons (`Icon`, expo-symbols, 2026-12-08): SF Symbols on iPhone, the matching Google Material Symbols on
  Android, from one table in `components/icon.tsx`; a name without an Android match doesn't compile.
  Material draws outline and filled the same, so a state never relies on fill alone (colour too). Chevrons
  and check marks in rows are still drawn with borders.
- **App icon** (`assets/images/`, 2026-11-30): an "S6" monogram in white Inter ExtraBold inside an accent ring
  that is five sixths closed, on night #0A0C0F with a soft accent glow. Splash: the same mark, transparent, on
  night. Android: adaptive foreground and background layers plus a white monochrome layer. The files were
  drawn from code (no stock or third-party artwork); a designer may refine them later.
- Haptics, rings (`react-native-svg`) and icons (`expo-symbols`) need a native build that includes them.
- Ideas from the references not built yet: a drag ruler for number answers, a floating hero on the welcome.

## Nutrition tab (v2, 2026-12-10)

Studied against Cal AI: the day at a glance, then the meals.

- **Week strip:** the selected day is a teal letter, number and short underline (no filled block); a dot marks days with something logged.
- **Calorie card** (`surface`): calories left as the big figure, "eaten of target" under it, and a ring of the day eaten. Over the target the ring is full and the word says "over", never red.
- **Macro cards:** three small cards, each a ring holding a food that stands for it (🍗 protein, 🌾 carbs, 🥑 fat) and the grams *left* (or "over").
- **Meal cards:** title on one line, slot and time, `P · C · F` grams, kcal on the right in teal; the photo shows only when there is one. Estimates keep their "≈".
- **Ruler** (weight, height, age): swipe it, tap a mark to jump there, or tap the number to type it. Feet and inches accept `6'1`, `6 1` or `73`.
- **Units:** automatic from the profile city's country (a US city shows lb, ft/in, miles; anywhere else kg, cm, km; no city yet falls back to the phone's region). The override is one quiet row in Settings > Training ("Units · Automatic · US") that opens a system sheet, not a big toggle. Body weight, gym weights, height and distances all follow it; data is stored in metric.

## Social tab (v2, 2026-12-10)

- **Composer:** a soft rounded field on `surface` (my avatar, muted "Share a win, a photo or a video", teal photo icon), not a caps headline between lane lines.
- **Posts:** separated by space and a hairline, not 2px lane lines. Names in plain semibold (`label`; teal when it's me), not condensed caps.
- **Photo and video posts** read like a photo feed: header, the picture full-bleed, then likes and comments, then the caption (3 lines, "More"). A picture that fails to load is left out, never shown as an empty box.
- **Likes and comments:** compact icons on the left with their counts (no "Like"/"Comment" words, no split bar).
- **Workout posts:** the athlete's words, then a result card made to be shared: `accentSoft` (mint on paper, deep teal on dark), the activity's figure in a teal disc with its name and day, the time (and distance when included) as big `display` figures, points as a solid teal "+N pts" pill, a large faded figure behind and a small SQUAD SIX mark. A workout that didn't count shows its note instead of the pill.
- **Share (my own workout posts only):** a share icon at the right of the likes row turns the result card into a PNG (react-native-view-shot) and opens the system share sheet (expo-sharing): Save Image, Messages, Instagram Stories. Someone else's workout can't be exported.

## Direct messages (2026-12-10)

- **Who:** only two people who follow each other (and neither blocked). The server decides; the app only
  shows the **Message** button on a profile when `dm_can_message` says yes. It sits beside Follow, secondary.
- **Entry:** a paper-plane button left of New post in the Social header, with a teal unread count (9+ cap).
- **Inbox** (`/messages`): avatar 52, name, one-line preview ("You: ..." for mine), time. Unread rows use the
  headline weight, a teal time and a teal count pill. Empty state says how messaging is unlocked.
- **Conversation** (`/messages/[id]`): newest at the bottom by the thumb. Mine: teal fill, `onAccent` text,
  right. Theirs: `surface`, left. Tail corner 6, others 20. Time under the last bubble of a run; a day line
  above each day's first message. Hold a bubble: Delete (mine) or Report (theirs). Deleted messages show an
  outlined "Message deleted".
- **Composer:** rounded `surface` field with a teal round send button (dimmed until there is text). When the
  mutual follow ends, the conversation stays readable and the composer is replaced by one line explaining why.
