import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer
} from "@testcontainers/postgresql"
import { eq } from "drizzle-orm"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import type { db as Db, pool as Pool } from "./client.js"
import { category, defaultCategories } from "./schema.js"

// `client.ts` reads DATABASE_URL at import time, so the container must be
// up and the env var set before it (and mandatory_rows.ts, which imports
// it) are imported.
let container: StartedPostgreSqlContainer
let db: typeof Db
let pool: typeof Pool
let insertMandatoryRows: typeof import("./mandatory_rows.js").insertMandatoryRows

beforeAll(async () => {
  container = await new PostgreSqlContainer("postgres:17-alpine").start()
  process.env.DATABASE_URL = container.getConnectionUri()

  ;({ db, pool } = await import("./client.js"))
  ;({ insertMandatoryRows } = await import("./mandatory_rows.js"))

  await migrate(db, { migrationsFolder: "./src/db/migrations" })
}, 120_000)

afterAll(async () => {
  await pool.end()
  await container.stop()
})

describe("insertMandatoryRows", () => {
  it("inserts the default categories", async () => {
    await insertMandatoryRows()

    const rows = await db.select().from(category)

    expect(rows).toEqual(
      defaultCategories.map((c) => expect.objectContaining(c))
    )
  })

  it("is idempotent and resets rows edited out-of-band back to defaults", async () => {
    await insertMandatoryRows()

    const target = defaultCategories[0]
    await db
      .update(category)
      .set({ name: "Tampered", description: "Tampered" })
      .where(eq(category.id, target.id))

    await insertMandatoryRows()

    const rows = await db.select().from(category)
    expect(rows).toEqual(
      defaultCategories.map((c) => expect.objectContaining(c))
    )
  })
})
