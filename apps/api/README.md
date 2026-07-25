## Local (no Docker)

Requires a Postgres instance reachable via `DATABASE_URL`.

```bash
cp .env.example .env   # edit if needed
npm install
npm run db:migrate     # creates/updates tables
npm run dev
```

```bash
open http://localhost:3000
```

## Docker (API + Postgres, hot reload)

```bash
cp .env.example .env   # edit POSTGRES_PASSWORD at least
docker compose up --build
```

```bash
open http://localhost:3000
```

Source is bind-mounted into the container, so edits on the host are
picked up by `tsx watch` without rebuilding the image.

Migrations run automatically before the server starts on every
`up`/restart (idempotent), so tables exist with no manual step.

`GET /` returns DB connection status, Postgres version, and the list of
tables in the `public` schema — temporary, for verifying the DB
connection during setup.

## Schema changes

```bash
# 1. edit src/db/schema.ts
npm run db:generate    # writes a new file in src/db/migrations/
npm run db:migrate     # applies it (or just restart the Docker api service)
```

Commit the generated migration file alongside the schema change.

To stop and remove containers (keeps the `pgdata` volume):

```bash
docker compose down
```

To also wipe the DB volume:

```bash
docker compose down -v
```
