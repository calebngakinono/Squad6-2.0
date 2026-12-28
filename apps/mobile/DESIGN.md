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
- Mint marks the main action, today and the athlete. Gold (`achievement`) is for what was won and for a new personal best. `accent` takes `onAccent`. `accentText` is the readable text version. Use `textSecondary` for context and `textMuted` for captions. Use `border` only for decorative rules and `borderStrong` for controls. Elevated surfaces are for separation or overlays. Keep content on the ground otherwise.
- Use text with status marks. A mint check confirms a completed workout. Live and Rest need explicit evidence. Plain portraits convey no recorded session and dashed seats show space. Missing data cannot establish inactivity. Use a squad photo when available and its initials on the shield otherwise.
- Use `success`, `warning`, `danger`, `info` with their soft backgrounds. Reserve warm metals for actual places or recognition. Preserve a numeric zero and distinguish unranked, unavailable and pending. Show points only at the level of certainty the server supplies.
- `Barlow Condensed ExtraBold Italic` sets the brand (24/30), daily title (46/52 or compact 36/42) and place (36/42). Upright Barlow covers timers (80/84), figures and screen titles. `Figtree` covers section headings (20/26), a few words posted on their own (`statement`, 21/28), instructions (18/26), button actions (18/24), body (17/24), supporting text (15/21) and captions (13/18). Figures use tabular digits. Register individual files in [fonts](src/theme/fonts.ts). Preserve the system fallback.
- Use native text scaling. Prefer wrapping and stacking over squeezing. Above 1.25× the roster becomes two rows, rankings stack and the calendar uses short days. Don't cap paragraphs. Keep full accessible names when visual labels truncate. Test at 1.5× and the largest supported device setting.
- 4 pt rhythm with 2 pt adjustments, 20 pt sides, 24 pt section breaks, 12–16 pt inner gaps, 56 pt controls and 48 pt touch targets. Bar corners 14 pt, fields 12 pt. Use the 640 pt reading measure and 480 pt sheet width. Respect side insets and the measured safe area inside native tabs. Never position a workout control over scrollable results.
- `PressScale` uses a 0.975 spring and optional native haptics. Press feedback stays visible with reduced motion. Use 150 ms for local feedback, 210 ms for transitions, 300 ms for larger moves, 420 ms for recognition, the shared ease-out curve or the spring presets. Blocks that come in use `landing()` from `components/enter`, never `.springify()` on its own: Reanimated's defaults make it shake. A page that is full at once slides in first and is filled then (`useArrived`): what is drawn while it moves makes it stumble. Skip counting and transitions under Reduce Motion. Skeletons and seasonal prints stay still. No looping weather.
- Give each screen its own task. Keep timers and set entry clear at arm's length. In Squad, give faces room. In Standings, group place, scope, period and score. Keep privacy and deletion actions easy to find in Settings.

## Original artwork

Pictures are ours: drawn for Squad Six in the style of the First Light landscapes. `artworkFor(name, period)` finds an achievement's print and `Print` shows it, as a ready-made picture up to 168 points wide, drawn live above that. `inked` says how much of it has its colors, from the ground up: 0 is a first proof in one ink, and that is how something looks that nobody has earned yet. What somebody has won stands on a shelf that runs past the edge of the page (`features/achievements/cabinet.tsx`), and all of it in their [trophy cabinet](#a-trophy-cabinet). It replaces the old `Trophy`. `Medal` is the coin of a challenge level. People are round (`Avatar`), squads are shields: `SquadAvatar` shows a squad's photo or its emblem in a shield, and replaces `SquadEmblem`. `Icon` draws our own signs (tabs, activities, seasons, the cup) and the phone's symbols by the same name prop: what is ours has a sign of ours, what every phone has keeps the phone's. A page with nothing on it yet shows a `Scene` through `EmptyState`, one that says what is missing, and a waiting page shows `Loading`, our sun behind a ridge. Sections and lists inside a page keep one line of words. A live workout draws its own picture with `Sunrise`: a mountain for every exercise, light for every logged set, and a sun that comes up while someone rests and once more over the finished range. A print that was just earned gets its colors with `PrintReveal`. Sources, style rules and performance are in [design/assets](../../design/assets/README.md), and every asset we have or still need is in the [manifest](../../docs/asset-manifest.md). No stock photographs, emoji or traced art.

## Shared component inventory

Files are under `src/components` unless a feature or library is named. Reuse a native control when it already owns focus, validation, back behavior or platform semantics.

| Need | Implementation |
|---|---|
| Structure | Screen (`header="picture"` lets the native header lie over a picture at the top), PictureHeader with `usePictureHeader` (that header: clear over the picture, closed before words pass under it, with the page's name once the large one has gone by, and in light mode still white while the picture's navy lies under it. `FeedList` takes it with `picture`), AbovePicture (the navy over such a picture while the page is pulled down, with our own spinner on iPhone, because the system's would lie behind the picture. `Screen` and `FeedList` draw it themselves), SeasonScene (a season's print from edge to edge with words at its foot), LanternLake (a squad's lanterns with words on the near shore), Summit (the first three of a board on three ledges, in the place of their season), Poster with PosterFact and PosterFoot (a picture that leaves the app), Facts (a few numbers and what each counts), ArtScreen (this season's print, a few words and the actions, for a screen with one thing to say), SectionHeader, SectionLink (a heading that opens more of its section, with the most important thing in it at its end), Ruled (a section on the plain ground, with a thin line over it instead of a card around it), T, Card, ListGroup, ListRow, MessageRow (one conversation in a list), ShowMoreRow, Stat, MetricTile, ButtonRow (equal halves, and at large text each button as wide as its words). For guided setups (onboarding, training) Stage, Landscape, Statement, StepHeading, Points and OneAtATime |
| Actions and input | Button with icon, estimate, busy and destructive variants, IconButton (`unread` puts a count on its sign), PressScale, TextLink, TextField (including `inputMode="search"`, with a `leading` icon and a hidden label), PasswordField, CodeField (six digits from an email, or any other code of fixed length), MessageField (one rounded field that grows, with its send button inside, for a `footer`), CityPicker, ChoiceGroup with Choice (the written-out answers to one question, as one list, or `across` the screen for a week or a scale), Pick (shows the current choice in the page's own words and opens the system's sheet to change it), FilterChip (the same as a small pill), Pill (`round` for one letter or digit, seven in a row for a week), Segmented, native Switch, strength/NumberField |
| Navigation and overlay | Expo Router NativeTabs and Stack, theme/navigation, pages with the `sheet` options for forms and short tasks, native Alert for explicit confirmation and destructive prompts |
| Identity | Brand (mark and name), Icon (our signs, and the phone’s symbols with their Android match), Avatar, SquadShield and squads/SquadAvatar, SquadRoster (the squad in a row of small portraits, on Home and after a workout) and SquadPortraits (large, three by two, on its own page), Badge, CertifiedMark, AthleteTitle, NameMarks |
| Progress | WeekCalendar, WeekBars, Progress for steps, Ring for labeled quantities, CountUp, Enter, PrintReveal (a new print gets its colors) |
| Competition | Summit, CupStand (a cup in front of the season it was won in) and Plaque (who won it, under it), standings/BoardTitle, standings/MyPlace (your place between the two next to it), standings/BoardRow (also for the squad and you on Home) and standings/PastSeason, SeasonPlace (a season by day or by night, for what stands in it: Summit or Moonrise, a month's winners), CupCard (a title that waits to be opened, on Home), SeasonArt, Print, Medal, achievements/Cabinet, recaps/SeasonRange (a whole season as a range of its weeks) and recaps/LookBack (the same as a card on Home, when a season of mine is over), challenges/Climb and challenges/WeekChallenges, LanternRow, progress/SeasonCard |
| Workout and activity | strength/Athlete (what a plan trains), MusclePicture (the same, close up on one exercise), Beside (a short list with the athlete next to it), SessionView (a workout before it starts), ProgramWeek and WeekLanes (the coming sessions on their days, side by side or as a list), ExerciseRow (an exercise in a list, opening its sets in place), SetTable (the sets of a plan, to change them), live/LiveWorkout and its parts WorkoutBand, SetChips, Dial, WorkoutDock and WorkoutClock (see The live workout), workout/Sunrise, workout/finish/AfterWorkout (the end of every workout) and its parts Dawn, SeasonDawn, NewAwards, WhatYouDid and Measured (see After the workout), workout/import/AddWorkout (one from another app: the question, then its end) and FoundWorkouts (the ones that wait, on Home), history/FeedRow and WorkoutRow (one finished workout in a list), LatestWorkouts, MonthHeading, SeasonOpening, ExerciseHero (the top of an exercise: its muscles close up, and the clip over them), ExerciseLine (an exercise in a list to look through or choose from), LadderView, ProgressChart, score and outcome cards, WorkoutPoster, AchievementPoster and RecapPoster (the pictures that leave the app), ShareSheet (such a picture, what to put on it, and the ways to share it), social/PostCard, and in it social/PostedWorkout, PostedLevel, PostedAchievement and PostedSeason (the same things in a post) |
| Feedback | NotificationToasts owns delivery and routing, Toast renders its contents. Loading, Skeleton, EmptyState, Notice with contextual retry for errors, offline and denied permission states |

## Seasonal assets

The four [First Light prints](assets/images/seasons/first-light) are original OpenAI image generator outputs for the approved study. The source record identifies the prompt, creator and 1,320 × 660 WebP exports. Copies match the study byte for byte. No external stock athletes, marks or demo squad emblems enter this collection. The brand icon is the existing app mark. Barlow and Figtree use SIL OFL 1.1, with the supplied notices in [licenses](assets/licenses).

[seasonPrint](src/theme/seasons.ts) takes a competition period ID. Use the server's period when known and the app's shared `currentSeason()` for a label while waiting. Never derive deadlines or scoring eligibility here. Winter uses ice blue, spring chartreuse, summer peach and fall amber. The same print and tint can be used by headers, banners, trophies, recaps, awards, announcements and shared images. Static Metro requires keep assets local, only resolving the displayed image. The export can contain all four files. There is no startup fetch for a collection.

Keep the initial collection immutable. Register a new edition by its first authoritative period and keep the old period-to-art mapping. Check archive rendering before any edition change. Test the selected image at the widest and narrowest crops. Compose a new print like the four: dark ground at the left edge, the sun seven tenths across. Guided setups walk from one to the other, and that walk is the only time a print moves. The left scrim protects text and the lower fade must end in the same navy as its parent.

## The athlete

[Athlete](src/features/strength/athlete/athlete.tsx) shows which muscles something trains. Half is a woman from the front and half a man from the back, without a face. Keep it that way: it stands for anyone, and one figure shows both sides. Full mint is what an exercise is for, dimmer mint what helps. Amber marks a joint to go easy on. Light only what the exercise library or the person's own answer says, and always put the words next to it. It is also what stands in for a clip that is missing, loading or broken, so the top of an exercise is never empty. The outlines are adapted from react-native-body-highlighter under MIT, with the notice in [paths.ts](src/features/strength/athlete/paths.ts).

## The squad's page

The [Squad tab](src/app/(tabs)/squad/index.tsx) is about six people, not about a score. Keep these:

- [LanternLake](src/components/lantern-lake.tsx) has one lantern for every athlete, in the order of the portraits below it. Training lights yours. When everybody has shown up, the sun rises. The line under the squad's name says the same in words.
- People come first, points last: who wants to join, the six and how today went for each of them, what was said last, everybody's week under the days they agreed on, what they did lately, and then where the squad stands.
- Someone who hasn't trained is "Not yet", never late, missing or behind. A week counts days, and days past the goal still count.
- An open place is a place. It says so and invites, on the lanterns as an empty hook.
- Summaries only. A teammate sees activity, minutes and points, never a route, a distance or anything from Apple Health.
- Every lamp and every tick comes from the server's list of workouts. If it can't be read, the page shows no lamp rather than an unlit one.
- From 1.5× text the portraits become a list, and the week's numbers move above its days.
- What a squad agrees on is a week, and each day in it is one thing: `together` (six lights in a huddle), `training` (an open disc, the one that is filled in once somebody has trained) or `rest` (a crescent moon, in `info`). The same signs stand over the week, on the page to agree on and in its editor. Use them for planned days only.
- An agreement is social. It never touches points or money. The page shows who has agreed and only counts the others.
- Leaving, removing, handing over and replacing the code each ask once more and say what will happen, by the server's rules (`features/squads/view.ts`).
- Somebody who is alone in a squad has one thing to do, so the invitation stands above the empty places. From two people on they come first, and the button is a quiet one.

## Coming into a squad

[SquadTop](src/features/squads/squad-top.tsx) opens every page about one squad: its lanterns, its name on the shore, its emblem. Keep these:

- An invitation hangs a small teal sign, "You?", on the first open hook. Teal means you. Once somebody has asked, their own lantern hangs there, dark.
- For outsiders every member's lantern is lit (`lampsOutside`). Who has trained today is the squad's own business.
- The code is looked up with its last character. What it means for this person (`doorOf`) decides the lanterns, the words and the one action. A page never offers what the server would refuse.
- Say who decides and where the answer will show up. Promise a notification only for what the server really sends.
- [CodeField](src/components/code-field.tsx) takes any code of fixed length (`CodeKind`). It ignores characters that can't be in it and finds the code in a pasted message.

## The standings

The [Standings tab](src/app/(tabs)/standings/index.tsx) answers three questions in this order: who leads, where am I, and what does it take. Keep these:

- [Summit](src/components/summit.tsx) puts the first three on three ledges of one dark rock, before the place of the season the points were earned in. The ledges differ in height, never in width, and equal places stand equally high. A free ledge keeps its number.
- The light says what kind of board it is: the sun for a season, the moon for a month, the stars for all time. It comes up behind first place once, when the board has been read, and nothing on the page moves for it.
- The three pictures are what people came for, so gold, silver and bronze are only the inks of the numbers. The medals in `theme/tokens.ts` are flat, without shine.
- Your own place comes next, as the largest number on the page, with whoever is just above and just below you. Then the rest: five rows, and the ones around you.
- Places, equal places, movement and "more to pass" come from the server. The page never works out a place itself. It says why somebody has no place and what would give them one.
- The title is the choice. "Winter ’27" and "Denver" open the lists they come from, so there is no second row of filters.
- Practice is called practice. It has no countdown and promises no title, and it never becomes official later.
- Above 1.25× text the names on the ledges stop growing, so the table starts with first place again.

## The Hall of Fame

The [Hall of Fame](src/app/hall-of-fame.tsx) shows who won, the latest season first. Keep these:

- [CupStand](src/components/cup-stand.tsx) puts the champion's cup on a rock in front of the season it was won in: the approved landscape, not a new drawing of it. The light comes over the first cup of a visit, from the side the sun is on, and that is all that moves. The rest of the page doesn't wait for it. On a title's own page it only comes over a new one.
- A cup that nobody has won stands in the dark, in the same place. Under it is when it is decided, or that this season has no titles. It never promises one.
- The champion is the largest thing under the picture. Then come the others, my own place among them in teal, wherever it was.
- A season before the latest one is a print with its first three beside it. The name of a season leads to its final standings.
- One board at a time, with the title, the place and the switch of the standings. It opens on the board somebody came from.
- Titles belong to the city I live in now, final standings to the one I had then. Where they are two different ones, the page doesn't mix them, and the standings use the name of the city they were ranked in.
- Whoever hides their achievements isn't named. The page says that somebody isn't shown.
- Gold, silver and bronze for numbers come from `useTheme().medal`. They are darker on a light page, so they can be read there.

## An achievement's page

[One achievement](src/app/achievement/[id].tsx) is about the picture somebody has earned. Keep these:

- The print is as wide as the page and comes first. Its name, the day and what it takes stand under it, then what goes with it: the workout, the badge next to a name, what comes next, and who in the squad has it.
- A title is its cup on the rock of the Hall of Fame, in its metal and its season, with the [plaque](src/components/plaque.tsx) under it.
- Something that isn't earned yet has the same page. Its colors go as far as somebody has come, and the line under its name says it in words: "34 so far, 16 to go".
- A new award of mine waits as a proof and gets its colors once, when it is opened ([opened.ts](src/features/achievements/opened.ts)). After two weeks it simply has them.
- What goes with it comes in at once, after the print. What can't be read is left out.
- Numbers and dates are the server's, as they were when it was earned.

## A trophy cabinet

[Everything an athlete or a squad has won](src/app/cabinet/[id].tsx) is behind the title of every shelf. Keep these:

- Cups stand side by side on one [mantel](src/components/mantel.tsx), each in front of the season it was won in, the latest season first and in it the best place. Without a title there is no mantel: never an empty cup, never a promised one.
- Under it is a wall with one place for everything that can be earned. A first proof hangs where something is missing. The next one of a row has its colors as far as I have come.
- What is missing shows only on my own wall and on my squad's. Somebody else's has what they earned, nothing more.
- A monthly award I don't have hangs there only while the month gives awards. A month of practice promises nothing.
- What was earned more than once is one print, with the one before looking out from under it. Every time has its own page.
- The [shelf](src/features/achievements/cabinet.tsx) on a profile, a squad's page and the Squad tab is the short form: what is new first, then the best kinds.

## A month's awards

[Who won a month](src/app/monthly-awards.tsx) is behind the medal of its standings and behind every monthly award. Keep these:

- The squad and the athlete of the month stand on the stone of the trophy cabinet in front of the moon, equally high: neither is a place on a board. Three at most, when an award is shared. The night behind them is the one of that month's standings ([SeasonPlace](src/components/season-place.tsx)).
- The other awards are rows: the print, who, and what it was won with. Then what my own squad did, and the months before.
- The month under way shows its awards as first proofs with what each takes, and the day they are given. A month of practice shows none and says so.
- Winners, numbers and dates are the server's. A name that is missing may be somebody who hides their achievements, so the page never says that nobody won.

## A season to look back on

[The season recap](src/app/recap.tsx) is somebody's season, or their squad's, as one place. Keep these:

- [SeasonRange](src/features/recaps/season-range.tsx) has a mountain for every week with a workout, as high as that week's workouts. A week without one is a gap, and nothing says that it was missed. What is still to come is open land.
- The sun is behind the best week. One sentence explains the picture, and the rows below it say the same in words.
- The heights compare somebody's weeks with each other and never with anybody else's. One workout is already a hill.
- The best cup of the season stands in front, on the side the sun is not, and in the dark until it has been opened.
- It opens with the season that has just ended, for four weeks. Only seasons somebody was there for can be chosen.
- [SeasonPicture](src/features/recaps/picture.tsx) is what others see of it, drawn from one small card: in the exported picture in the poster's units, in a post as wide as the screen. The server writes the card of a post, and weekly counts leave the phone only as heights.
- The numbers, the places and the awards are the server's. A squad's recap has totals and never says who did how much.

## Announcements on Home

[Home](src/features/home/announcement.tsx) says when something was won or decided, right under the day's workout. Keep these:

- One thing at a time: a title of mine or my squad's, then another new award, then a season of mine that is over, then a season or a month that was decided.
- Two of them are cards with a whole landscape. A title is [the cup in the dark](src/components/cup-card.tsx) in its season, and a season that is over is [the range of my own weeks](src/features/recaps/look-back.tsx). Everything else is one row with its print.
- Looking at it is enough to make it go away, and after two weeks it goes by itself. Nothing announces what can't be won.
- What can't be read isn't announced, and Home says nothing about it.

## The week's challenges

The second half of the [Squad tab](src/app/(tabs)/squad/index.tsx) is about this week: how much time is left, what comes next, and what it pays. Keep these:

- [Climb](src/features/challenges/climb.tsx) stands in the same night and the same place as the squad's lanterns. Going from one half of the tab to the other changes the picture, and nothing below it moves.
- A level is a mountain in its metal. The light comes down from the summit as far as somebody is, like in a workout. As many mountains as the server has levels, each with its name at its foot.
- The large words are the time that is left, and the line under them is the one next step: "1 more counted workout to Bronze". Whoever isn't in this week reads when they can be.
- A level that isn't reached is a proof of its medal. Only the highest one pays, so only that one says "earned".
- What the squad does together hangs from the line over it: a lantern for everybody who was there when the week began. The server counts them and doesn't say who, and neither does the page.
- One button for the page. It joins everything that is open. For somebody who is in this week, next week is a quiet link at the end of the page, because it must not outshout the week under way.
- Levels, progress and points come from the server. Distances are in the athlete's own units, what is done rounded down and what is left rounded up, so nothing looks finished before it is.

## The live workout

[LiveWorkout](src/features/strength/live/live-workout.tsx) is read from the floor, with one hand free and little patience. Keep these:

- One exercise on the screen. Its numbers are the largest thing under the name, and − and + are next to them, so most sets need no keyboard.
- The action is always at the bottom and says which set it means: Log set 2, Start set 1, Stop set 1. A second tap within a moment does nothing.
- The picture at the top keeps its height whatever it shows, so nothing under it moves when a rest starts or ends. During a set it is the exercise, between sets the workout itself. Scrolled up, its time stands in the bottom bar.
- The picture moves once a second, with the figures. White figures stand in its sky, so every season's sky keeps 3∶1 behind them.
- What stands on the screen is what gets logged, also for someone who leaves in the middle of a correction.
- The screen stays on until ten minutes after the last set. The end of a rest buzzes and makes its sound, for a phone that lies on a bench. Someone who is on another screen or in another app also gets a banner that leads back. Sound and banner need the permission for notifications, which is asked for once, when a gym workout starts.

## The way back to a workout

[WorkoutBar](src/features/workout/bar/workout-bar.tsx) stands above the tab bar of every tab for as long as a workout is open. Keep these:

- It says one thing in two short lines, what is next, and shows one figure, the time or the rest that is left. It leads back and does nothing else: pause and finish are in the workout.
- Its mountain and sun are the workout's own, so a glance is enough. It has one height and its text grows only a little.
- It never covers anything for good. Every tab asks `useAboveTabs` how much of its bottom is taken, and its last row and pinned button stand clear.
- While it is in sight, the end of a rest needs no banner.

## After the workout

[AfterWorkout](src/features/workout/finish/after-workout.tsx) is the end of every workout, logged here or added from another app. It celebrates with what the person did, and nothing else. Keep these:

- The picture is the workout's own range. The sun comes up over it once, when the workout was finished a moment ago. Opened later, everything stands where it belongs.
- A run or a class has no sets to build mountains from. It stands in its season's landscape, in the season it was done.
- Whether a workout from another app was theirs is asked on this same page, while its landscape lies in the night. Yes lifts the night. The question stands directly above its answers, also at the largest text, and Share and Done wait a moment, so a second tap can't land on them.
- Before it is added, the page promises only what the server's rules for that day allow. What it doesn't know it leaves out.
- One thing after another: the sun, the points, then the page. [useOpening](src/features/workout/finish/dawn.tsx) is the one clock for all of it, and it starts with the first frame that is really on the screen.
- What it earned comes first, then what is new because of it, the week, the squad, and at the end how the points add up and what was logged and measured. Points always come from the server. A page without points says why in the same calm voice.
- With bad reception it shows what the phone knows and never moves what is being read.

## Posts

[PostCard](src/features/social/post-card.tsx) is every post, in the feed and on its own page. Keep these:

- One order: who, the picture from edge to edge, the words, likes and comments. A workout, a level, an achievement and a season are pictures like a photo. No cards, only a thin line between two posts.
- A workout from the gym has [mountains of its own](src/features/social/posted-range.tsx), drawn like the workout itself: one for every exercise, as high as it had sets. A level is one mountain in its metal, at night. Any other workout stands in its season's landscape. None of them moves.
- They show what the server wrote on the card and nothing else. The mountains don't say which exercises they were.
- A few words without a picture are a `statement`. "More" stands only under words that are clearly longer than what is shown.
- Somebody new can be followed at their name in Trending and Your city. At large text sizes that stands on its own line, so the name keeps its room.
- The heart, the bubble and the share sign are the phone's own, because people know them.
- A change to a post reaches every place that shows it (`patchFeeds`), at once, and is taken back if the server refuses it.
- A post opens at its comments for whoever tapped on them. While somebody writes, the last comment stays right above the field.

Writing one ([social-new](src/app/social-new.tsx)) is the post itself, not a form about it:

- The page has the post's order and draws with its parts. Shape and size come from [look](src/features/social/look.ts), for both. What the composer shows is what the others get.
- One thing goes into a post. What can go in stands in the bar at the thumb, and Post is always there. Something shared from its own page stays what the post is about, without the bar.
- Who can see it stands under the name, where the post says it later. What stays with the athlete is said in one line under the words.
- With only words the keyboard is up at once. With a picture the whole post is to be seen first.
- Nothing is lost by accident: leaving asks once, sending can be stopped, and after an error everything is still there.
- Right after a workout Social asks for that one, by name, for 12 hours. Otherwise it asks what somebody trained.
- The camera and the library stay the phone's own. Somebody who has just refused one isn't told about it until they try again.

## The pictures people share

[Poster](src/components/poster.tsx) is the frame of every picture that leaves the app: art above, a name on dark ground, facts, and the app's mark. They are made for people who don't know it. Keep these:

- 1,080 × 1,350 pixels on every phone, laid out in its own units. Its words don't follow this phone's text size. Try any change with a name of forty letters.
- [A workout](src/features/history/poster.tsx) has one figure in the sky, and only what is true: the distance the phone measured, else the points it earned, else the time. It never says that something earned no points. Never a route, a place or a heart rate. Try it with a four-digit figure.
- [An achievement](src/features/achievements/poster.tsx) is its own print out to all four edges ([Bleed](src/components/print.tsx)), without its number, because its name says it. Name, owner and date stand on the print's ground, in the cream every print has for its words, and so does Squad Six. A new print has to leave its lowest fifth dark for them. In a post it is the same picture, as wide as the screen.
- [A season](src/features/recaps/poster.tsx) is the range of its weeks on the season's own ground, with only what somebody chose: up to three numbers, the awards, places. Places start switched off, because they name the city, and a season of practice has none. An award that waits to be opened isn't on it. The less is chosen, the higher the land stands. In a post it is the same picture, as wide as the screen and without the name that already stands above it. Very large text stands over it, on the page.
- [An invitation](src/features/squads/invite-poster.tsx) works without the app and without a link. The code is large enough to read in a chat. It says how many people there are and never who.

## Preview

With the workspace dependencies installed, run from the repository root.

```sh
node scripts/preview-design.mjs
cd build/design
pnpm exec expo start --localhost --dev-client --port 8151
```

Open the development client on the simulator. Use the season tabs, portrait actions, native tabs, search input and confirmation. The generated project lives in ignored `build/`. It imports production components through Metro and replaces network adapters only in this preview. It never registers a production route, uses a real account or saves progress.

## Existing feature behavior to preserve

- A sheet over the tabs takes the `sheet` options (`components/sheet-close`) in the root layout. They give it a header and a way out from the start. A screen that turns its own header on later gets neither: iOS rebuilds it and leaves them out. Set only the title in the screen, and `SheetClose` with "Close" or "Done" when there is nothing to cancel.
- Never open one of the phone's own sheets (sharing, photos) over React Native's `Modal`. Closed at the wrong moment, the modal stays as an empty layer that swallows every touch. A page with the `sheet` options doesn't.
- Nutrition keeps the selected day, logged-day marks, remaining or over target, meal slot, time and estimates. Unit overrides apply across gym, body weight and distances. Preserve swipe, tap and typed ruler entry.
- Social keeps media failure fallbacks, readable counts, caption expansion and owner-only export. Respect the server's messaging permission. Keep mutual-follow checks, unread badges, conversation history after permission loss, long-press delete or report, deleted placeholders and the conditional composer.
- Core training and competition stay free. Do not surface health evidence, routes or precise locations in squad or shared content.

## Native gallery verification · 22 December 2026

The isolated preview must set its own route context. Copying the monorepo's production entry into the generated project opened the [Expo welcome page](../../docs/v2-review/ios/system-before.png). The generated entry now registers ExpoRoot against the preview’s own app directory. Regenerate the gallery and restart Metro if an older generated project exists. The actual app entry is unchanged.

| iOS gallery | Workout sheet | Ranking, trophies and timer |
|---|---|---|
| ![Winter gallery running on iOS](../../docs/v2-review/ios/system-winter.png) | ![Workout controls on iOS](../../docs/v2-review/ios/system-sheet.png) | ![Trophies and workout on iOS](../../docs/v2-review/ios/system-awards.png) |

An iPhone 17 simulator running iOS 27.2 loaded S6 Dev with the proposed security lockfile and the source of #218 plus this entry fix. Maestro switched between all four landscapes, opened and dismissed the sheet, then scrolled to the awards and timer. These are scaled iOS screenshots with isolated records. The gallery is independent of the authenticated app. Physical devices and native Android are still outstanding.

## Fields, the keyboard and the pinned button

`Screen` keeps the focused field in view together with its label and message, and lifts a pinned button to 16 pt above the keyboard. Put the one action of a form in `footer` and leave links in the body. An action that has nothing to do with the field, like Start under a plan whose weights can be changed, gets `footerWhileTyping={false}`: it would jump to where the finger just was. Don't wrap a screen in `KeyboardAvoidingView`. Android is unchanged and still untested.

A part that opens, or that a page opens at, comes into sight with `useReveal` ([in-sight](src/components/in-sight.ts)). Never call `scrollTo` for that yourself: the header, the footer and the keyboard change the page's height a moment later, and a scroll that is under way then stops early. `useReveal` waits for the keyboard and looks again afterwards. It gives way as soon as somebody scrolls.

Check every form with the software keyboard open. Focus each field, send something wrong, and look at the settled frame on the smallest phone and with larger text. Maestro calls a field visible when only a sliver of it shows, so look at the captures. `preview/flows/sign-in.yaml` walks through the sign-in forms. [Results and sizes](../../docs/v2-review/authentication.md#checks).

This replaces the fix from #218 ([before](../../docs/v2-review/ios/keyboard-before.png), [after](../../docs/v2-review/ios/keyboard-after.png), [Next](../../docs/v2-review/ios/keyboard-next.png)), which brought the field into view but not its message, and could leave the button touching the keyboard when a screen opened with a field already active.
