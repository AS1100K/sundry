# apps/api

Backend for Sundry.

## Stack

- Hono on Node.js
- DB/ORM, auth: see /docs/architecture/ for current decisions —
  not finalized in code yet.

## Commands

- `npm run dev` - runs a local server with hot reload
- `npm run build` - production build
- `npm run start` - run the production build
- `npm run format` - format code (Prettier)
- `npm run lint` - checks lint
- `npm run lint:fix` - fix lint

## References

- For Hono specific API questions, fetch <https://hono.dev/llms-small.txt> as a
  starting reference (<https://hono.dev/llms.txt> for the index, <https://hono.dev/llms-full.txt>
  for full detail) — but these reflect Hono's latest release, not necessarily the
  version used currently.

## Conventions

- Server should only have `/api/*` routes exposed.
