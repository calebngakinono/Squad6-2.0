# Exercise demonstration media

Status: **decision pending (Caleb)**. Nothing has been bought or signed up for. Researched 2026-12-07 from each
vendor's own pricing and licence pages. Prices can change, so check them again before paying.

## Where we are

The Gym exercise screen (`app/exercise.tsx`) plays 39 CC BY-SA 4.0 clips from wger.de (one contributor,
"Goulart"), re-encoded small and hosted in our `exercise-videos` bucket (`features/strength/videos.ts`). They work,
but they are amateur recordings with inconsistent lighting and backgrounds, and they cover 36% of the library
([catalog](exercise-catalog.md)). They also don't cover yoga, mobility or HIIT moves. Exercises without a clip show the
athlete close up on the muscles they train, never a broken player.

The player (`features/strength/exercise-hero.tsx`) only needs a list of URLs per exercise. Changing the provider
means changing `videos.ts` and its data, not the screens.

## Options

| Option | Style | Coverage | Licence | Price | Host on Supabase? |
|---|---|---|---|---|---|
| **YMove** ([api](https://ymove.app/exercise-api), [licence](https://ymove.app/exercise-api/license)) | Real trainers, white studio background, mostly portrait. Some machine moves only have a gym background | 2,200+ exercises: strength, machines and cables, yoga, stretching, cardio, pilates | Subscription. Rights end when you cancel, and cached files must be deleted | $19/mo (watermarked), $29, $79, $149, $349/mo. Plays per month: about 40k, 100k, 200k, 300k, unlimited. Currency needs confirming (see below) | No. Stream from their CDN. Offline caching on $79+. Self-hosting licence on request |
| **MoveKit** ([pricing](https://movekit.com/pricing), [licence](https://movekit.com/licensing), [free sample](https://movekit.com/free-sample)) | 3D, one mannequin on off-white. Very consistent | 697 clips: bodyweight, dumbbell, barbell, machine, cable, kettlebell, band. **No yoga, stretching or HIIT** | Perpetual, one-time. 12 months of updates | $199 / $269 / $329 / $399 (all 697) | Probably. Confirm in writing |
| **MuscleWiki** ([pricing](https://api.musclewiki.com/pricing.md), [terms](https://api.musclewiki.com/api-terms)) | Real people, front and side angles. Their branding is in every video | 1,900+ exercises, 7,700+ videos. Yoga and stretching coverage not confirmed | Subscription. A credit line in our terms is required | Free (500 calls), then $10 to $199.99/mo for 1k to 300k calls. Every streamed request counts | No. Temporary playback buffers only |
| ExerciseDB V1 ([shop](https://shop.ascendapi.com/)) | Looping GIFs | 1,500 exercises | One-time | $300 to $600 | Implied. No full licence text |
| WorkoutLabs ([licensing](https://workoutlabs.com/exercise-illustrations-licensing/)) | 2D illustrations, some animated | 679 exercises plus 146 yoga poses | Annual or perpetual | From $1,200/yr or $3,500+ perpetual | Not stated |

Ruled out:
- **API Ninjas:** still images only, and the free plan forbids commercial use.
- **GymVisual:** prices are quote-only.
- **Muscle & Motion:** the standard licence forbids use in apps.
- **Hyperhuman:** a workout platform, not a clip library.
- **Physitrack:** clinical tool, priced per clinician.
- **free-exercise-db:** still images.
- **Down Dog, Pocket Yoga, Kaia:** no licensing programme found.

## Cost as we grow

Assumptions: each user watches about 10 clips a month, and a clip is about 1 MB.

Supabase Pro includes 250 GB of uncached and 250 GB of cached egress a month. After that it costs $0.09/GB uncached
and $0.03/GB cached ([source](https://supabase.com/docs/guides/platform/manage-your-usage/egress)).

| | 1k users | 10k users | 100k users |
|---|---|---|---|
| YMove | $29/mo | $29 to $79/mo | $349/mo or a custom deal |
| MuscleWiki | about $40/mo | $100 to $200/mo | Custom deal |
| MoveKit + Supabase | $399 once | $399 once | $399 once, plus about $22 to $68/mo egress (less with on-phone caching) |

## Recommendation

1. **YMove (recommended).** It is the only library with consistent real-person studio footage across gym,
   machines, yoga, stretching and cardio, so one visual style covers every activity we support. It is cheap at
   launch scale, the licence allows paid apps, and it includes instructions and muscles.
   - Trade-offs: it is a subscription, we stream from their servers, and the clips go away if we cancel.
   - Before paying, use the trial to check: the currency (an older listing quoted Brazilian reais), video
     resolution, and which machine clips have a gym background.
2. **MoveKit** if owning the files matters more. It is perpetual, self-hosted and very consistent 3D, but it has
   no yoga or stretching, so yoga would need a second style (e.g. WorkoutLabs), which won't match.
3. **MuscleWiki.** Good footage, but the branding stays in every video, we can't cache anything, and per-request
   billing grows fast.

Whatever we choose, keep the wger clips as a fallback until the new library covers every exercise. Record each
clip's source and licence in the data, and get hosting rights in writing before relying on them.

Current coverage per exercise, and the gaps: [`exercise-catalog.md`](exercise-catalog.md) (generated).
