# Asset manifest

Written from [`design/assets/manifest.mjs`](../design/assets/manifest.mjs) by `node design/assets/docs.mjs`. Change it there. Style rules, how to draw and performance: [`design/assets/README.md`](../design/assets/README.md).

| Status | Assets |
| --- | ---: |
| In the app | 147 |
| Drawn, not shown yet | 3 |
| In the app, to be replaced | 0 |
| To be drawn in code | 1 |
| Needs an image generator or illustrator | 6 |

## Seasonal landscapes

The face of a season. The first collection, First Light, is approved and is the reference for everything below.

|  |  |
| --- | --- |
| **Placement** | Home, onboarding, the training program, training history, workouts in Social posts, adding a workout from another app and the page after it. Behind the latest champions in the Hall of Fame, the cups of a trophy cabinet and a new title on Home |
| **Dimensions** | 1,320 × 660 px in the app. Originals 1,774 × 887 px |
| **Format** | WebP. Near-lossless originals in `design/assets/originals/first-light` |
| **Transparency** | No |
| **Provenance** | Original. Made with OpenAI's image generator for the Concept D study in December 2026, from our own prompts, and approved by Caleb. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Winter | A glaciated summit with snow blowing off the top, a vermilion sun behind it, small firs in the dark foreground. | In the app | [alpine.webp](../apps/mobile/assets/images/seasons/first-light/alpine.webp) |
| Spring | Fresh green hills around a turquoise stream, an apricot sun over the ridge, blossom at the right edge. | In the app | [spring.webp](../apps/mobile/assets/images/seasons/first-light/spring.webp) |
| Summer | A sandstone headland over a deep blue ocean, coral sun, breakers and a windswept tree. | In the app | [summer.webp](../apps/mobile/assets/images/seasons/first-light/summer.webp) |
| Fall | A trail through red maples and orange aspens, violet peaks under a honey-gold sun. | In the app | [fall.webp](../apps/mobile/assets/images/seasons/first-light/fall.webp) |

## Seasonal landscapes, upright

The same four places composed for a phone held upright. The wide originals lose their subject when cropped that narrow.

|  |  |
| --- | --- |
| **Placement** | 9:16 share pictures, the opening of a season, store pictures (website phase) |
| **Dimensions** | Master 2,160 × 3,840 px, 9:16. Subject inside the middle 4:5, lower third quiet for words |
| **Format** | PNG master, WebP in the app at 1,290 px wide |
| **Transparency** | No |
| **Provenance** | None yet. Use the prompts below with the approved prints as the style reference. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Winter, upright | Winter's place seen from lower down, with the sun in the upper half. | Needs an image generator or illustrator | [Prompt](#upright-winter) |
| Spring, upright | Spring's place seen from lower down, with the sun in the upper half. | Needs an image generator or illustrator | [Prompt](#upright-spring) |
| Summer, upright | Summer's place seen from lower down, with the sun in the upper half. | Needs an image generator or illustrator | [Prompt](#upright-summer) |
| Fall, upright | Fall's place seen from lower down, with the sun in the upper half. | Needs an image generator or illustrator | [Prompt](#upright-fall) |

## Achievement badges: workouts

One mountain, seen from further up at every milestone. The number is part of the print.

|  |  |
| --- | --- |
| **Placement** | Trophy cabinet, achievement screen, next achievement in the profile |
| **Dimensions** | Drawing at any size, 4:5. Small picture 168 × 210 px, for up to 56 × 70 points. Medium picture 372 × 465 px, for a shelf or a wall, 124 × 155 points. First proofs in two inks, for dark and light pages, 372 × 465 px |
| **Format** | Drawing as JSON paths for `react-native-svg`, small and medium picture as WebP |
| **Transparency** | Yes, outside the uneven block edge |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| 1 workout | The valley before sunrise. The sun's edge shows behind the hills and stars are still out. | In the app | `assets/art/prints/workouts_1` |
| 5 workouts | A trail leads toward the mountain in the first warm light. | In the app | `assets/art/prints/workouts_5` |
| 10 workouts | A river winds through the firs below the snow. | In the app | `assets/art/prints/workouts_10` |
| 25 workouts | The tree line. Two tall firs frame the summit. | In the app | `assets/art/prints/workouts_25` |
| 50 workouts | A still lake that mirrors the summit and the sun. | In the app | `assets/art/prints/workouts_50` |
| 100 workouts | The foot of the face. The summit fills the sky. | In the app | `assets/art/prints/workouts_100` |
| 250 workouts | On the ridge, in rose and plum evening light. | In the app | `assets/art/prints/workouts_250` |
| 500 workouts | Above the clouds. Only summits show. | In the app | `assets/art/prints/workouts_500` |
| 1,000 workouts | The top: six stacked stones in front of the whole sun. | In the app | `assets/art/prints/workouts_1000` |

## Achievement badges: weeks in a row

One fir for every week. Thirteen weeks fill a season's ridge, and four ridges make a year.

|  |  |
| --- | --- |
| **Placement** | Trophy cabinet, achievement screen, next achievement in the profile |
| **Dimensions** | Drawing at any size, 4:5. Small picture 168 × 210 px, for up to 56 × 70 points. Medium picture 372 × 465 px, for a shelf or a wall, 124 × 155 points. First proofs in two inks, for dark and light pages, 372 × 465 px |
| **Format** | Drawing as JSON paths for `react-native-svg`, small and medium picture as WebP |
| **Transparency** | Yes, outside the uneven block edge |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| 4 weeks strong | Four firs in the snow at dusk. | In the app | `assets/art/prints/streak_4` |
| 8 weeks strong | Eight firs on a spring meadow. | In the app | `assets/art/prints/streak_8` |
| 12 weeks strong | Twelve firs above a summer sea. | In the app | `assets/art/prints/streak_12` |
| 26 weeks strong | Half a year: 26 firs on a winter and a spring ridge. | In the app | `assets/art/prints/streak_26` |
| 52 weeks strong | A year: 52 firs on four ridges, one in each season's color. | In the app | `assets/art/prints/streak_52` |
| 104 weeks strong | Two years: 104 firs on eight ridges. | In the app | `assets/art/prints/streak_104` |

## Achievement badges: the squad

Six summits for six people. The same range every time, with daylight coming further down.

|  |  |
| --- | --- |
| **Placement** | The squad's trophy cabinet, achievement screen |
| **Dimensions** | Drawing at any size, 4:5. Small picture 168 × 210 px, for up to 56 × 70 points. Medium picture 372 × 465 px, for a shelf or a wall, 124 × 155 points. First proofs in two inks, for dark and light pages, 372 × 465 px |
| **Format** | Drawing as JSON paths for `react-native-svg`, small and medium picture as WebP |
| **Transparency** | Yes, outside the uneven block edge |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| 50 squad workouts | First light on the two highest summits. | In the app | `assets/art/prints/squad_workouts_50` |
| 100 squad workouts | Light reaches all the high summits, under a violet sky. | In the app | `assets/art/prints/squad_workouts_100` |
| 250 squad workouts | Daylight is halfway down the range. | In the app | `assets/art/prints/squad_workouts_250` |
| 500 squad workouts | The whole range in the light, the sun between the summits. | In the app | `assets/art/prints/squad_workouts_500` |
| 1,000 squad workouts | Six golden summits under a full sun. | In the app | `assets/art/prints/squad_workouts_1000` |

## Achievement badges: special

Marks something that can't be earned again. The only print in the app's own mint.

|  |  |
| --- | --- |
| **Placement** | Trophy cabinet, achievement screen (with the athlete's number) |
| **Dimensions** | Drawing at any size, 4:5. Small picture 168 × 210 px, for up to 56 × 70 points. Medium picture 372 × 465 px, for a shelf or a wall, 124 × 155 points. First proofs in two inks, for dark and light pages, 372 × 465 px |
| **Format** | Drawing as JSON paths for `react-native-svg`, small and medium picture as WebP |
| **Transparency** | Yes, outside the uneven block edge |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Founding athlete | One line of footprints across untouched snow, in mint. | In the app | `assets/art/prints/founding_athlete` |

## Monthly awards

A month is a moon. The month and year are set into the print on the achievement screen.

|  |  |
| --- | --- |
| **Placement** | Trophy cabinet, achievement screen, a month's awards, and Home as long as a new one waits to be opened |
| **Dimensions** | Drawing at any size, 4:5. Small picture 168 × 210 px, for up to 56 × 70 points. Medium picture 372 × 465 px, for a shelf or a wall, 124 × 155 points. First proofs in two inks, for dark and light pages, 372 × 465 px |
| **Format** | Drawing as JSON paths for `react-native-svg`, small and medium picture as WebP |
| **Transparency** | Yes, outside the uneven block edge |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Athlete of the month | One lamp near the summit, in front of the full moon. | In the app | `assets/art/prints/athlete_of_the_month` |
| Squad of the month | Six lamps in a line up the ridge. | In the app | `assets/art/prints/squad_of_the_month` |
| Most consistent | Every phase of the moon in an arc over the mountain. | In the app | `assets/art/prints/most_consistent` |
| Most improved | The moon grows as the ridge climbs. | In the app | `assets/art/prints/most_improved` |
| Most improved squad | Six geese rise across the moon. | In the app | `assets/art/prints/most_improved_squad` |
| Unbroken squad | Six lanterns on one line, all lit. | In the app | `assets/art/prints/unbroken_squad` |
| Rookie of the month | A young fir under the first crescent. | In the app | `assets/art/prints/rookie_of_the_month` |
| Perfect month | The full moon and its reflection, both whole. | In the app | `assets/art/prints/perfect_month` |

## Championship trophies: the place

Where a season's cup stands. A title won in fall always stands in fall.

|  |  |
| --- | --- |
| **Placement** | Behind every cup: trophy cabinet, achievement screen |
| **Dimensions** | Drawing at any size, 4:5. Small picture 168 × 210 px, for up to 56 × 70 points. Medium picture 372 × 465 px, for a shelf or a wall, 124 × 155 points. First proofs in two inks, for dark and light pages, 372 × 465 px |
| **Format** | Drawing as JSON paths for `react-native-svg`, small and medium picture as WebP |
| **Transparency** | Yes, outside the uneven block edge |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Winter | Between two snow peaks, in front of the vermilion sun. | In the app | `assets/art/places/winter` |
| Spring | On a green hill under blossom, with an apricot sun. | In the app | `assets/art/places/spring` |
| Summer | On a headland over the sea, with a coral sun. | In the app | `assets/art/places/summer` |
| Fall | Above red and orange trees, with maple leaves in the wind and a gold sun. | In the app | `assets/art/places/fall` |

## Championship trophies: the cup

Tells the title at a glance: open or with a summit lid, plain or fluted, in gold, silver or bronze.

|  |  |
| --- | --- |
| **Placement** | In front of the season's place: trophy cabinet, achievement screen. In front of its landscape: Hall of Fame, trophy cabinet, a new title on Home |
| **Dimensions** | Drawing at any size, 4:5. Small picture 168 × 210 px, for up to 56 × 70 points. Medium picture 372 × 465 px, for a shelf or a wall, 124 × 155 points. First proofs in two inks, for dark and light pages, 372 × 465 px |
| **Format** | Drawing as JSON paths for `react-native-svg`, small and medium picture as WebP |
| **Transparency** | Yes, everything but the cup |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| City | An open cup. First, second and third place in gold, silver and bronze. | In the app | `assets/art/cups/city` |
| City, squad | An open cup with fluted sides. | In the app | `assets/art/cups/city-squad` |
| National | A taller cup whose lid ends in a summit. | In the app | `assets/art/cups/national` |
| National, squad | The tall cup with fluted sides. | In the app | `assets/art/cups/national-squad` |

## Signs: tabs

The five places of the app. Every sign has one line weight and solid discs only: a head on a person, the sun everywhere else.

|  |  |
| --- | --- |
| **Placement** | Tab bar. The bowl also stands in for a meal without a photo |
| **Dimensions** | 24 × 24 grid. Pictures of 28 × 28 points at 1×, 2× and 3×, plain and chosen |
| **Format** | PNG templates, tinted by the phone's own tab bar, which can't draw |
| **Transparency** | Yes |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/icons.mjs`). No outside source. The phone's own symbols stay for what every app has: close, share, search, camera. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Home | A hut under a wide roof, the sun inside. | In the app | [icons.mjs](../design/assets/icons.mjs) `home` |
| Squad | Three people shoulder to shoulder. | In the app | [icons.mjs](../design/assets/icons.mjs) `squad` |
| Standings | An athlete on the top step. | In the app | [icons.mjs](../design/assets/icons.mjs) `standings` |
| Nutrition | The sun comes up over a bowl. | In the app | [icons.mjs](../design/assets/icons.mjs) `nutrition` |
| Social | A print in a speech bubble. | In the app | [icons.mjs](../design/assets/icons.mjs) `social` |

## Signs: activities

One athlete, ten ways to train.

|  |  |
| --- | --- |
| **Placement** | Shared workouts, the finished workout, activity lists |
| **Dimensions** | 24 × 24 grid, shown at 14 to 150 points |
| **Format** | Outlines for `react-native-svg` in one file (`src/theme/sign-files.ts`), in the color of the text beside them |
| **Transparency** | Yes |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/icons.mjs`). No outside source. The phone's own symbols stay for what every app has: close, share, search, camera. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Gym | A bar overhead. | In the app | [icons.mjs](../design/assets/icons.mjs) `strength` |
| Run | Mid-stride, leaning in. | In the app | [icons.mjs](../design/assets/icons.mjs) `run` |
| Walk | An easy step, arms loose. | In the app | [icons.mjs](../design/assets/icons.mjs) `walk` |
| Hike | A pack and a pole. | In the app | [icons.mjs](../design/assets/icons.mjs) `hike` |
| Ride | Low over two wheels. | In the app | [icons.mjs](../design/assets/icons.mjs) `cycle` |
| Swim | One arm over the water. | In the app | [icons.mjs](../design/assets/icons.mjs) `swim` |
| Intervals | A star jump, with three short marks for the rounds. | In the app | [icons.mjs](../design/assets/icons.mjs) `hiit` |
| Yoga | Seated, hands on the knees. | In the app | [icons.mjs](../design/assets/icons.mjs) `yoga` |
| Indoor cardio | Running up a belt. | In the app | [icons.mjs](../design/assets/icons.mjs) `indoor_cardio` |
| Anything else | A stopwatch. The disc is its axle. | In the app | [icons.mjs](../design/assets/icons.mjs) `timer` |

## Signs: seasons

Each season's place, reduced to a sign.

|  |  |
| --- | --- |
| **Placement** | Home and season headers, beside the season's name |
| **Dimensions** | 24 × 24 grid, shown at 14 to 150 points |
| **Format** | Outlines for `react-native-svg` in one file (`src/theme/sign-files.ts`), in the color of the text beside them |
| **Transparency** | Yes |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/icons.mjs`). No outside source. The phone's own symbols stay for what every app has: close, share, search, camera. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Winter | A snow crystal: six arms around one disc. | In the app | [icons.mjs](../design/assets/icons.mjs) `winter` |
| Spring | A blossom. | In the app | [icons.mjs](../design/assets/icons.mjs) `spring` |
| Summer | The sun over two waves. | In the app | [icons.mjs](../design/assets/icons.mjs) `summer` |
| Fall | A leaf in front of the sun. | In the app | [icons.mjs](../design/assets/icons.mjs) `fall` |

## Signs: a planned week

Says what a squad has agreed on for a day. An outline is planned and a full disc is done, as in the squad's week.

|  |  |
| --- | --- |
| **Placement** | Squad, the squad's commitments, joining a squad |
| **Dimensions** | 24 × 24 grid, shown at 14 to 150 points |
| **Format** | Outlines for `react-native-svg` in one file (`src/theme/sign-files.ts`), in the color of the text beside them |
| **Transparency** | Yes |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/icons.mjs`). No outside source. The phone's own symbols stay for what every app has: close, share, search, camera. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Training | An open disc, to be filled on the day. | In the app | [icons.mjs](../design/assets/icons.mjs) `training` |
| Together | Six lights in a huddle: the whole squad. | In the app | [icons.mjs](../design/assets/icons.mjs) `together` |
| Rest | The moon. | In the app | [icons.mjs](../design/assets/icons.mjs) `rest` |

## Signs: competition

Stands for results where a print would be too much.

|  |  |
| --- | --- |
| **Placement** | Home and squad pages beside a place, and every row of the standings |
| **Dimensions** | 24 × 24 grid, shown at 14 to 150 points |
| **Format** | Outlines for `react-native-svg` in one file (`src/theme/sign-files.ts`), in the color of the text beside them |
| **Transparency** | Yes |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/icons.mjs`). No outside source. The phone's own symbols stay for what every app has: close, share, search, camera. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Cup | The open cup of a city title. | In the app | [icons.mjs](../design/assets/icons.mjs) `cup` |
| Medal | A disc on a ribbon, for the awards of a month. | In the app | [icons.mjs](../design/assets/icons.mjs) `medal` |
| Up | A summit. Places gained since yesterday, always with their number. | In the app | [icons.mjs](../design/assets/icons.mjs) `up` |
| Down | The same summit upside down. Never red: a lost place is not a mistake. | In the app | [icons.mjs](../design/assets/icons.mjs) `down` |

## Squad emblems

Gives every squad a face from its first day, before anyone uploads a photo. People are round, squads are shields. Twelve scenes in eight color sets make 96 emblems, and the squad's id decides, so an emblem never changes.

|  |  |
| --- | --- |
| **Placement** | Home, standings, Hall of Fame, followers, squad pages, the squad's own page |
| **Dimensions** | Drawing at any size, 9:10. Small picture 108 × 120 px, for up to 40 points tall |
| **Format** | Drawing as JSON paths for `react-native-svg`, colored by the set. Small pictures as WebP, one per color set |
| **Transparency** | Yes, outside the shield |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Summit | One mountain, the sun at its shoulder. | In the app | `assets/art/emblems/summit` |
| River | A river out of the hills. | In the app | `assets/art/emblems/river` |
| Fir | Three firs in front of a large sun. | In the app | `assets/art/emblems/fir` |
| Lantern | A burning lantern. | In the app | `assets/art/emblems/lantern` |
| Geese | Three geese cross the moon. | In the app | `assets/art/emblems/geese` |
| Wave | A breaking wave. | In the app | `assets/art/emblems/wave` |
| Moon | A crescent over two summits. | In the app | `assets/art/emblems/moon` |
| Sun | The sun on the water. | In the app | `assets/art/emblems/sun` |
| Cairn | Four stacked stones. | In the app | `assets/art/emblems/cairn` |
| Paddles | Two crossed paddles. | In the app | `assets/art/emblems/paddles` |
| Lighthouse | A striped lighthouse, its light over the sea. | In the app | `assets/art/emblems/lighthouse` |
| Fire | A campfire. | In the app | `assets/art/emblems/fire` |

## Rank insignias: medals

Struck coins in the three metals of the cups. More peaks, higher honor, so the level doesn't rest on color.

|  |  |
| --- | --- |
| **Placement** | Challenge levels, shared challenge results |
| **Dimensions** | Drawing at any size, 1:1. Small picture 168 × 168 px, for up to 56 points, and first proofs in two inks |
| **Format** | Drawing as JSON paths for `react-native-svg`, small and medium picture as WebP |
| **Transparency** | Yes, outside the coin |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Bronze | One peak. | In the app | `assets/art/medals/bronze` |
| Silver | Two peaks. | In the app | `assets/art/medals/silver` |
| Gold | Three peaks, the middle one highest. | In the app | `assets/art/medals/gold` |

## Onboarding illustrations

Show what Squad Six is before it asks for anything.

|  |  |
| --- | --- |
| **Placement** | Welcome and onboarding |
| **Dimensions** | Master 2,160 × 3,840 px, 9:16. Lower half quiet for words and buttons |
| **Format** | PNG master, WebP in the app at 1,290 px wide |
| **Transparency** | No |
| **Provenance** | None yet. Onboarding uses the season's landscape today, which moves with every answer and works well. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Six on the ridge | Six people walk a snow ridge in a line at sunrise, small against the sun. Also for the recruitment poster and the website. | Needs an image generator or illustrator | [Prompt](#six-on-the-ridge) |

## Empty states

Gives a first day a quiet picture of its own instead of a blank page or a stock photograph. In each of them, something waits for someone. They stand only where the missing thing is the whole page.

|  |  |
| --- | --- |
| **Placement** | Squad, squad commitments, Social, standings, Hall of Fame, messages, recap |
| **Dimensions** | Drawing at any size, 5:3. Shown up to 390 × 234 points |
| **Format** | Drawing as JSON paths for `react-native-svg`. One at a time, so there are no ready-made pictures |
| **Transparency** | Yes, outside the uneven block edge |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| No squad yet | Six lanterns on a line, one is lit. The badge “Unbroken Squad” is the same line with all six burning. | In the app | `assets/art/scenes/no_squad` |
| No posts yet | First light over a valley. One window is already lit. | In the app | `assets/art/scenes/no_posts` |
| No workouts yet | Fresh snow and a trail post, no track. | In the app | `assets/art/scenes/no_workouts` |
| No messages yet | One goose on its way from one summit to the other. | In the app | `assets/art/scenes/no_messages` |
| No standings yet | Three stones before sunrise. Nobody stands on them. | In the app | `assets/art/scenes/no_standings` |
| Nothing agreed yet | Six seats in a clearing, around a fire that nobody has lit yet. | In the app | `assets/art/scenes/no_commitments` |

## Loading

Says that something is on its way without a generic spinner.

|  |  |
| --- | --- |
| **Placement** | Wherever a screen or block waits. Small waits inside a button keep the phone's own spinner |
| **Dimensions** | 72 × 44 points |
| **Format** | Drawing as JSON paths in two tones, light and dark. The sun moves with Reanimated and stands still when the phone asks for less motion |
| **Transparency** | Yes |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Sun behind the ridge | The sun goes behind a ridge over still water and comes up again. | In the app | `assets/art/loader/ridge` |

## The workout's mountains

A workout draws its own picture. Every exercise is a mountain, as high as it has sets, and each logged set brings the light further down it. The sun comes up during a rest and stands in the sky when it is over.

|  |  |
| --- | --- |
| **Placement** | Top of a live gym workout: every rest, timed sets, a pause and the end. Top of the page after a workout. One mountain and the sun in the bar above the tabs while a workout is open |
| **Dimensions** | Full width, about 393 × 286 points. A mountain is 120 × 100 units, the other parts are 400 wide |
| **Format** | Parts as JSON paths in tones, put together, inked by night or in the season's light, and moved by the app (`features/workout/sunrise.tsx`). It is never the same twice, so there are no ready-made pictures |
| **Transparency** | Yes, every part |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Mountain 1 | One summit. | In the app | `assets/art/workout/mountain_1` |
| Mountain 2 | A lower summit on the left. | In the app | `assets/art/workout/mountain_2` |
| Mountain 3 | A lower summit on the right. | In the app | `assets/art/workout/mountain_3` |
| Mountain 4 | One summit, steeper on the right. | In the app | `assets/art/workout/mountain_4` |
| Mountain 5 | Two summits, the right one higher. | In the app | `assets/art/workout/mountain_5` |
| Mountain 6 | A summit between two lower ones. | In the app | `assets/art/workout/mountain_6` |
| Mountain 7 | A low shoulder on the right. | In the app | `assets/art/workout/mountain_7` |
| Mountain 8 | A lower summit on the left, the main one steep. | In the app | `assets/art/workout/mountain_8` |
| Ground | Dark ground with firs at both sides. A line of words stands on it. | In the app | `assets/art/workout/ground` |
| Hills | Low hills far behind, for a workout with one or two exercises. | In the app | `assets/art/workout/hills` |
| Stars | The sky before sunrise. None where the phone's clock and the countdown stand. | In the app | `assets/art/workout/stars` |
| Clouds | Morning streaks, rising to the right. | In the app | `assets/art/workout/cloud` |

## The squad's lanterns

A squad draws its own picture every day. Each athlete has a lantern on a line over a lake at night. Training lights yours, and its light falls on the water. When everybody has shown up, the sun rises between them.

|  |  |
| --- | --- |
| **Placement** | Top of the Squad tab, joining and starting a squad, and the picture that invites somebody. Without a squad, one lantern hangs beside five empty hooks |
| **Dimensions** | Full width, about 402 × 280 points. A lantern is 36 × 48 units, the wide parts are 400 across |
| **Format** | Parts as JSON paths in tones, put together, inked for the season and the hour, and moved by the app (`components/lantern-lake.tsx`). It follows the day, so there are no ready-made pictures |
| **Transparency** | Yes, every part |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Lantern | Paper over five ribs. Amber when it is lit, the night's own color when it isn't. | In the app | `assets/art/lanterns/lantern` |
| Hook | A place in the squad that nobody has taken. | In the app | `assets/art/lanterns/hook` |
| Sign | Hangs on the first open place in an invitation. The app writes “You?” on it, so the word can be translated. | In the app | `assets/art/lanterns/sign` |
| Light on the water | What one lit lantern puts on the lake, in thin cuts that widen toward the viewer. | In the app | `assets/art/lanterns/shine` |
| Far range | Three summits. The low one in the middle leaves room for the sun. | In the app | `assets/art/lanterns/range` |
| Far shore | Low hills and a wood along the water. | In the app | `assets/art/lanterns/woods` |
| Water | Still water in level cuts. | In the app | `assets/art/lanterns/water` |
| Near shore | Dark ground with firs at both sides. The squad's name stands on it. | In the app | `assets/art/lanterns/bank` |
| Stars | The sky until morning. | In the app | `assets/art/lanterns/stars` |

## The summit

The top three of every board. It is the rock a champion's cup stands on, seen from further back, in the season the points were earned in: the sun stands behind first place in a season and the moon in a month. Equal results stand equally high, and a ledge nobody has reached stays open.

|  |  |
| --- | --- |
| **Placement** | Top of the Standings tab. The places with their moon are also the top of a month's awards |
| **Dimensions** | Full width, about 402 × 226 points, under a sky that begins behind the page's title. A season's place is 400 × 214 units, a ledge 140 × 130 |
| **Format** | Parts as JSON paths, put together, inked for the season and the hour, and moved by the app (`components/season-place.tsx` and in it `summit.tsx` or `moonrise.tsx`). Who stands on it changes all the time, so there are no ready-made pictures |
| **Transparency** | Yes, every part |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Winter | Two snow massifs with a gap for the sun, firs at their feet. | In the app | `assets/art/summit/winter` |
| Spring | Green hills, a late mountain and a branch in blossom. | In the app | `assets/art/summit/spring` |
| Summer | The open sea, a pine on a cliff and a rock in the surf. | In the app | `assets/art/summit/summer` |
| Fall | Violet mountains over two rows of burning trees, maple leaves in the wind. | In the app | `assets/art/summit/fall` |
| Second ledge | Near-black rock with light only at its edges, so that a number can stand on it. | In the app | `assets/art/summit/left` |
| First ledge | The same rock, lit from both sides. | In the app | `assets/art/summit/middle` |
| Third ledge | The lowest. Its cuts are short, so the names below stay clear. | In the app | `assets/art/summit/right` |
| Clouds | Long cuts that rise to the right. Over all time, where it is always night, they are the Milky Way. | In the app | `assets/art/summit/streaks` |
| Stars | For the nights. None stands behind words. | In the app | `assets/art/summit/stars` |
| The moon's face | Four cuts that turn a plain disc into the moon. | In the app | `assets/art/summit/face` |

## The champion's cup

Who holds a season's title: its cup on a rock in front of the season's approved landscape. Until somebody has won it, it stands there in the dark. Then the light comes on over it, once, from the side the sun is on.

|  |  |
| --- | --- |
| **Placement** | Top of the Hall of Fame. The cup in the dark also on Home, as long as a new title waits to be opened |
| **Dimensions** | Full width, about 402 × 245 points, under a sky that begins behind the page's title. The rock is 400 × 98 units |
| **Format** | The rock as JSON paths, with the cups and the landscapes that are there already, put together and moved by the app (`components/cup-stand.tsx`) |
| **Transparency** | Yes, everything but the rock |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| The rock | Near-black and rough, with a flat place on the left for the cup and steps down to the right. Light only on the edges that look at the sun, in the season's own color. | In the app | `assets/art/summit/stand` |
| A cup nobody has won | The same four cups in night blue: no sun on them yet. Also what a title looks like before it is given. | In the app |  |

## The mantel

All the cups somebody has won, side by side on one stone shelf, each in front of the season it was won in. The landscapes are cut off from each other along one slanted line. A new cup stands there in the dark until it is opened.

|  |  |
| --- | --- |
| **Placement** | Top of a trophy cabinet with at least one title in it. The stone is also under a month's winners and under a new title on Home |
| **Dimensions** | Full width, about 402 × 268 points. More than three cups run on to the right. The stone is 400 × 74 units |
| **Format** | The stone as JSON paths, with the cups and the landscapes that are there already, put together by the app (`components/mantel.tsx`) |
| **Transparency** | No |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| The stone | Hewn blocks with cracks between them, and light only along the upper edge. It repeats every 400 units without a seam, and takes the inks of the season behind it. | In the app | `assets/art/summit/mantel` |

## The week's climb

This week's challenges as a range: a mountain for every level, in bronze, silver and gold, each higher than the one before. The light comes down from the summit as far as you are, like it does in a workout. A level that is reached stands in its full metal.

|  |  |
| --- | --- |
| **Placement** | Top of the challenges in the Squad tab, in the same night and the same place as the squad's lanterns |
| **Dimensions** | Full width, about 402 × 280 points |
| **Format** | No files of its own: the workout's mountains and ground in the metals of the medals, under the lanterns' stars, put together and moved by the app (`features/challenges/climb.tsx`). It follows the week, so there are no ready-made pictures |
| **Transparency** | No |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Three levels | As many mountains as the server has levels. Every one carries its name at its foot, so the level never rests on its color. | In the app |  |
| A line of lanterns | The squad's own challenge: a lantern for everybody who was there when the week began. It is lit once they have done their part. | In the app |  |

## A season to look back on

A whole season as one place. Every week with a workout is a mountain in it, as high as that week's workouts, and the sun stands behind the best one. What is still to come is open land, so nobody's season looks like anybody else's.

|  |  |
| --- | --- |
| **Placement** | Top of the season recap, the picture of it that people share, the same picture in a post on Social, and the card on Home when a season is over. A title won in the season stands in front as its cup |
| **Dimensions** | Full width, about 402 × 280 points, under a sky that begins behind the page's title. The land is 400 × 130 units, and what hangs into the sky is in the upper right corner of 400 × 200 |
| **Format** | Parts as JSON paths, with the workout's mountains and the cups that are there already, put together, inked and moved by the app (`features/recaps/season-range.tsx`). It follows somebody's weeks, so there are no ready-made pictures |
| **Transparency** | Yes, every part |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Winter | A snowfield, and a dark wood of firs in front of it. | In the app | `assets/art/season/winter` |
| Winter's sky | Stars, but none behind the season's name. | In the app | `assets/art/season/winter_sky` |
| Spring | Green hills with long cuts of light. | In the app | `assets/art/season/spring` |
| Spring's sky | A branch in blossom, and petals on their way down. | In the app | `assets/art/season/spring_sky` |
| Summer | The open sea with the sun's gold on it, and surf along a dark shore. | In the app | `assets/art/season/summer` |
| Summer's sky | A pine that leans in from the right. | In the app | `assets/art/season/summer_sky` |
| Fall | Two rows of burning trees with pale trunks. | In the app | `assets/art/season/fall` |
| Fall's sky | Maple leaves on two branches, one of them in the wind. | In the app | `assets/art/season/fall_sky` |
| Clouds | Four long cuts that rise to the right. | In the app | `assets/art/season/streaks` |

## Workout completion

Makes showing up feel like something, in the two seconds after Finish.

|  |  |
| --- | --- |
| **Placement** | The page after every workout. Opening an achievement follows in its own phase |
| **Dimensions** | Full width, about 402 × 422 points. Prints 152 to 180 points wide |
| **Format** | No files of its own: the workout's mountains and the prints, moved by the app (`features/workout/finish/dawn.tsx`, `components/print-reveal.tsx`) |
| **Transparency** | No |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| The sun comes up | The mountains this workout lit, in the season's light. The sun waits behind the summits, rises over them, and the points count up in its sky. It stays night over a workout that was left running. | In the app |  |
| The colors go on | A new print stands there in one ink, as it did in the cabinet until now. Then its colors are rolled on from the ground up, once. | In the app |  |

## Progress

Show real numbers in the product's own shapes. Every value comes from the server or the person's own log.

|  |  |
| --- | --- |
| **Placement** | Profile, training history, exercise screens, goals |
| **Dimensions** | Drawn to the space they get |
| **Format** | Drawn live from the person's data |
| **Transparency** | Yes |
| **Provenance** | Original, except the muscle outlines: react-native-body-highlighter 3.2.0, MIT License, © 2022 ELABBASSI Hicham. The license stands in the file. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Last twelve weeks | One bar per week, as tall as the days trained (`components/week-bars.tsx`). | In the app |  |
| Exercise progress | One exercise by date, with its best and latest numbers (`features/strength/progress-chart.tsx`). | In the app |  |
| Worked muscles | One athlete, front and back, with today's muscles lit (`features/strength/athlete`). | In the app |  |
| The climb | The way to the next badge as a line up its mountain. | To be drawn in code |  |

## Share pictures

Let a workout, a badge or a season leave the app looking like Squad Six.

|  |  |
| --- | --- |
| **Placement** | Share sheets, invitations, Social |
| **Dimensions** | 1,080 × 1,350 px, later also 1,080 × 1,920 px |
| **Format** | Composed in the app from prints and type, exported as PNG |
| **Transparency** | No |
| **Provenance** | Will be original, drawn in code in `design/assets`. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Workout | The mountains the workout lit, or the season's landscape for a run or a class. What it earned stands in the sky, its real numbers under its name, the squad's shield at the foot (`features/history/poster.tsx`). Dimensions: 1,080 × 1,350 px on every phone, about 1 MB. Provenance: Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. | In the app |  |
| Achievement | Its own print out to all four edges, with its name, its owner and when it was earned on the ground of it (`features/achievements/poster.tsx`). Drawn live from the print's own file, so it adds no picture to the app. Dimensions: 1,080 × 1,350 px on every phone, about 1 MB. Provenance: Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. | In the app |  |
| Season | Somebody's season, or their squad's, as its own range of weeks: the name in its sky, and under the land up to three numbers. A title stands there with its cup. Everything on it is chosen by the person who shares it (`features/recaps/poster.tsx`). Dimensions: 1,080 × 1,350 px on every phone, about 1 MB. Provenance: Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. | In the app |  |
| Open place | The squad's lanterns, all lit, and a sign on the first empty hook that asks “You?”. Its name, city, invite code and open places stand on the shore. Never who is in it (`features/squads/invite-poster.tsx`). Dimensions: 1,080 × 1,350 px on every phone. Provenance: Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. | In the app |  |

## Scenes for competition history

Gives past seasons and champions a place of their own.

|  |  |
| --- | --- |
| **Placement** | Hall of Fame, previous seasons |
| **Dimensions** | Master 2,640 × 1,320 px, 2:1. Left 43% quiet for words |
| **Format** | PNG master, WebP in the app at 1,320 px wide |
| **Transparency** | No |
| **Provenance** | None yet. Use the prompt below with the approved prints as the style reference. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| The summit hut | A mountain hut at dusk, one window lit, cups on the sill. | Needs an image generator or illustrator | [Prompt](#summit-hut) |

## Brand elements

Small parts of the prints that hold the rest of the app together.

|  |  |
| --- | --- |
| **Placement** | Dividers, headers, share pictures, website |
| **Dimensions** | Drawn to the space they get |
| **Format** | JSON paths for `react-native-svg`, SVG on the web |
| **Transparency** | Yes |
| **Provenance** | Original. Drawn in code for Squad Six in December 2026 (`design/assets/prints`). No outside source. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Block edge | The uneven, rounded edge every print is cut with (`plate` in `kit/ink.mjs`). | Drawn, not shown yet |  |
| Swept cuts | Thin strokes that rise to the right at about 21 degrees (`sweep` in `kit/ink.mjs`). | Drawn, not shown yet |  |
| Ridge line | A cut skyline for dividers and the foot of a header (`ridge` in `kit/ink.mjs`). | Drawn, not shown yet |  |
| S6 mark | S6 inside an open mint ring. App icon, splash screen and Android layers. Dimensions: 1,024 × 1,024 px, Android layers 512 and 432 px. Format: PNG. Transparency: Icon no, splash and Android foreground yes. Provenance: Original, made for this project in November 2026. | In the app | [icon.png](../apps/mobile/assets/images/icon.png) |

## Licensed material

Things we use with permission rather than draw.

|  |  |
| --- | --- |
| **Placement** | Exercise screens, type everywhere, store badges on the website |
| **Dimensions** | See the linked documents |
| **Format** | MP4, TTF, SVG |
| **Transparency** | Does not apply |
| **Provenance** | As stated for each. |

| Asset | What it shows | Status | Where |
| --- | --- | --- | --- |
| Exercise clips | Demonstrations from wger.de, re-encoded for phones and credited in the app. Provenance: wger.de, CC BY-SA 4.0. See `docs/exercise-catalog.md`. A move to YMove was chosen on December 7 and postponed. | In the app |  |
| Barlow Condensed and Figtree | Display and text type. The numbers on the prints are outlines of Barlow Condensed ExtraBold Italic. Provenance: SIL Open Font License 1.1. Licenses in `apps/mobile/assets/licenses`. | In the app |  |
| Apple and Google Play marks | On the website's store links only. Provenance: Trademarks of Apple and Google. Files listed in `apps/web/public/assets/icons/icons-credits.json`. | In the app |  |

## Prompts

For the artwork that code can't draw well enough. Attach the four originals in `design/assets/originals/first-light` as the style reference, make several, and check every candidate against the style rules before it goes in.

### upright-winter

```text
Original illustration for a collectible series in a premium athletic mobile app. Image only: no people unless named below, no text, no lettering, no numbers, no frame, no border, no logos, no interface, no mockup.
Art direction: an expertly screen-printed alpine travel poster with incisive, angular carved marks and calm atmospheric layers. Rich flat spot colors with directional hatching and very fine ink grain. One prominent, perfectly round, unoutlined sun disc, always a plain disc without rays. Mountains are faceted: warm cream light on the side that faces the sun, ultramarine and icy turquoise on the other. Thin streaks of cloud rise to the right at about twenty degrees. Foregrounds are near-black navy silhouettes. Crisp and dynamic. Not a cartoon, not low-poly, not 3D, no gradient mesh, no lens flare, no glow.
Composition: one full-bleed vertical picture, aspect ratio 9:16. The sun sits in the upper half, slightly right of center, partly hidden by the subject. The main subject stays inside the middle 60% of the height, so a 4:5 crop also works. The lowest third falls away into quiet, almost solid deep navy (about #091522), because white text will be set there. The top 12% stays calm for a phone's status bar.
Reference: match palette, light, line and texture of the attached approved landscape of the same season exactly. It must look like the same place, seen from lower down.
WINTER. A jagged, glaciated summit rises to the right of center and tears streamers of white spindrift off its top. A big vermilion-orange early sun stands behind its left shoulder. Carved ultramarine and turquoise shadows on luminous snow, peach-gold light on the sunny faces. A frozen lake lies below, then a dark forest of small, sharp firs. A few stars remain in the ink-navy and teal sky.
```

### upright-spring

```text
Original illustration for a collectible series in a premium athletic mobile app. Image only: no people unless named below, no text, no lettering, no numbers, no frame, no border, no logos, no interface, no mockup.
Art direction: an expertly screen-printed alpine travel poster with incisive, angular carved marks and calm atmospheric layers. Rich flat spot colors with directional hatching and very fine ink grain. One prominent, perfectly round, unoutlined sun disc, always a plain disc without rays. Mountains are faceted: warm cream light on the side that faces the sun, ultramarine and icy turquoise on the other. Thin streaks of cloud rise to the right at about twenty degrees. Foregrounds are near-black navy silhouettes. Crisp and dynamic. Not a cartoon, not low-poly, not 3D, no gradient mesh, no lens flare, no glow.
Composition: one full-bleed vertical picture, aspect ratio 9:16. The sun sits in the upper half, slightly right of center, partly hidden by the subject. The main subject stays inside the middle 60% of the height, so a 4:5 crop also works. The lowest third falls away into quiet, almost solid deep navy (about #091522), because white text will be set there. The top 12% stays calm for a phone's status bar.
Reference: match palette, light, line and texture of the attached approved landscape of the same season exactly. It must look like the same place, seen from lower down.
SPRING. Sunlit, undulating green hills open like an amphitheater and a glinting turquoise stream winds down through them toward the viewer. A big golden-apricot sun breaks over the ridge. Chartreuse, fresh grass green and jade against deep teal shadow. One pale snow peak far away. A branch of peach blossom reaches in from the upper right. Three small birds, far off.
```

### upright-summer

```text
Original illustration for a collectible series in a premium athletic mobile app. Image only: no people unless named below, no text, no lettering, no numbers, no frame, no border, no logos, no interface, no mockup.
Art direction: an expertly screen-printed alpine travel poster with incisive, angular carved marks and calm atmospheric layers. Rich flat spot colors with directional hatching and very fine ink grain. One prominent, perfectly round, unoutlined sun disc, always a plain disc without rays. Mountains are faceted: warm cream light on the side that faces the sun, ultramarine and icy turquoise on the other. Thin streaks of cloud rise to the right at about twenty degrees. Foregrounds are near-black navy silhouettes. Crisp and dynamic. Not a cartoon, not low-poly, not 3D, no gradient mesh, no lens flare, no glow.
Composition: one full-bleed vertical picture, aspect ratio 9:16. The sun sits in the upper half, slightly right of center, partly hidden by the subject. The main subject stays inside the middle 60% of the height, so a 4:5 crop also works. The lowest third falls away into quiet, almost solid deep navy (about #091522), because white text will be set there. The top 12% stays calm for a phone's status bar.
Reference: match palette, light, line and texture of the attached approved landscape of the same season exactly. It must look like the same place, seen from lower down.
SUMMER. A rugged sandstone headland stands over a deep marine and turquoise ocean. A big coral-red sun sinks behind it and lays a broken path of gold across the water. One windswept tree on top as a dark silhouette. Carved white breakers curl along the shore below. The foreground is a dark, inky cliff edge.
```

### upright-fall

```text
Original illustration for a collectible series in a premium athletic mobile app. Image only: no people unless named below, no text, no lettering, no numbers, no frame, no border, no logos, no interface, no mockup.
Art direction: an expertly screen-printed alpine travel poster with incisive, angular carved marks and calm atmospheric layers. Rich flat spot colors with directional hatching and very fine ink grain. One prominent, perfectly round, unoutlined sun disc, always a plain disc without rays. Mountains are faceted: warm cream light on the side that faces the sun, ultramarine and icy turquoise on the other. Thin streaks of cloud rise to the right at about twenty degrees. Foregrounds are near-black navy silhouettes. Crisp and dynamic. Not a cartoon, not low-poly, not 3D, no gradient mesh, no lens flare, no glow.
Composition: one full-bleed vertical picture, aspect ratio 9:16. The sun sits in the upper half, slightly right of center, partly hidden by the subject. The main subject stays inside the middle 60% of the height, so a 4:5 crop also works. The lowest third falls away into quiet, almost solid deep navy (about #091522), because white text will be set there. The top 12% stays calm for a phone's status bar.
Reference: match palette, light, line and texture of the attached approved landscape of the same season exactly. It must look like the same place, seen from lower down.
FALL. Mid-October in the high country. A narrow trail climbs through dense red maples and orange aspens with pale trunks, toward a line of jagged violet peaks under a honey-gold sun. Scarlet, amber, persimmon and plum against midnight-blue shadow. Two or three loose maple leaves in the wind, upper right.
```

### six-on-the-ridge

```text
Original illustration for a collectible series in a premium athletic mobile app. Image only: no people unless named below, no text, no lettering, no numbers, no frame, no border, no logos, no interface, no mockup.
Art direction: an expertly screen-printed alpine travel poster with incisive, angular carved marks and calm atmospheric layers. Rich flat spot colors with directional hatching and very fine ink grain. One prominent, perfectly round, unoutlined sun disc, always a plain disc without rays. Mountains are faceted: warm cream light on the side that faces the sun, ultramarine and icy turquoise on the other. Thin streaks of cloud rise to the right at about twenty degrees. Foregrounds are near-black navy silhouettes. Crisp and dynamic. Not a cartoon, not low-poly, not 3D, no gradient mesh, no lens flare, no glow.
Composition: one full-bleed vertical picture, aspect ratio 9:16. A sharp snow ridge climbs from the lower left to the upper right at about twenty-five degrees across the middle of the picture. A very large vermilion-orange sun stands behind it, a little right of center.
Subject: exactly SIX adults walk up the ridge in one line, evenly spaced, small (each about 5% of the picture's height), as dark navy silhouettes against the sun and sky. Seen from the side and slightly behind, no faces. Their builds and heights clearly differ. Ordinary winter running and hiking clothes, one small backpack, no ropes, no weapons, no uniforms, no flags, no poles held up. The last person has almost caught up. Their footprints lead back down the ridge.
Mood: early, cold, quiet and glad to be out together. Not heroic, not military. The lower half falls away into quiet, almost solid deep navy (about #091522), because white text will be set there.
Count the people before you finish. There must be six.
```

### summit-hut

```text
Original illustration for a collectible series in a premium athletic mobile app. Image only: no people unless named below, no text, no lettering, no numbers, no frame, no border, no logos, no interface, no mockup.
Art direction: an expertly screen-printed alpine travel poster with incisive, angular carved marks and calm atmospheric layers. Rich flat spot colors with directional hatching and very fine ink grain. One prominent, perfectly round, unoutlined sun disc, always a plain disc without rays. Mountains are faceted: warm cream light on the side that faces the sun, ultramarine and icy turquoise on the other. Thin streaks of cloud rise to the right at about twenty degrees. Foregrounds are near-black navy silhouettes. Crisp and dynamic. Not a cartoon, not low-poly, not 3D, no gradient mesh, no lens flare, no glow.
Composition: one full-bleed wide picture, aspect ratio 2:1. The left 43% is very dark, near-solid ink navy sky and shadowed slope for white text. All light and detail sits on the right.
Subject: a small wooden mountain hut on a shoulder of rock at the last light of dusk, right of center. One window glows warm amber. On its sill stand three simple cups in gold, silver and bronze, small but clear. Behind the hut a row of violet peaks, and above them a large, pale, full moon as a plain disc. Snow on the roof, a line of footprints to the door. No people.
```
