---
name: Squad Six
description: Concept D, The Hybrid. Dark navy, mint action, seasonal landscape, athletic display, human accountability.
colors:
  navy: "#071421"
  surface: "#112236"
  raised: "#192F45"
  text: "#E8EFF5"
  secondary: "#CAD7E3"
  muted: "#AFC1D1"
  mint: "#3BE9C9"
  mint-text: "#42ECCB"
  action-ink: "#042620"
---

# Squad Six v2.0.0 • The Hybrid

[Redesign ledger and release gates](../../docs/v2-design-roadmap.md) · [Component gallery](preview/Showcase.tsx) · [Tokens](src/theme/tokens.ts)

A person opens Home to find today's session, check in with up to five teammates and see what their contribution means. The workout comes first. The view should still make sense with no portrait, history, squad, connected device, points or sponsor.

## Visual rules

- Use the approved D source at exploration commit `156f640`, especially `hybrid.css`, `hybrid.js` and `ART.md` in `docs/home-exploration`. The mobile implementation owns one token set. The studies and their example accounts stay outside the app.
- `ThemeProvider` respects appearance, Bold Text and font failure. `Field` fixes illustrated or identity surfaces to navy, including in Light. Use `useTheme()` for all foregrounds. Deliberately soften D's white to honour the existing 16∶1 glare limit. Body contrast must reach 4.5∶1, significant boundaries and focus 3∶1.
- Mint marks the main action, today and the athlete. `accent` takes `onAccent`. `accentText` is the readable text version. Use `textSecondary` for context and `textMuted` for captions. Use `border` only for decorative rules and `borderStrong` for controls. Elevated surfaces are for separation or overlays. Keep content on the ground otherwise.
- Use text with status marks. A mint check confirms a completed workout. Live and Rest need explicit evidence. Plain portraits convey no recorded session and dashed seats show space. Missing data cannot establish inactivity. Use a squad photo when available and its initials on the shield otherwise.
- Use `success`, `warning`, `danger`, `info` with their soft backgrounds. Reserve warm metals for actual places or recognition. Preserve a numeric zero and distinguish unranked, unavailable and pending. Show points only at the level of certainty the server supplies.
- `Barlow Condensed ExtraBold Italic` sets the brand (24/30), daily title (46/52 or compact 36/42) and place (36/42). Upright Barlow covers timers (80/84), figures and screen titles. `Figtree` covers section headings (20/26), instructions (18/26), button actions (18/24), body (17/24), supporting text (15/21) and captions (13/18). Figures use tabular digits. Register individual files in [fonts](src/theme/fonts.ts). Preserve the system fallback.
- Use native text scaling. Prefer wrapping and stacking over squeezing. Above 1.25× the roster becomes two rows, rankings stack and the calendar uses short days. Don't cap paragraphs. Keep full accessible names when visual labels truncate. Test at 1.5× and the largest supported device setting.
- 4 pt rhythm with 2 pt adjustments, 20 pt sides, 24 pt section breaks, 12–16 pt inner gaps, 56 pt controls and 48 pt touch targets. Bar corners 14 pt, fields 12 pt. Use the 640 pt reading measure and 480 pt sheet width. Respect side insets and the measured safe area inside native tabs. Never position a workout control over scrollable results.
- `PressScale` uses a 0.975 spring and optional native haptics. Press feedback stays visible with reduced motion. Use 150 ms for local feedback, 210 ms for transitions, 300 ms for larger moves, 420 ms for recognition, the shared ease-out curve or the spring presets. Skip counting and transitions under Reduce Motion. Skeletons and seasonal prints stay still. No looping weather.
- Give each screen its own task. Keep timers and set entry clear at arm's length. In Squad, give faces room. In Standings, group place, scope, period and score. Keep privacy and deletion actions easy to find in Settings.

## Shared component inventory

Files are under `src/components` unless a feature or library is named. Reuse a native control when it already owns focus, validation, back behavior or platform semantics.

| Need | Implementation |
|---|---|
| Structure | Screen, SectionHeader, T, Card, Tile, Grid, ListGroup, ListRow, ShowMoreRow, Stat, MetricTile, ButtonRow |
| Actions and input | Button with icon, estimate, busy and destructive variants, IconButton, PressScale, TextField (including `inputMode="search"`), CityPicker, Choice, FilterChip, Pill, Segmented, native Switch, strength/NumberField |
| Navigation and overlay | Expo Router NativeTabs and Stack, theme/navigation, route modals for forms, Sheet for short local actions, native Alert for explicit confirmation and destructive prompts |
| Identity | Icon (SF and Android pairs), Photo, Avatar, SquadEmblem, SquadRoster, Badge, CertifiedMark, AthleteTitle, NameMarks |
| Progress | WeekCalendar, WeekBars, Progress for steps, Ring for labeled quantities, CountUp, CelebrationRing, Enter, goals/WeekStrip and FinishTrail |
| Competition | SeasonArt, RankSummary, ListRow, Trophy, standings/Podium, achievements/Cabinet, challenges/MedalLadder, progress/SeasonCard |
| Workout and activity | history/FeedRow and ActivityCard, strength/ExerciseCard, ExerciseDemo, PastSets, ProgressChart and GymDock, workout/MinuteLine, timer type, score, outcome and result cards |
| Feedback | NotificationToasts owns delivery and routing, Toast renders its contents. Loading, Skeleton, EmptyState, Notice with contextual retry for errors, offline and denied permission states |

## Seasonal assets

The four [First Light prints](assets/images/seasons/first-light) are original OpenAI image generator outputs for the approved study. The source record identifies the prompt, creator and 1,320 × 660 WebP exports. Copies match the study byte for byte. No external stock athletes, marks or demo squad emblems enter this collection. The brand icon is the existing app mark. Barlow and Figtree use SIL OFL 1.1, with the supplied notices in [licenses](assets/licenses).

[seasonPrint](src/theme/seasons.ts) takes a competition period ID. Use the server's period when known and the app's shared `currentSeason()` for a label while waiting. Never derive deadlines or scoring eligibility here. Winter uses ice blue, spring chartreuse, summer peach and fall amber. The same print and tint can be used by headers, banners, trophies, recaps, awards, announcements and shared images. Static Metro requires keep assets local, only resolving the displayed image. The export can contain all four files. There is no startup fetch for a collection.

Keep the initial collection immutable. Register a new edition by its first authoritative period and keep the old period-to-art mapping. Check archive rendering before any edition change. Test the selected image at the widest and narrowest crops. The left scrim protects text and the lower fade must end in the same navy as its parent.

## Preview

With the workspace dependencies installed, run from the repository root.

```sh
node scripts/preview-design.mjs
cd build/design
pnpm exec expo start --localhost --dev-client --port 8151
```

Open the development client on the simulator. Use the season tabs, portrait actions, native tabs, search input, confirmation and sheet. The generated project lives in ignored `build/`. It imports production components through Metro and replaces network adapters only in this preview. It never registers a production route, uses a real account or saves progress.

## Existing feature behavior to preserve

- Nutrition keeps the selected day, logged-day marks, remaining or over target, meal slot, time and estimates. Unit overrides apply across gym, body weight and distances. Preserve swipe, tap and typed ruler entry.
- Social keeps media failure fallbacks, readable counts, caption expansion and owner-only export. Respect the server's messaging permission. Keep mutual-follow checks, unread badges, conversation history after permission loss, long-press delete or report, deleted placeholders and the conditional composer.
- Core training and competition stay free. Do not surface health evidence, routes or precise locations in squad or shared content.
