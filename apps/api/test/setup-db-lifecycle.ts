import { sql } from "drizzle-orm"
import { afterEach } from "vitest"

import { db } from "../src/db/client.js"

afterEach(async () => {
  await db.execute(sql`
    TRUNCATE TABLE
      "settlement_links",
      "transaction_splits",
      "transactions",
      "contacts",
      "categories",
      "accounts",
      "user"
    RESTART IDENTITY CASCADE
  `)
})
