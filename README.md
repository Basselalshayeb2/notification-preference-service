# Notification Preferences Service

A small service that acts as the **single source of truth** for whether a given
notification may be sent to a user, over a given channel, at a given time. Other
product modules call it instead of each re-implementing opt-out logic.

It answers one core question:

> Given a `userId`, `notificationType`, `channel`, `region` and `datetime` —
> **allow** or **deny**, and why?

The decision combines four inputs, in this order of precedence:

1. **Global policies** — org/compliance-level deny rules (e.g. no marketing SMS in the EU). Hard block, wins over everything.
2. **User preferences** — explicit opt-in/opt-out per `(category, channel)`.
3. **Defaults** — used for any `(category, channel)` the user never touched.
4. **Quiet hours** — a per-user do-not-disturb window (timezone-aware). Critical categories (transactional, security) bypass it.

## Stack

- **TypeScript** (strict) on **Node.js 24 LTS** (minimum Node 22; see `.nvmrc`)
- **Express** HTTP API
- **PostgreSQL** via `pg`
- **Luxon** for timezone-aware time math
- **Zod** for request validation
- **Pino** for structured logging
- **Jest** + **Supertest** for tests

## Quick start

```bash
nvm use                       # selects Node 24 LTS from .nvmrc (or install Node >= 22)
npm install
cp .env.example .env          # adjust DATABASE_URL if needed

# 1. Start PostgreSQL (Docker is the easiest path)
docker compose up -d db

# 2. Apply schema + seed sample global policies
npm run db:setup              # = db:migrate && db:seed

# 3. Run the service (hot-reload)
npm run dev                   # listens on http://localhost:3000
```

Don't have Docker? Point `DATABASE_URL` at any local PostgreSQL and run
`npm run db:setup` followed by `npm run dev`.

### Run everything in Docker

```bash
docker compose up --build     # starts Postgres + the service, runs migrate+seed automatically
```

## Running the tests

```bash
npm test
```

**The test suite needs no database.** Tests run against in-memory implementations
of the repository ports, so `npm install && npm test` is enough to verify all
business behavior. Coverage maps directly to the brief's scenarios:

| Scenario                                 | Test                                                    |
| ---------------------------------------- | ------------------------------------------------------- |
| New-user defaults                        | `tests/application/preferencesService.test.ts`          |
| User opt-out                             | `tests/application/preferencesService.test.ts`          |
| Quiet hours (incl. overnight, timezones) | `tests/domain/quietHours.test.ts`, `evaluation.test.ts` |
| Global policies (incl. wildcards)        | `tests/domain/evaluation.test.ts`, service + API tests  |
| Idempotency                              | `tests/application/preferencesService.test.ts`          |
| HTTP contract + validation               | `tests/api/api.test.ts`                                 |

Other useful scripts: `npm run typecheck`, `npm run lint`, `npm run format`,
`npm run build`, `npm start`.

## Quality gates / CI

GitHub Actions (`.github/workflows/ci.yml`) runs on every push and PR:

- **verify** — `lint` → `format:check` → `typecheck` → `build` → `test`
- **db-smoke** — applies the schema + seed against a real PostgreSQL service
  container, twice, to prove migrations are idempotent.

Locally, the same gates are `npm run lint`, `npm run format:check`,
`npm run typecheck`, `npm test`. Linting (ESLint) and formatting (Prettier) are
separated: ESLint owns correctness, Prettier owns layout, and
`eslint-config-prettier` keeps them from fighting.

## API

### `GET /users/:id/preferences`

Returns the **effective** preferences (defaults merged with the user's overrides)
plus quiet hours. Every `(category, channel)` pair is present, tagged with its
`source` (`user` or `default`).

```jsonc
{
  "userId": "user-1",
  "preferences": [
    {
      "category": "transactional",
      "channel": "email",
      "enabled": true,
      "source": "default",
    },
    {
      "category": "marketing",
      "channel": "email",
      "enabled": false,
      "source": "user",
    },
    // ...
  ],
  "quietHours": {
    "timezone": "Europe/Berlin",
    "start": "22:00",
    "end": "08:00",
  },
}
```

### `POST /users/:id/preferences`

Declarative, **idempotent** update. Send `channels` and/or `quietHours`. Omit
`quietHours` to leave it unchanged; send `null` to clear it.

```jsonc
{
  "channels": [
    { "category": "marketing", "channel": "email", "enabled": false },
  ],
  "quietHours": {
    "timezone": "Europe/Berlin",
    "start": "22:00",
    "end": "08:00",
  },
}
```

Returns the updated preferences view (same shape as the `GET`).

### `POST /evaluate`

```jsonc
// request
{
  "userId": "user-1",
  "notificationType": "marketing",
  "channel": "sms",
  "region": "EU",
  "datetime": "2026-05-21T21:30:00Z"
}

// response
{ "decision": "deny", "reason": "blocked_by_global_policy" }
```

`reason` is one of: `allowed`, `disabled_by_user`, `disabled_by_default`,
`quiet_hours`, `blocked_by_global_policy`.

> **Note on naming.** The brief used compound types like `marketing_email`. This
> service models the **category** (`marketing`) and the **channel** (`email`) as
> two independent dimensions — `marketing_email` becomes
> `notificationType: "marketing"` + `channel: "email"`. This keeps the preference
> matrix orthogonal and avoids an explosion of compound enum values.

### `GET /health`

Liveness probe → `{ "status": "ok" }`.

## Architecture

Layered / ports-and-adapters, so the business rules never depend on Express or
PostgreSQL:

```
src/
  domain/          Pure business logic — no I/O, no framework imports
    types.ts         Channels, categories, decisions, policies, quiet hours
    catalog.ts       Default preference matrix + which categories are "critical"
    preferences.ts   Merge user overrides on top of defaults
    quietHours.ts    Timezone-aware window check (handles overnight windows)
    evaluation.ts    decide() — the pure decision engine (the heart of the service)
  application/
    ports.ts             Repository interfaces (the "ports")
    preferencesService.ts  Orchestrates repos + domain, emits log events
  infrastructure/
    db/              PostgreSQL adapters, schema, migrate + seed scripts
    memory/          In-memory adapters (used by tests)
  api/               Express routes, Zod validation, error handler
  app.ts             Builds the Express app from injected dependencies
  index.ts           Composition root (wires Postgres adapters + starts server)
```

### Key decisions

- **The decision engine (`decide`) is a pure function.** All I/O happens in the
  service layer; `decide` receives a fully-populated context and returns a
  verdict. This makes the most important logic exhaustively unit-testable and
  keeps precedence rules in one readable place.
- **Repository ports with two adapters.** The same `PreferencesService` runs over
  PostgreSQL in production and over in-memory maps in tests. Tests therefore
  require zero infrastructure and stay fast and deterministic.
- **Defaults & category metadata live in code, not the DB.** They encode product
  intent (and rarely change), so versioning them with the code is clearer than
  seeding rows. Only per-user state and configurable policies are persisted.
- **Updates are declarative upserts → idempotency for free.** A change sets an
  explicit desired state (`enabled: false`) rather than toggling, so replaying
  the same command is a no-op. Channel prefs are keyed by
  `(user_id, category, channel)`; quiet hours by `user_id`.
- **Wildcards in policies** (`'*'`) let one rule match any category/channel/region.

### Why no ORM?

The data model is small (three tables) and the queries are simple: idempotent
upserts plus one wildcard-matching `SELECT`. Hand-written SQL via `pg` keeps the
two things most worth seeing explicit — the `ON CONFLICT … DO UPDATE` that makes
updates idempotent, and the policy wildcard match — rather than hiding them
behind a query builder. There are no relations or joins that would make an ORM
earn its weight here, and fewer dependencies means fewer surprises on the
latency-sensitive `/evaluate` path (no lazy loading, no accidental N+1).

Crucially, **the architectural seam is the repository port, not the ORM.** The
domain and application layers depend only on `PreferencesRepository` /
`PolicyRepository`; nothing above `infrastructure/db/` knows SQL exists. Swapping
in Prisma, Drizzle or TypeORM later is a localized change to those adapter
classes and would not touch a single domain test. The one real trade-off of raw
`pg` — rows arrive typed as `any` — is contained by mapping them to domain types
at the repository boundary.

If a type-safe, SQL-first query layer were wanted, **Drizzle** would be the
natural fit: it keeps the SQL visible while adding compile-time-checked queries,
and it would slot in behind the existing ports.

## What I'd add next for production

- **AuthN/AuthZ** on the API (service-to-service auth; users editing only their own prefs).
- **Real migrations** (e.g. `node-pg-migrate`) with versioned, reversible steps instead of a single idempotent schema apply.
- **Policy management API/UI** + an audit log of who changed what and when (the change/decision events are already logged structurally).
- **Caching** of preferences/policies (e.g. Redis) since `/evaluate` is read-heavy and latency-sensitive, with invalidation on update.
- **Metrics**: counters for allow/deny by reason, and latency timers on `/evaluate` (the log events already carry the needed fields — see `preferencesService.ts`).
- **Per-channel quiet hours** and richer policy effects (e.g. allow-overrides, time/region-scoped policies).
- **Integration tests** against a real Postgres (e.g. Testcontainers) to complement the infra-free unit suite.
- **Bulk evaluate** endpoint for senders that fan out to many users at once.
