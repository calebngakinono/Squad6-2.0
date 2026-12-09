---
name: Squad Six
description: Squad Night. Near-black ground, raised rounded cards, one volt accent, big bold numbers and quick physical motion.
colors:
  night: "#0A0C0F"
  graphite: "#15191E"
  graphite-raised: "#1D2228"
  mist: "#98A3AE"
  accent: "#2EE6C5"
  accent-light-fill: "#14D1AF"
  accent-text-light: "#00766A"
  accent-ink: "#03201B"
  board: "#0F2422"
  cool-grey: "#F2F5F6"
  white: "#FFFFFF"
  danger: "#C8102E"
  success: "#007D48"
typography:
  timer:
    fontFamily: "Barlow Condensed"
    fontSize: "80px"
    fontWeight: 700
    lineHeight: "84px"
    letterSpacing: "-0.5px"
  display:
    fontFamily: "Barlow Condensed"
    fontSize: "44px"
    fontWeight: 700
    lineHeight: "48px"
    letterSpacing: "-0.3px"
  sign:
    fontFamily: "Barlow Condensed"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: "36px"
    letterSpacing: "-0.2px"
  metric:
    fontFamily: "Barlow Condensed"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: "30px"
  title:
    fontFamily: "Barlow Condensed"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: "32px"
    letterSpacing: "-0.1px"
  headline:
    fontFamily: "Figtree"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: "22px"
  body:
    fontFamily: "Figtree"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "22px"
  label:
    fontFamily: "Figtree"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: "20px"
  caption:
    fontFamily: "Figtree"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: "16px"
rounded:
  field: "14px"
  tile: "20px"
  card: "24px"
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
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.pill}"
    height: "56px"
  button-secondary:
    backgroundColor: "{colors.graphite-raised}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    height: "56px"
  week-board:
    backgroundColor: "{colors.board}"
    textColor: "{colors.white}"
    rounded: "{rounded.card}"
    padding: "20px"
  card:
    backgroundColor: "{colors.graphite}"
    textColor: "{colors.white}"
    rounded: "{rounded.card}"
---

# Squad Six mobile design system: Squad Night

## Overview

**North star: your squad's week, lit up in volt on carbon.** A warm carbon ground, raised graphite cards,
one volt accent for the thing to press and for your own progress, and big ExtraBold numbers. Things you touch
squeeze on a spring, numbers count up, your week's marks rise into place, and finishing something is
celebrated.

Layout and motion chosen by Caleb on 2026-11-30, from screen recordings of Strava, Apple Fitness and the
Stackr onboarding (nothing copied: no colours, logos, artwork or reviews). **Colours: "Carbon & Volt",
2026-12-08** (Caleb gave free choice "to look premium"), replacing Squad Night's blue-black and volt.
Why: warm near-blacks read as material (carbon, rubber, matte kit) rather than as a generic tech dark mode;
volt is the most visible colour at a glance outdoors and mid-workout, has the energy of sport without the
alarm of red; and with only one bright colour on screen, the podium's gold, silver and bronze stay the most
precious thing in the app. A Figma designer may replace it later: every value lives in `src/theme/tokens.ts`,
so keep role names and change values.

## Colors

Dark is the reference. Lime can't be read on white, so **light mode does not reuse the volt fills**: its
action fills are ink (#141412) with volt lettering, like black-and-volt sportswear, on warm paper with white
cards; volt stays on the carbon board, which is the same in both appearances. The app follows the phone
setting unless the person picks Light or Dark in Settings > Appearance. Read colours with `useTheme().color`;
never hard-code one outside `tokens.ts`.

| Role | Light | Dark | Use |
|---|---|---|---|
| `background` | warm paper #F3F2EE | carbon #0C0C0B | Screen ground. |
| `surface` / `surfaceRaised` | white / white | graphite #171715 / #21201D | Cards, list groups, inputs / secondary buttons, sheets. |
| `accent` / `onAccent` | ink #141412 / volt #D2F55C | volt #CDF24E / volt ink #161A05 | **Fills only**: the primary button, selected pills, segments and answer marks, ring arcs and bars, the progress bar. Never put `accent` on the board (in light it's ink on carbon): use `boardFill`. |
| `accentText` | olive #4A6300 | calm lime #C2DA72 | Accent **text** (a step softer than the volt fill, because neon text vibrates on black): links, ghost buttons, "You" badges, my rank, tab and header tint. (`T tone="accent"` maps here.) |
| `accentSoft` | #EEF5D3 | #1F2511 | Highlighted things: a chosen answer row, my row, my chat bubble. |
| `glow` | ink 22% (a soft shadow) | volt 24% | Soft light under the primary button, the week board and the celebration ring. |
| `board` / `onBoard` / `onBoardMuted` / `boardTrack` / `boardFill` | the same in both | #171715 / #E6E4DE / #A6A39C / #302F2B / volt | The week board, totals and the scan card: carbon in both appearances; volt only on rings, bars and marks. My marks are `boardFill`, teammates' `onBoardMuted`. Icons on a `boardFill` disc use `board`. |
| `text` / `textMuted` | soft ink #23221F / #5C5952 | off-white #E6E4DE / stone #A6A39C | Reading text / secondary text. Warm greys, never blue-grey. Never pure white or black: reading text stays at or under 16:1, since stronger contrast glares (halation), checked in tokens.test.ts. |
| `border` / `borderStrong` | #E0DDD6 / #7A766E | #2B2A27 / #77746C | Dividers / control outlines (3:1). |
| `track` | #E0DDD6 | #2B2A27 | Progress track, ring tracks and empty bars off the board. |
| `success`, `warning`, `danger` (+ `…Soft`) | #00785A, #8A5A00, #C8102E | #34D3A0, #F5B94A, #FF6B6B | Status only, never decoration. Success is a cool emerald so "done" never reads as the accent. |

`src/theme/tokens.test.ts` checks every text pairing at 4.5:1, every control outline, filled-vs-empty week
mark and accent-vs-track fill at 3:1, so a palette change that breaks contrast fails `pnpm test`.

**App icon and splash** (`assets/images`, redrawn 2026-12-08): "S6" in Barlow Condensed ExtraBold, off-white,
inside a five-sixths volt ring (the open sixth is the seat waiting for you), on carbon with a faint warm centre.
Android: the same mark in the adaptive foreground's safe zone, carbon background, white monochrome layer.
Notification accent #CDF24E.

## Typography

Two families (2026-12-01, replacing Inter, which read as generic), loaded at runtime in `app/_layout.tsx` (no
native rebuild):

- **Barlow Condensed** (`display`), a condensed sports face like a scoreboard: the timer, hero numbers, the
  squad's name, stat numbers, screen titles and the words on photo tiles. Condensed, so numbers stand out
  without being huge.
- **Figtree** (`text`), friendly and rounded: everything people read.

Sizes are deliberately modest: hierarchy comes from the two faces and weight, not from size. Always go through `T`
or `useTheme().text(variant)`. Numbers use tabular figures. Everything follows the iOS text size; the large variants
stop growing at a cap set in `T` (`timer` 1.3x, `display` 1.4x, `sign` 1.3x, `title` and `metric` 1.5x). Reading text
is never capped.

| Variant | Face | Size / line | Weight | Use |
|---|---|---|---|---|
| `timer` | Barlow Condensed | 80 / 84 | 700 | The live workout timer only. |
| `display` | Barlow Condensed | 44 / 48 | 700 | One hero number per screen. |
| `sign` | Barlow Condensed | 32 / 36 | 700 | The squad's name on Home. |
| `title` | Barlow Condensed | 28 / 32 | 700 | Screen title; onboarding questions; words on photos. |
| `metric` | Barlow Condensed | 26 / 30 | 700 | Numbers in a row of stats; the week board's goal line. |
| `headline` | Figtree | 17 / 22 | 700 | Section heading; figures on list rows. |
| `body` | Figtree | 17 / 24 | 400 | Reading text, row titles. |
| `label` | Figtree | 15 / 20 | 600 | Field labels, card titles, answer rows, segment labels. |
| `button` | Figtree | 16 / 20 | 700 | Button text. |
| `small` | Figtree | 15 / 21 | 400 | Secondary lines, helper text. |
| `caption` | Figtree | 13 / 18 | 600 | Data sources, badges, initials. The smallest size. No uppercase eyebrows over headings. |

Reading sizes went up a step on 2026-12-08 (body 16→17, small 14→15, caption 12→13, with roomier lines) after a
tester found the writing hard on her eyes. Every size follows the phone's text size, and the phone's **Bold
Text** setting makes each style one cut heavier (`resolveTextStyle`; custom fonts don't follow it on their own).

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
- **Lists:** wrap `ListRow`s in a `ListGroup` (a rounded card). A row wrapper component must pass ListGroup's
  `inset` and `divider` props through to `ListRow`. Point totals pass `figure`; text values stay `label`.
- **Tab bar:** the native iOS tab bar (Liquid Glass, floating), accent tint, Figtree labels, SF Symbols: Home ·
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
- **Home** is today and this week (Apple Fitness Summary layout): the squad name in `sign`, today's date
  and the squad's city under it, my accent avatar (opens Me) → the week rings → captain's Waiting to join → a
  "Fill your squad" card with an Invite button while there are open seats → my season as one row (points,
  workouts, my place on the People board in my city, the squad's place; opens Profile) → with a squad, Squad
  lately (teammates' last workouts as a sideways row of activity cards); without one, a "Train with a squad"
  card (points count either way) and Your recent workouts in the same cards. Everything works without a squad
  (2026-12-02: individual-first; squads stay the invitation). Blocks rise in on first show (`Enter`). Footer:
  "<last activity> again" beside "Other workout", clear of the floating tab bar (`Screen aboveTabBar`).
- **Squad tab** (2026-12-08): a `Segmented` row under the title switches **Activity · Challenges · Members**;
  the squad chat is the header's right button (bubble icon, accent unread count on it), one tap from any
  segment. Activity: invite while short of members → This week as a sideways carousel of member cards (ring
  with initials, name, days) → Recent workouts as one `ListGroup` of rows (avatar, "name · activity", "day ·
  minutes", points or outcome). Challenges: the medal ladder below, with its one Join pinned in the footer
  only on this segment. Members: the squad itself (members, invite code, leave). **Without a squad** the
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
  and joined date, the squad as an accent `Badge` (only when they appear in the rankings), a `StatRow` (posts,
  followers, following or members, season points), Follow / Following, then their posts. Standings rows open
  these pages. The composer: a caption field, Photo or video / Camera tiles, Everyone / My squad when in one,
  and a line saying what others will see; workout shares show the board preview and "Include the distance".
- **Standings:** the top three stand on a `Podium` (second, first, third) whose steps are brushed gold, silver
  and bronze (`medal` tokens: a muted vertical gradient, a faint diagonal sheen, a light top edge, a soft glow
  in the metal's colour, dark ink for the rank; avatars ringed in the same metal)
  once there are three to show; the list carries on below.
- **Challenges** (medal ladder, 2026-12-02): the week on top, not in a card ("4 days left" in `title`, this
  week's challenge points in `metric` accent against the 250 cap, a bar). Weekly tiers: Bronze, Silver and Gold
  as medals in the podium's metals on one track that fills accent up to the level reached (empty discs before),
  each with its short goal and points; once joined, a bar toward the next workout level and one per distance
  goal, with their sources. Squad week: one seat per member when the week started, accent with a tick once
  they've done their part (counts only; the server doesn't say who), "2 of 3 needed". One primary Join in
  the footer (this week's before next week's); any other Join is a secondary button in its card. "How it
  works" shows the description once joined.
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
- **Start a workout:** a tile per activity with a small figure doing it (SF Symbols' fitness figures in an accent
  disc, `features/workout/activity-symbol.ts`; photos removed 2026-12-02), each captioned with what lets it earn points ("GPS records your
  distance", "Log 6 sets to earn points", "Earns points only with Apple Health"), so a 0-point workout is
  never a surprise; below the tiles, a Connect Apple Health card while it is off.
- **Workout:** while recording, the timer is `T variant="timer"` under a state `Badge`; distance, pace and
  steps are `Stat`s each with its `source`; the footer is Pause/Resume and Finish only, and Discard sits at the
  end of the page. Once finished, the result leads: the `CelebrationRing` (and a success haptic), the active
  time as one line, the outcome and points, then `FinishTrail` (one row: my ring with today's day landing
  last, the goal line, whether the squad sees it), then the measurements and Apple Health.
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
| `CelebrationRing` | The ring springs in, the check pops, two soft pulses go out, success haptic. |

Everything honours Reduce Motion (Reanimated's `useReducedMotion` and layout animations): no movement, final
values at once. **Haptics** (`lib/haptics.ts`): `tap` on primary and destructive buttons and tiles, `select`
on answers, pills, keys and segments, `success` on a celebration and when onboarding is saved, `error` when
saving fails. Haptics never carry meaning on their own and stay quiet on builds without the native module.

## Elevation & Depth

Dark mode separates layers by surface colour (graphite on night). Light mode gives white cards a soft, wide
shadow (`raised`). The `glow` level is accent light under the primary button, the week board and the welcome
board. Overlays use `overlay`. Apply elevation with `elevationStyle(level, color)` from `src/theme/theme.tsx`.

## Shapes

Soft and rounded, with continuous corners: cards, list groups and the week board `radius.card` (24); tiles,
answer rows, notices and keypad keys `radius.tile` (20); text fields and the city picker `radius.field` (14);
sheets `radius.sheet` (28). Buttons, chips, badges, segments and progress bars are pills. Circles are for people
(initials), the back button and the celebration ring.

## Components

Import each from its own file, e.g. `import { Button } from "@/components/button"`.

| Component | When to use | Key props |
|---|---|---|
| `Screen` (`screen.tsx`) | The frame of every screen: background, safe areas, scroll, keyboard, bottom action area. | `footer`, `header`, `scroll`, `refreshControl`, `contentStyle` |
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
| `Card` | A group of related content: a rounded card. Never nest cards. | `variant` (`raised` default, `outlined`, `sunken`) |
| `TextField` | Text input with a visible label. | `label`, `helper`, `error`, plus all `TextInput` props |
| `Segmented` | 2–4 options that switch a whole view, drawn as text tabs on a hairline with a sliding accent underline (no pill track). | `label`, `options`, `value`, `onChange` |
| `FilterChip` | A secondary filter (place, season): a small pill with the current choice and a chevron that opens the system sheet. Put several on one line. | `label`, `options`, `value`, `onChange` |
| `Pill` (`badge.tsx`) | Selectable chips from a short set. Selected is accent. | `label`, `selected`, `onPress` |
| `Badge` (`badge.tsx`) | One- or two-word status ("You", "Captain", "Verified"). | `label`, `tone` |
| `ListRow` / `ListGroup` | Lines in a list; a rounded group with dividers that start at the text. | see the files |
| `Stat` | A number (ExtraBold, counts up) with its label and source. | `value`, `label`, `unit`, `source`, `size`, `align` |
| `Tile` | A large tappable card in a grid (activity picker). | `title`, `caption`, `onPress` |
| `Choice` | A full-width answer row; lights up accent when chosen. | `label`, `selected`, `onPress`, `radio` |
| `SectionHeader` | Heading for a group; `level="screen"` for a screen title without a native header. | `title`, `subtitle`, `action`, `level` |
| `Notice` | An inline message next to what it is about. | `message`, `tone`, `action` |
| `Loading`, `Progress`, `EmptyState`, `CityPicker` | As named. | see the files |

Button looks: `primary` is an accent pill with accent-ink text and an accent glow; `secondary` is a raised graphite
(white in light mode) pill with a hairline; `ghost` and `destructiveGhost` are plain accent or red text.

## Do's and Don'ts

- **Do** keep accent for the one action, selections and your own progress; status colours only for status.
- **Do** use accent `accent` as a fill and `accentText` for accent words (never `accent` as text in light mode).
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
