# 0001: Database and ORM

## Status

Accepted — 2026-07-25

## Context

`apps/api` needed a DB/ORM decision before any DB-dependent code (docker
setup, connection client, queries) could be written. Root `CLAUDE.md`
requires this be asked and recorded before adding a new DB.

## Decision

- Database: **PostgreSQL** (user-specified).
- Access layer: **Drizzle ORM** (`drizzle-orm` + `pg` driver), chosen over
  Prisma, Kysely, and raw `pg` for being lightweight, SQL-like, and
  TypeScript-first.

Schema/migrations use `drizzle-kit`: schema lives in
`apps/api/src/db/schema.ts`, generated SQL migrations in
`apps/api/src/db/migrations/` (committed). Migrations are applied via
`apps/api/src/db/migrate.ts` (`drizzle-orm/node-postgres/migrator`),
run automatically on every container start (`docker-compose.yml`
`api` service command runs `npm run db:migrate` before `npm run dev`)
and idempotently on restart.

First table: `users` (full name, email, password hash, timestamps) —
see `src/db/schema.ts`.

## Consequences

- `DATABASE_URL` is a required env var for `apps/api` (see
  `apps/api/.env.example`).
- Local dev DB runs via `apps/api/docker-compose.yml` (Postgres +
  hot-reloading API container); the `users` table exists on first
  boot with no manual step.
- Schema changes: edit `schema.ts`, run `npm run db:generate` to emit
  a new migration file, commit it. `npm run db:migrate` (or a
  container restart) applies it.
- `drizzle-kit` carries a known moderate `esbuild` dev-server advisory
  (GHSA-67mh-4wv8-2f99) transitively via `@esbuild-kit`, unfixed as of
  drizzle-kit 0.31.x. Accepted: it's a devDependency invoked only for
  local `generate`/`migrate`, never exposed as a network service.
