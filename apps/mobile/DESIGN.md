---
name: Squad Six
description: Monochrome. Billboard numbers above a quiet interface; your squad's week on a solid ink board.
colors:
  ink: "#111111"
  white: "#FFFFFF"
  soft-cloud: "#F5F5F5"
  hairline-soft: "#E5E5E5"
  hairline: "#CACACB"
  mute: "#707072"
  muted-text: "#636365"
  stone: "#9E9EA0"
  charcoal: "#39393B"
  dark-surface: "#1C1C1E"
  dark-raised: "#2A2A2C"
  sale-red: "#D30005"
  success: "#007D48"
typography:
  timer:
    fontFamily: "Bebas Neue"
    fontSize: "96px"
    fontWeight: 400
    lineHeight: "100px"
  display:
    fontFamily: "Bebas Neue"
    fontSize: "64px"
    fontWeight: 400
    lineHeight: "68px"
  sign:
    fontFamily: "Bebas Neue"
    fontSize: "56px"
    fontWeight: 400
    lineHeight: "60px"
  metric:
    fontFamily: "Bebas Neue"
    fontSize: "40px"
    fontWeight: 400
    lineHeight: "44px"
  title:
    fontFamily: "Inter"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: "34px"
    letterSpacing: "-0.6px"
  headline:
    fontFamily: "Inter"
    fontSize: "20px"
    fontWeight: 500
    lineHeight: "26px"
  body:
    fontFamily: "Inter"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  label:
    fontFamily: "Inter"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: "20px"
  caption:
    fontFamily: "Inter"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
rounded:
  none: "0px"
  field: "12px"
  sheet: "16px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    height: "52px"
  button-secondary:
    backgroundColor: "{colors.hairline-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "52px"
  week-board:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.none}"
    padding: "20px"
  card:
    backgroundColor: "{colors.soft-cloud}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
---

# Squad Six mobile design system: Monochrome

## Overview

**North star: billboard numbers above a quiet interface.** Your week and your squad's are read like a
scoreboard, in huge condensed numerals on a solid ink block. Everything else steps back to black, white and
one soft grey, so the numbers and the people are what you see.

Chosen by Caleb on 2026-11-29: "apply the Nike design from getdesign.md". It is adapted from that
system (monochrome chrome, pill controls, square flat containers, a towering condensed display tier) with
**no Nike assets**: no logo, name, slogans, fonts or photography. It replaces "Trail Blaze" (forest greens,
painted blazes, 2026-11-19). The direction contract is in `.impeccable/surfaces/src-app-index-tsx.md`.
A Figma designer may replace it later: every value lives in `src/theme/tokens.ts`, so keep role names and
change values.

## Colors

Light is the reference: white ground, soft-cloud cards, ink text and actions. Dark is its inverse: ink
ground, lighter greys for layers, white text and a white primary pill. The app follows the phone setting
unless the person picks Light or Dark in Settings > Appearance. Read colours with `useTheme().color`;
never hard-code one outside `tokens.ts`.

| Role | Light | Dark | Use |
|---|---|---|---|
| `background` | white #FFFFFF | ink #111111 | Screen ground. |
| `surface` | soft cloud #F5F5F5 | #1C1C1E | Cards, list groups, inputs. |
| `surfaceRaised` | #FFFFFF | #2A2A2C | Above a surface; sheets. |
| `accent` / `onAccent` | ink / white | white / ink | The one action colour: primary pills, selected chips and segments, filled week marks. |
| `accentSoft` | #E5E5E5 | #2A2A2C | Secondary pills; highlighted rows ("you", "your squad"). |
| `board` / `onBoard` / `onBoardMuted` / `boardTrack` | ink / white / stone / charcoal | #2A2A2C / white / stone / #4B4B4D | The week board. |
| `text` / `textMuted` | ink / #636365 | white / stone #9E9EA0 | Reading text / secondary text. |
| `border` / `borderStrong` | hairline #CACACB / mute #707072 | #39393B / #8A8A8C | Dividers and empty week marks / control outlines (3:1). |
| `track` | #E5E5E5 | #2A2A2C | Segmented-control track, progress track. |
| `success`, `warning`, `danger` (+ `…Soft`) | #007D48, #8A5A00, #D30005 | #1EAA52, #F5B94A, #FF6B66 | Status only, never decoration. |

`src/theme/tokens.test.ts` checks every text pairing at 4.5:1 and every control outline at 3:1, so a
palette change that breaks contrast fails `pnpm test`. (#636365 replaces the reference system's #707072
for muted text because #707072 fails 4.5:1 on the #E5E5E5 highlight.)

## Typography

Two families, loaded at runtime in `app/_layout.tsx` (no native rebuild): **Bebas Neue**, a condensed
all-caps face, for the billboard tier; **Inter** for everything else. The jump between them is the point:
there is almost no middle ground. Always go through `T` or `useTheme().text(variant)`. Numbers use tabular
figures. Everything follows the iOS text size; the large variants stop growing at a cap set in `T`
(`timer` 1.3x, `display` 1.4x, `sign` 1.3x, `title` and `metric` 1.5x). Reading text is never capped. The
timer also stays on one line and shrinks to fit.

| Variant | Family | Size / line | Weight | Use |
|---|---|---|---|---|
| `timer` | Bebas Neue | 96 / 100 | 400 | The live workout timer only. |
| `display` | Bebas Neue | 64 / 68 | 400 | One hero number per screen. |
| `sign` | Bebas Neue | 56 / 60, caps | 400 | The squad's name on Home. Nothing else. |
| `metric` | Bebas Neue | 40 / 44 | 400 | Numbers in a row of stats; the week board's goal line. |
| `title` | Inter | 28 / 34 | 600 | Screen title; onboarding questions. |
| `headline` | Inter | 20 / 26 | 500 | Section heading; figures on list rows. |
| `body` | Inter | 16 / 24 | 400 | Reading text, row titles. |
| `label` | Inter | 15 / 20 | 500 | Field labels, card titles, segment labels. |
| `button` | Inter | 16 / 20 | 500 | Button text. |
| `small` | Inter | 14 / 20 | 400 | Secondary lines, helper text. |
| `caption` | Inter | 12 / 16 | 500 | Data sources, badges, initials. The smallest size. |

Bebas Neue has no lowercase: anything set in it reads as capitals. Keep it to numbers and the squad name.

## Layout

- Spacing: 4-point scale (`space`: xxs 2, xs 4, sm 8, md 16, lg 24, xl 32, xxl 48, xxxl 64). `layout.gutter`
  24 at the screen edges, `layout.sectionGap` 32 between blocks, `layout.cardPadding` 20.
- One thumb: the screen's main action sits in the `Screen` footer. Everything tappable is at least 48pt.
- Nothing has a fixed height that clips larger text; use `minHeight`. Initials in fixed circles stop
  growing at 1.3x.

### Patterns

- **Screen layout:** every screen is a `Screen` → optional title → blocks separated by `layout.sectionGap`
  → main action in `footer`. A section is a `SectionHeader` plus its content, `layout.headingGap` apart.
- **Lists:** wrap `ListRow`s in a `ListGroup`. A row wrapper component must pass ListGroup's `inset` and
  `divider` props through to `ListRow`. Point totals pass `figure`; text values (a time zone, "In review",
  "No points") stay `label` in the text colour.
- **Tab bar:** the native iOS tab bar (`app/(tabs)/_layout.tsx`, Liquid Glass on iOS 26), ink (or white)
  tint, Inter labels, SF Symbols: Home · Squad · Standings · Challenges · Me. Tasks that need the whole screen
  or are short detours (live workout, Start a workout, past workout, Join, Create squad, Settings) open over
  the tabs from the root Stack.
- **The week board** (`features/goals/week-strip.tsx`), top of Home: a solid `board` block, square. The goal
  line in Bebas ("1 OF 5 DAYS THIS WEEK"); a hairline; then one column per member on one shared baseline:
  count, week marks (filled from the bottom), initials, name. Yours is white and brightest, teammates'
  marks are stone, empty marks are `boardTrack`, open seats show two empty marks and a dashed circle. No
  warning colours on people and no celebration when a goal is reached.
- **Week marks** (`WeekMarks`): flat bar segments, square corners, one per goal day. Solid for a day
  trained, a quiet track for a day left. Vertical on the board, horizontal in rows (Squad tab, the season
  card's last 12 weeks, onboarding's welcome). Off the board, empty marks use `border` so they show on
  white, on soft cloud and on a highlighted row.
- **Home:** squad name in `sign` → the week board (opens the Squad tab) → captain's Waiting to join → "Invite
  your squad" while there are open seats → Find your squad (no squad) → **Your season** (points, workouts
  verified or not, goal streak, the last 12 weeks as week marks, next milestone). Footer: "<last activity>
  again" (primary) beside "Other workout" (secondary), or "Start a workout" for someone with no workouts.
- **Squad tab:** this week (one row per member, week marks trailing), recent workouts, members (each with
  their own city, never more precise), the **Home city** card, invite code and Leave squad.
- **Me tab:** my workouts, Settings in the header.
- **Squad chat** (`app/chat.tsx`): newest at the bottom; mine on `accentSoft`, teammates' on `surface`,
  `radius.field` bubbles; reactions are pills.
- **Challenges:** a card per challenge; joined shows progress `Stat`s first; the description and levels open
  from one ghost (underlined) toggle.
- **Standings:** Squads | People as a pill `Segmented`, then city | country | world. Rank as `leading`,
  points as the row figure, `highlighted` for mine.
- **Workout:** the timer is `T variant="timer"` under a state `Badge`; distance, pace and steps are `Stat`s
  each with its `source`. Footer: Pause/Resume | Finish and a `destructiveGhost` Discard. Once finished and
  synced, the summary opens with `FinishTrail`: the week board again, today's mark filling in when this
  workout added a day, and one line ("Today counts toward your week."). Then the outcome.
- **Onboarding:** a circular soft-cloud back button and a thin progress bar at the top (hidden on the
  welcome and the Pro offer), the title, the answer controls, one primary pill in the footer. Answers are
  pills that flip to solid ink when chosen. The welcome shows six columns of week marks (yours brightest).
- **Loading / errors / empty:** `Loading` while waiting; `Notice` with "Try again" next to what failed;
  `EmptyState` when there is nothing yet.

## Elevation & Depth

Flat. Layers separate by surface colour alone (soft cloud on white; lighter greys on ink), never a shadow
and never a border around a card. Only overlays (sheets, menus) float and cast a shadow. Apply elevation
with `elevationStyle(level, color)` from `src/theme/theme.tsx`.

## Shapes

Two shapes and nothing between: **containers are square** (`radius.none`: cards, list groups, notices,
tiles, the week board) and **everything you tap is a pill** (`radius.pill`: buttons, chips, badges,
segments, answer rows, keypad keys, the back button). Text fields, the city picker and chat bubbles use
`radius.field` (12) so multi-line content still reads as a box; sheets use `radius.sheet` (16). Circles
are for people (initials) and icon buttons.

## Components

Import each from its own file, e.g. `import { Button } from "@/components/button"`.

| Component | When to use | Key props |
|---|---|---|
| `Screen` (`screen.tsx`) | The frame of every screen: background, safe areas, scroll, keyboard, bottom action area. | `footer`, `header`, `scroll`, `refreshControl`, `contentStyle` |
| `T` (`screen-text.tsx`) | All text. | `variant`, `tone` (`text`, `textMuted`, `accent`, `success`, `warning`, `danger`, `onAccent`, `onBoard`, `onBoardMuted`), `numeric`, `align` |
| `Button` | Any action. One `primary` per screen, ideally in the footer. | `label`, `onPress`, `variant`, `busy`, `disabled` |
| `ButtonRow` | Two (at most three) related buttons sharing one row. | children |
| `Card` | A group of related content: a square soft-cloud block. Never nest cards. | `variant` (`raised` default, `outlined`, `sunken`) |
| `TextField` | Text input with a visible label. | `label`, `helper`, `error`, plus all `TextInput` props |
| `Segmented` | 2–4 options that switch a whole view. The selected segment is a solid ink pill; labels shrink slightly to fit. | `label`, `options`, `value`, `onChange` |
| `Pill` (`badge.tsx`) | Selectable chips from a short set. Selected is solid ink. | `label`, `selected`, `onPress` |
| `Badge` (`badge.tsx`) | One- or two-word status ("You", "Captain", "Verified"). | `label`, `tone` |
| `ListRow` / `ListGroup` | Lines in a list; a square, flat group with dividers that start at the text. | see the files |
| `Stat` | A number (Bebas) with its label and source. | `value`, `label`, `unit`, `source`, `size`, `align` |
| `Tile` | A large square tappable block in a grid (activity picker). | `title`, `caption`, `onPress` |
| `Choice` | A full-width answer pill with a radio or checkbox mark; flips to ink when selected. | `label`, `selected`, `onPress`, `radio` |
| `SectionHeader` | Heading for a group; `level="screen"` for a screen title without a native header. | `title`, `subtitle`, `action`, `level` |
| `Notice` | An inline message next to what it is about. | `message`, `tone`, `action` |
| `Loading`, `Progress`, `EmptyState`, `CityPicker` | As named. | see the files |

Button looks: `primary` is an ink pill with white text (white with ink in dark mode); `secondary` is a
grey pill (`accentSoft`) with ink text; `ghost` and `destructiveGhost` are underlined text, the only
underlines in the app.

## Do's and Don'ts

- **Do** keep ink for actions, selection and the week board; status colours only for status.
- **Do** use week marks (flat bar segments) for anything that counts days toward a goal.
- **Do** show where every fitness number came from (`Stat` `source`); missing data shows as not recorded.
- **Don't** add shadows, gradients, glows or rounded cards. Containers are square and flat.
- **Don't** introduce a third button shape: pill or circular icon button.
- **Don't** use any Nike logo, name, slogan, typeface or photography.
- **Don't** put a small caps label (kicker) above a heading; the heading speaks for itself.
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
  (Simulator locations are flagged as simulated and never count, so the simulator always shows this.)

## Not done yet

- No icon library; chevrons and check marks are drawn with borders. The tab bar uses SF Symbols. Other
  icons wait for the Figma designer.
- **The app icon and splash image are still Expo's placeholder** (the blue "A" in `assets/images/`). A real
  Squad Six icon is needed before the App Store release. The splash and Android icon backgrounds are ink
  #111111, which shows from the next native build.
- Final visuals may come from Figma later. Replace values in `tokens.ts`; keep the role names.
