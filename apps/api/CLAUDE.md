# apps/api

Backend for Sundry.

## Stack

- Hono on Node.js
- DB: Postgres via Drizzle ORM (`src/db/client.ts`) — see
  `/docs/architecture/0001-database-and-orm.md`. Schema in
  `src/db/schema.ts`, migrations in `src/db/migrations/`.
- Auth: better-auth (`src/lib/auth.ts`), Drizzle/Postgres adapter — see
  `/docs/architecture/0002-authentication.md`. Mounted at `/api/auth/*`
  in `src/index.ts` (handles signup/login/session/sign-out). Protect
  routes with `requireAuth` from `src/middleware/require-auth.ts`. Auth
  route docs (via the `openAPI()` plugin): `/api/auth/reference` (Scalar
  UI), raw spec at `/api/auth/open-api/generate-schema`.

## Commands

- `npm run dev` - runs a local server with hot reload
- `npm run build` - production build
- `npm run start` - run the production build
- `npm run format` - format code (Prettier)
- `npm run lint` - checks lint
- `npm run lint:fix` - fix lint
- `npm run typecheck` - generates types then checks code
- `npm run db:generate` - generate a migration from `src/db/schema.ts`
- `npm run db:migrate` - apply pending migrations to `DATABASE_URL`
- `npm run test` - run tests
- `npm run test:watch` - run tests while watching for file changes
- `npm run test:coverage` - run tests with vitest coverage resport

## Running with Docker (API + Postgres)

`docker-compose.yml` runs the API with hot reload alongside a Postgres
container. Migrations run automatically on every container start
(idempotent), so tables exist with no manual step. See `README.md`
for commands. Requires `.env` (copy from `.env.example`) — never
commit `.env`.

## References

- For Hono specific API questions, fetch <https://hono.dev/llms-small.txt> as a
  starting reference (<https://hono.dev/llms.txt> for the index, <https://hono.dev/llms-full.txt>
  for full detail) — but these reflect Hono's latest release, not necessarily the
  version used currently.

## Conventions

- Server should only have `/api/*` routes exposed.
