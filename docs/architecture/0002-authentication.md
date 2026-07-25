# 0002: Authentication

## Status

Accepted — 2026-07-25

## Context

`apps/api` needed login/signup and a way to gate routes to authenticated
users. Root `CLAUDE.md` requires an auth library be discussed and recorded
before adopting one; `apps/api/CLAUDE.md` explicitly flagged auth as
unfinalized.

Two options were considered: hand-rolled auth (custom handlers + a Hono
middleware, using small focused libs for hashing/JWT) vs. an auth library.
Hand-rolled would have fit the pre-existing `users` table (`fullName`,
`email`, `passwordHash`) with no schema change, but means owning password
hashing, session/cookie handling, and CSRF correctness ourselves.

## Decision

- Library: **better-auth** (`better-auth` + `@better-auth/drizzle-adapter`),
  using its `email/password` provider. Chosen for native Hono and Drizzle
  integration and because it removes an entire class of hand-rolled-auth
  bugs (hashing, session/cookie handling, CSRF) at the cost of one more
  dependency and adopting its schema conventions.
- Session strategy: better-auth's default — a DB-backed `session` table,
  httpOnly cookie, revocable (no JWT/stateless tokens).
- Password hashing: better-auth's default (scrypt), not the project's own
  choice — not something we configure directly.
- Schema: adopted better-auth's own table/column conventions (`user`,
  `session`, `account`, `verification`, generated via
  `npx @better-auth/cli generate` from `apps/api/src/lib/auth.ts`) rather
  than remapping onto the old hand-written `users` table. The original
  `users` table and its migration (`0000_zippy_felicia_hardy`) had never
  shipped anywhere, so they were replaced outright — see
  `apps/api/src/db/schema.ts` and the regenerated `0000_*` migration.
- Routes: better-auth's catch-all handler is mounted at `/api/auth/*`
  (`app.on(["POST", "GET"], "/api/auth/*", ...)` in `src/index.ts`), which
  is what actually exposes signup (`POST /api/auth/sign-up/email`) and
  login (`POST /api/auth/sign-in/email`), plus session/sign-out endpoints
  — none of these are hand-written route handlers.
- Route protection: `src/middleware/require-auth.ts` reads the session via
  `auth.api.getSession({ headers })`, 401s if absent, otherwise sets
  `user`/`session` on Hono context. Applied per-route (e.g. `/api/status`),
  not globally.

## Consequences

- New required env vars for `apps/api`: `BETTER_AUTH_SECRET`,
  `BETTER_AUTH_URL`, `WEB_APP_URL` (see `.env.example`,
  `docker-compose.yml`).
- Cross-origin requests from `apps/web` need `credentials: "include"` on
  fetch calls for the session cookie to be sent; CORS is scoped to
  `WEB_APP_URL` with `credentials: true`. In non-production
  (`NODE_ENV !== "production"`), both the CORS origin (`src/index.ts`)
  and better-auth's `trustedOrigins` (`src/lib/auth.ts`) instead accept
  any `localhost`/`127.0.0.1` port, since Vite silently shifts ports
  (`5173`, `5174`, ...) when one is already taken. Production keeps the
  strict single-origin match. Whether CORS is needed in production at
  all is still open — it depends on whether `apps/web` ends up served
  same-origin with the API (e.g. via the planned single Docker image) or
  from a separate host; revisit once that's decided.
- `better-auth`'s dependency tree pulls in `drizzle-kit`, which carries the
  same moderate `esbuild` dev-server advisory (GHSA-67mh-4wv8-2f99) already
  accepted in `0001-database-and-orm.md` for the same reason: local
  tooling, never exposed as a network service.
- Schema changes to auth tables should go through better-auth's config
  (`src/lib/auth.ts`) and `npx @better-auth/cli generate`, not hand-edits
  to the generated tables in `schema.ts`, to stay in sync with the
  library's expectations.
