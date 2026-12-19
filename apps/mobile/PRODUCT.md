# Product

<!-- impeccable:product-schema 1 -->

## Platform

ios

iPhone first. Android (React Native, same codebase) comes after the first release and reuses this design; it is not designed separately for now.

## Users

Adults, roughly 18–40, who want to work out but struggle to stay consistent alone: they start strong and fall off after a few weeks, usually because nobody notices when they skip. They join a squad with friends, or with people in their city, so that five other people are counting on them.

Secondary: squad captains, who create a squad, share the invite code, and approve who joins after reading the person's details and note.

## Product Purpose

Squad Six is a social fitness accountability app. People join squads of up to six, log gym workouts live or bring in runs, rides and sports from Apple Health, earn server-calculated points, and compete as a squad through four seasons a year (Winter, Spring, Summer, Fall) and monthly standings. Success is a person still working out with their squad weeks and months after they joined.

Everything competitive is free (2026-12-17). The only paid product is the optional Squad Six Nutrition subscription (AI food recognition), sold through RevenueCat when it launches; it never changes points or rankings. There is no Squad Six Pro.

## Positioning

Accountability comes from a small, fixed team, not from an algorithm, a coach or willpower. Points are trusted because they are computed on the server from live set logs and Apple Health workouts with heart rate, so a squad's rank reflects real work. Squads and athletes are ranked in their city and their country, every month and every season.

## Operating Context

- Used one-handed, often mid-workout, outdoors, in a gym, sweaty, glancing at the screen.
- Main loop: open app → start a live workout → pause/resume → finish → see the points breakdown → see the squad's standing.
- Weekly rhythm: weekly goal, weekly challenges (Bronze/Silver/Gold, 250-point weekly cap), squad activity over the last 7 days.
- Seasons and daily limits use the person's home time zone.
- Onboarding is a server-configured, resumable flow that explains before it asks (v8, 2026-12-19): the gap and the plan, privacy and commitments, the account, then any watch or tracker, an optional Nutrition intro and "Free to compete. Always." There is no paywall.
- A Fiverr/Figma designer may replace the visual design later; all styling stays in central tokens and shared components.

## Capabilities and Constraints

- Built: email, Apple and Google sign-in; onboarding engine (server-configured flows); squads (create, invite code, join request with note, captain approval, max six, roles); live workouts (set logging, pause/resume, offline queue, app-restart recovery); Apple Health imports and evidence; training places with an opt-in gym check; scoring (Base + Verification + Performance, daily limits); squad standings; weekly challenges; workout history; squad activity; settings and account deletion.
- On hold: Android and Health Connect (until Caleb is ready), sponsored prizes. Not live: Nutrition purchases (built, switched off).
- Points are server-authoritative: the client never calculates awarded points.
- Precise location is never shown to other users; teammates see city at most.
- A squad needs 4 members to be ranked; squad score is the plain total of members' points.
- Terms: squad, captain, member, season, live workout, points, standings, challenge, Squad Six Nutrition.
- Nutrition prices (proposed for testing): $5.99 a month, $49.99 a year; configurable, not on sale yet.

## Brand Commitments

- Name: Squad Six. Tagline in use: "Fitness consistency is easier when five people are counting on you."
- Voice: a warm teammate. Direct and encouraging, never shaming; notices when you skip without guilt-tripping. Plain words, short sentences.

## Evidence on Hand

- No users, ratings, reviews, testimonials, press or usage statistics exist yet. Never invent any of them, in the app, onboarding, paywall or store listing.
- Personalized numbers may be shown only when computed from the person's own answers or data.
- Any research claim must show its source.
- City data © GeoNames (CC BY 4.0) must be credited in the app.

## Product Principles

1. **Nothing on screen is fabricated.** Every fitness number states its source (live, synced, manual, estimated); missing data shows as not recorded.
2. **The squad is the product.** Every screen should make the five other people feel present.
3. **Fair beats flashy.** Points and ranks must feel trustworthy and explainable; show the breakdown.
4. **Encourage, never shame.** Missed days are met with a way back, not a penalty message.
5. **Free to compete, honest upsell.** The free app is complete; Nutrition is always skippable ("Continue for free" visible) and never changes competition.

## Accessibility & Inclusion

Text scales with iOS Dynamic Type without clipping; touch targets at least 44pt; body text at least 4.5:1 contrast in light and dark mode; usable one-handed.
