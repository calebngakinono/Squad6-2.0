# Health platform integrations

Revised 2026-11-10. Status: plan. Items marked **(verify)** are confirmed in the phase-1 device spike before
anything depends on them.

## The key fact: "live" vs "after sync"

| Data | Live during the Squad Six session? | How |
|---|---|---|
| Elapsed / active time | ✅ | Our server state machine |
| Phone GPS, steps | — | Removed 2026-12-18: runs and other sports are imported from the watch or app that recorded them |
| Bluetooth heart-rate strap | ✅ | Standard BLE Heart Rate profile |
| Apple Watch HR, energy, distance | ❌ not reliably on the phone **during** the workout without our own watch app | Arrives in HealthKit after the watch syncs |
| Wear OS / Garmin / Fitbit / Samsung data | ❌ | Arrives in Health Connect when the source app writes it (minutes to hours) |

So the live screen shows the timer and logged sets (plus BLE heart rate if connected). Wearable data is
attached **after** the workout as evidence and shown in the summary, labeled "synced from Apple Health" or
"synced from Health Connect". It is never shown as if it were live.

## Apple HealthKit (iOS)

**Setup:** a paid Apple Developer account (HealthKit entitlement), an Expo development build (not Expo Go), and
a HealthKit library with an Expo config plugin (candidate: `@kingstinct/react-native-healthkit` **(verify)**).
Info.plist needs `NSHealthShareUsageDescription` (and `NSHealthUpdateUsageDescription` if we write workouts).

**Read permissions requested:** workouts, workout routes, heart rate, active energy, distance
(walking/running, cycling, swimming), step count. Request them only when the user turns on the integration,
not at first launch.

**After a workout:**
1. Query `HKWorkout` records overlapping the session interval.
2. Reject any record with `HKMetadataKeyWasUserEntered`, any record whose source is Squad Six itself, and any
   record already attached to another session (unique on the HealthKit UUID).
3. Read the workout's statistics (duration, distance, average/max HR, energy) and optionally its route.
4. Send a normalized evidence bundle to the server (below). Store summaries, not raw sample streams.

Background: `HKObserverQuery` plus background delivery can wake the app when new workouts arrive. iOS decides
how often, so the 24-hour evidence window also re-checks whenever the app opens.

**Limitations:**
- **Apps cannot tell whether read access was denied.** A denied read looks exactly like "no data". The UI says
  "No matching Apple Health workout found", never "You denied access".
- HealthKit data is unavailable while the iPhone is locked, so background queries can fail and must retry.
- Live Apple Watch metrics need a watchOS app (`HKWorkoutSession` + `HKLiveWorkoutBuilder`, mirrored to the
  iPhone on iOS 17+). Newer iOS versions add workout sessions on the iPhone itself **(verify)**.
- App Store rules: health data may not be used for advertising or sold, a privacy policy is required, and
  personal health data must not be stored in iCloud. Our database keeps only derived summaries, with consent.

## Android Health Connect

**On hold (Caleb, 2026-12-19):** not built until the Android app is. The plan below stays for then.

**Setup:** an Expo development build and a Health Connect library with a config plugin (candidates:
`react-native-health-connect` + `expo-health-connect` **(verify)**). Health Connect is built into Android 14+.
On Android 9–13 the user installs the Health Connect app. The manifest declares each health permission and a
privacy-policy rationale activity.

**Read permissions:** exercise sessions, exercise routes, heart rate, distance, steps, active / total calories.

**After a workout:** read `ExerciseSessionRecord`s overlapping the session and apply the same rejection rules:
- `metadata.recordingMethod = MANUAL_ENTRY` is rejected.
- Our own `dataOrigin` is excluded.
- A record id can be used only once.

Then read the related HR, distance and route data.

**Limitations:**
- Data appears only when the source app (Samsung Health, Fitbit, Garmin Connect, ...) writes it, which ranges
  from minutes to hours.
- By default an app can read only data from up to 30 days before permission was granted. Background reads need
  an extra permission **(verify)**.
- Route access has its own user consent **(verify)**.
- Google Play requires a health-permissions declaration and policy review before release. Budget time for it.

## Provider-independent design

```
Device                                         Server
EvidenceProvider (one per source)              attach_evidence(session_id, bundle)  ← RPC
 ├─ healthkit        ┐                          ├─ Zod/SQL validation, plausibility checks
 ├─ health_connect   ├─► normalized             ├─ evidence rows: source, provenance,
 ├─ phone_gps        │   EvidenceBundle         │  external_record_id (unique), coverage
 ├─ phone_motion     │   (packages/shared)      └─ verification evaluator (versioned) → categories
 ├─ ble_heart_rate   │
 └─ watch_live (later)┘
```

Each provider implements the same small interface: `isAvailable()`, `requestPermissions()`,
`findOverlappingWorkouts(interval)`, `getSummary(interval)` and, for live sources, `subscribe()`. Adding Garmin,
Polar or a camera check later means one new provider and no change to the session engine or scoring.

## What is built (2026-11-11)

Apple Health matching, phone side in `apps/mobile/src/features/workout/evidence/`:

- **Opt-in.** The finished-workout screen offers "Connect Apple Health". Apple's permission sheet is shown only
  then, and only for workouts and heart rate (read-only; nothing is written to Apple Health).
- **Matching.** After the finish the app reads Apple Health workouts around the session, drops hand-typed ones and
  Squad Six's own and those sharing less than half of the shorter one, picks the one that overlaps most, summarizes heart rate for the shared time, and calls
  `attach_workout_evidence`. The server re-checks everything it can and computes the overlap itself.
- **Late syncs.** Each time the app opens it re-checks workouts finished in the last 7 days that have no Apple
  Health evidence (24 hours until 2026-12-23). Background delivery (`HKObserverQuery`) is not built.
- **Active time.** The record's own time without pauses is stored (`workout_evidence.active_seconds`) for scoring v2.
  v1 doesn't use it. Null from app versions that don't send it.
- **Honest labels.** The screen says "Synced from Apple Health after the workout" and, when nothing is found, "No
  matching Apple Health workout found yet" (never "denied": iOS does not tell us).
- **Known limit.** The phone reports what Apple Health says; the server cannot verify HealthKit itself. A modified
  app could send a made-up summary, which is why evidence is a small bonus with plausibility checks, not proof.
- Verify on a real iPhone with a development build that has the HealthKit entitlement.
- Health Connect (Android) is not built; it will be a second provider behind the same interface.

## Future Apple Watch app (not started)

The session engine is already device-neutral, so a watch app is another client:

- Every session event carries a `device_id` and a client event id. Start, pause, resume and finish are the same
  RPCs whether they come from the phone or the watch.
- One session, many devices: the version check stops the phone and watch from making conflicting changes.
- Watch metrics arrive with provenance `live` from the `watch_live` provider.
- The watch reaches the server through the phone (WatchConnectivity) or directly over its own network.

Requirements for later: a native Swift watchOS target added to the Expo project (via a config plugin),
`HKWorkoutSession` on the watch, and session mirroring to the phone.

## Privacy

- Ask for health permissions only when the user turns on the integration, and explain each data type.
- Store derived summaries (duration, distance, average HR, coverage %), not raw sample streams. Routes stay
  owner-only.
- Disconnecting an integration stops reads. Account deletion removes all stored health-derived data.

## Imported workouts (2026-12-01)

People can train with Ladder, Apple Fitness or a watch and still have the workout count in Squad Six.

- **Detection.** Once Apple Health is connected, the app watches for new workouts with an observer query
  and background delivery (`enableBackgroundDelivery`, immediate; the `background` entitlement in
  app.json), and reads only what changed with an anchored query (`queryWorkoutSamplesWithAnchor`, anchor
  saved per account). iOS decides when to wake the app and may not do it at once (low power, force-quit), so
  the app also checks every time it opens and when Home is shown. Nothing polls in the background.
- **What's offered** (`features/workout/import/candidates.ts`): auto-recorded by another app, ≥ 5 minutes,
  ended in the last 7 days, not already added or dismissed, and not the same session as a Squad Six workout
  (half of the shorter one overlaps). A notification ("Workout detected") opens `import-workout`, which
  says before adding whether it can earn points. It uses the heart rate that came with the workout and the
  scoring rules of the day it was done (`import/counts.ts`, rules from `scoring_rule_versions`), and says only
  what it knows. Home lists waiting ones. An optional setting adds them without asking.
- **Adding** (`import_health_workout`): creates a finished workout with `origin = 'imported'`, the record's
  times and duration, **the squad the person was in when it started** (or none), and the record attached as evidence (overlap 1). The
  normal scorer runs; see the scoring decision of 2026-12-01 for the extra heart-rate condition. The same screen
  then becomes the page every workout ends with ([review](v2-review/import-workout.md)).
- **Duplicates.** A record id backs one workout ever (`workout_evidence` unique); an overlapping workout is
  returned instead of creating one, and takes the record as its evidence if it has none. Heart rate from outside the
  workout doesn't count.
- **Deletions.** The anchored query reports deleted records; `health_records_removed` withdraws imports made
  from them (state `abandoned`, points reversed in the ledger) and removes them as evidence from live
  workouts (rescored), within 7 days.
- **Permissions.** iOS never says whether reading was denied: with no access, nothing is found and nothing is
  offered. Settings → Notifications explains and offers Connect Apple Health.

### Heart rate that never arrived (2026-12-13)

Apple's permission sheet lists each type separately. Caleb allowed Workouts but not Heart Rate, so his
watch workouts (Ladder gym sessions, a 95-minute Apple Watch soccer game) were imported with **no heart
rate** and scored 0. iOS reports refused access as "no data", so nothing told him why.

- **Bug fixed:** `import_health_workout` stored heart-rate coverage 1.0 for a record with no heart rate
  (`least(1, null)` is 1 in Postgres). That invented measurement is removed by migration
  `20261213120000_heart_rate_recheck`, and the import now stores no coverage without readings.
- **Warning.** If a record came from a watch (device or source name contains "Watch") and no heart rate is
  readable, the app says Squad Six can't see heart rate and where to turn it on
  (`features/workout/heart-rate-access.tsx`), before adding, after adding, and on the workout.
  `import-workout` reads again when the person comes back from Settings.
- **Check heart rate again.** On a past workout whose watch record has no heart rate (within 7 days), the
  app re-reads Apple Health for that record's time and calls `recheck_workout_heart_rate`. The server
  accepts it only for the record already attached, only once (never replacing stored heart rate), and
  rescores by the same rules. No rule changed.
- **Onboarding v5** asks "Do you wear an Apple Watch?" after the account step. For a yes, a screen says to
  tap *Turn On All* and opens Apple's sheet ("Allow Apple Health"). It uses the existing `how_it_works`
  layout so older builds still load the flow.
- **iOS 27's sheet (seen on 27.2, 2026-12-25)** has no *Turn On All*. It lists Workouts and Heart Rate with one button
  for both, then asks how much to share: the past 30 days or everything, plus what comes after. Imports look back 7
  days, so 30 is enough. Settings then shows "Limited Access" for both, which is fine. Onboarding v9 names the two
  switches instead of the button.
