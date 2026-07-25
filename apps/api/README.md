## Local (no Docker)

Requires a Postgres instance reachable via `DATABASE_URL`.

```bash
cp .env.example .env   # edit if needed
npm install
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

`GET /` returns DB connection status, Postgres version, and the list of
tables in the `public` schema — temporary, for verifying the DB
connection during setup.

To stop and remove containers (keeps the `pgdata` volume):

```bash
docker compose down
```

To also wipe the DB volume:

```bash
docker compose down -v
```
