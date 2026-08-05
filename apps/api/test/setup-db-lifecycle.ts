import { sql } from "drizzle-orm"
import { afterEach } from "vitest"

import { db } from "../src/db/client.js"

afterEach(async () => {
  await db.execute(sql`
    TRUNCATE TABLE
      "unrealized_pnl_snapshots",
      "realized_pnl",
      "holdings_lots",
      "price_cache",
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
