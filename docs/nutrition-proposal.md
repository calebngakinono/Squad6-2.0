# Nutrition: technical approach, costs and rewards (for Caleb's approval)

Status, 2026-12-08: food logging is built and works **without any paid service**. Two decisions:

1. **Photo and description estimates:** ✅ **approved by Caleb on 2026-12-08 with Claude Haiku 5.5.** They go
   live once `ANTHROPIC_API_KEY` is set on Railway (steps at the end of §2).
2. **Nutrition rewards:** ✅ **Caleb chose separate Fuel XP on 2026-12-08.** Built as described in §3.

The release on 2026-12-09 does not depend on either. Nutrition can ship after it.

## 1. What works today (free)

| Way to log | Where the numbers come from | Cost |
|---|---|---|
| Search | USDA FoodData Central: 13,603 foods (Foundation, SR Legacy and FNDDS mixed dishes), imported into our own database. Public domain. | Free |
| Barcode | Open Food Facts live API, called from the phone. ODbL licence, credited on the barcode screen. About 15 reads a minute per user allowed. | Free |
| Enter the numbers | Typed by the person; they say whether it's "from a label" or "my own estimate" (≈) | Free |
| Read a label (2026-12-08) | A photo of the nutrition panel; the model copies the printed values (never estimates), the server refuses readings that can't add up, and the person checks every number in Enter the numbers | ≈ $0.0004 each (Haiku), same allowance |
| Fix an estimate in words | "Half that rice, it was fried": re-estimates only the estimated foods | ≈ $0.0002 each (text) |
| Saved meals, recent foods, edit, delete | Our database | Free |
| Photo / description estimates | Approved (Haiku 5.5); live once the API key is set. Until then the endpoint answers "not switched on" and the app points people to search, barcode or typing. | See §2 |

Every food records its source (`usda`, `open_food_facts`, `label`, `manual`, `estimate`). Estimates show as
"≈" everywhere. The server refuses numbers that can't be right: more calories from the macros than the
total, or more than about 9.5 kcal per gram.

## 2. Photo estimates: how they work and what they cost

**How it works.** The phone shrinks the photo to 1,024 px and strips its location data. It sends the photo
to our website endpoint (`/api/food-scan` on Railway), which already deploys server-only code. The API key
lives only there, never on a phone.

The model returns only food names, a USDA search phrase, grams and how sure it is. **It never gives
calories.** The phone looks each food up in the USDA foods and multiplies the values by the grams. So every
number traces back to published data, and the person checks every food before saving. A food with no USDA
match gets no numbers until the person finds it or types the numbers in.

There is a limit of 40 estimates per person per day, counted in the database.

**Recommended model: Claude Haiku 5.5.** It's the cheapest current model that can read photos, and it supports
structured output. Prices are from Anthropic's published pricing (checked 2026-12-08): $0.10 per million input
tokens and $0.50 per million output tokens. A 1,024×768 photo is about 1,036 tokens.

| | Per estimate | 100 users | 1,000 users | 10,000 users |
|---|---|---|---|---|
| Claude Haiku 5.5 (recommended) | ≈ $0.0004 | **≈ $2.60 / month** | **≈ $26 / month** | **≈ $260 / month** |
| Claude Sonnet 5.5 (more accurate, if needed) | ≈ $0.009 | ≈ $52 | ≈ $520 | ≈ $5,200 |
| Edamam Vision (specialised API) | $69/month + $0.015 each | ≈ $150 | ≈ $880 | ≈ $8,170 |
| Passio Nutrition AI | ≈ $0.015–0.15 each | ≈ $900 | ≈ $3,600 | ≈ $11,700 |

**Assumptions behind the monthly figures:**
- Each user does 54 photo estimates and 9 text estimates a month. That's a heavy user: about two a day.
- The model's internal reasoning is billed as output and could double or triple these figures. The endpoint
  sets the lowest effort level to keep that down.
- Measure the real cost in the first week. The daily limit keeps the worst case at about $0.50 per person
  per month.

**Speed.** Expect about 3–8 seconds. The app returns to the diary straight away and shows a "Looking at your
meal…" card while it waits.

**Privacy.**
- By default, Anthropic doesn't train on data sent through its API.
- We store the photo in a private bucket that only its owner can read. It is deleted with the account.

**Accuracy (what to promise).** Published studies find photo estimates off by about 36% on average, even
with the best models. Real-world photos can be off by 50–90%, and drinks are worse. The biggest source of
error is portion size. That's why:
- the app shows "≈" on every estimate,
- it flags foods it's unsure about,
- it asks about oil, sauces and sugar,
- it makes portions easy to change,
- and it never says an estimate is exact.

**To switch it on (approved 2026-12-08):**
1. Create an Anthropic API key with a monthly spending limit (suggested: $50 to start).
2. Set `ANTHROPIC_API_KEY` on the Railway web service.
3. Optionally set `FOOD_SCAN_MODEL` to change the model without a code change.
4. In the first week, check spend in the Anthropic console against the estimate above (about $0.0004 per
   estimate before reasoning tokens). If it's well above, lower the daily limit in `begin_food_scan` with a
   new migration.

## 3. Nutrition rewards: recommendation

**Recommendation: separate progression XP, not competitive points.** Food logs are self-reported and can't be
verified. Your approved rule (decision 4 in `scoring-proposal.md`) gives 0 competitive points to anything
unverified. Putting nutrition on the leaderboard would break that rule.

**Leaderboard effect of the alternative: a tightly capped competitive bonus.** Assume 5 points a day, at most
25 a week:
- **Maximum a year:** 1,300 points. That's about 2% for a committed athlete (around 62,400 workout points a
  year) and about 4% for a casual one (around 34,000).
- **The fairness problem:** someone who never trains but logs every day would gain 1,300 points. That's
  more than five maximum workouts, and they'd earn it by typing, which nobody can check.
- **Squads of six:** the gap could reach 7,800 points a season, enough to reorder close city tables.

That's why I don't recommend it.

**Fuel XP, as built (approved 2026-12-08; personal progression, never on any leaderboard or squad total):**

| Rule | Value |
|---|---|
| A day counts when | At least 2 meals are logged, at least 2 hours apart, each with at least one food |
| XP for a counted day | 10 |
| Most a week | 50 (5 counted days); weekends aren't required |
| What never earns XP | Eating less, being under target, a deficit, any calorie or macro amount, weight change |
| Backfilling | Only meals logged by the end of the next day (UTC) count, so nobody can fill a week in at once |
| Corrections | Deleting a meal that a counted day relied on takes the XP away at once |
| Who calculates it | The server: `my_fuel(season)` works it out from the meals every time it's read. Nothing is stored, so it can't be awarded twice and needs no adjustments |
| Shown as | "Fuel: 4 of 5 days this week", private to the person. No streak pressure and no paid restores. |

**Abuse protections:**
- at most one counted day per date (the function groups by day);
- the 2-hour spacing stops someone logging two empty meals at once;
- the 50-per-week cap;
- no reward tied to any number eaten;
- the XP never touches competitive points, squad totals or challenges.

The Nutrition tab shows a Fuel card: five marks for the week, the season's XP, a hint for today, and an
info button that explains the rules. pgTAP tests are in `supabase/tests/fuel.test.sql`. A week that spans
a season boundary is split between the two seasons.

## 4. Privacy (built in)

- **Private by default.** Meals, goals, weight and photos are readable only by their owner (RLS, with pgTAP
  tests proving it).
- **Nothing is shared automatically** with the squad or Social.
- **Account deletion** removes meals, goals, weight entries, scan counts and meal photos.
- **Wellbeing:** target suggestions never go below 1,200 kcal or more than 15% under maintenance. The screen
  says they're estimates, not medical advice, and suggests seeing a professional for pregnancy, health
  conditions or a history of disordered eating. Suggested targets aren't offered to under-16s.
