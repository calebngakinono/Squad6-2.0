# Squad Six

Fitness consistency is easier when five people are counting on you. Squad Six puts you in a squad of up to
six, counts gym sessions logged live and sports recorded by your watch, and keeps an honest, auditable score
across four seasons a year and every month.

Status: early development. The mobile app is being built; this repo contains the mobile app (sign-in so far),
the web app, database and deploy pipeline. See [the MVP plan](docs/mvp-plan.md).

## Quick start (web)

Requires Node 24, pnpm and Docker.

```bash
pnpm install
pnpm db:start                 # local Supabase in Docker; prints the local publishable key
cp apps/web/.env.example apps/web/.env.local   # paste the PUBLISHABLE_KEY from db:start
pnpm dev                      # http://localhost:3000
```

## Quick start (mobile)

See [mobile setup](docs/mobile-setup.md). Expo Go is not supported; the app runs as a development build.

## Checks

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm test:e2e
pnpm db:test
```

## Docs

- [Architecture](docs/architecture.md)
- [Database schema](docs/database-schema.md)
- [Data integrity and privacy rules](docs/data-integrity.md)
- [MVP plan](docs/mvp-plan.md)
- [Scoring proposal](docs/scoring-proposal.md)
- [Health integrations](docs/health-integrations.md)
- [Mobile setup](docs/mobile-setup.md)
- [Device spike](docs/device-spike.md)
- [Testing strategy](docs/testing-strategy.md)
- [Branches, PRs and releases](docs/workflow.md)
- [Deployment and rollback](docs/deployment.md)
- [Engineering instructions for AI assistants](CLAUDE.md)
