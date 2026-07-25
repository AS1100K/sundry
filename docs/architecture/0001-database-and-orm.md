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

No schema/migrations tooling (`drizzle-kit`) is added yet — out of scope
until the app has actual tables to define. Only the connection client
(`apps/api/src/db/client.ts`) exists so far.

## Consequences

- `DATABASE_URL` is a required env var for `apps/api` (see
  `apps/api/.env.example`).
- Local dev DB runs via `apps/api/docker-compose.yml` (Postgres +
  hot-reloading API container).
- When real tables/migrations are needed, add `drizzle-kit` + a schema
  file and record that as a follow-up here or in a new ADR if the
  approach changes.
