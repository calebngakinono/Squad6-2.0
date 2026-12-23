# Scoring reference models

What the scoring rules *say*, in TypeScript, to check what the database *does*. Used by tests only: the points people
get are always calculated in Postgres.

| File | What |
|---|---|
| `v2.ts` | Scoring v2, written from the approved specification, never from the SQL. The database side doesn't exist yet |
| `v1.ts` | Scoring v1, so that its results can't move by accident |
| `v2-cases.json` | 200 random histories with the results of the separate Python model the specification was tested with |
| `compare-v1.ts` | Random days through the database and through `v1.ts`, every field compared |
| `random.ts` | Seeded random numbers: a failure prints the seed that repeats it |

```bash
pnpm --filter @squad-six/shared test                                        # models, 500 histories per property
SEED=1 HISTORIES=20000 pnpm --filter @squad-six/shared test scoring-reference
pnpm scoring:compare postgresql://postgres:postgres@127.0.0.1:25322/postgres 4000 7   # local database only
PLANT_MISTAKE=1 pnpm scoring:compare <url>                                  # must fail
```

Points are whole numbers, so there is no tolerance. When the SQL and a model disagree, the specification decides which
one is wrong.
