import { serve } from "@hono/node-server"
import { sql } from "drizzle-orm"
import { Hono } from "hono"

import { db } from "./db/client.js"

const app = new Hono()

// TEMP: DB connection debug route, remove once real /api/* routes exist.
app.get("/", async (c) => {
  try {
    const versionResult = await db.execute<{ version: string }>(
      sql`select version()`
    )
    const tablesResult = await db.execute<{ table_name: string }>(
      sql`select table_name from information_schema.tables where table_schema = 'public' order by table_name`
    )
    return c.json({
      connected: true,
      version: versionResult.rows[0]?.version,
      tables: tablesResult.rows.map((t) => t.table_name)
    })
  } catch (err) {
    return c.json(
      { connected: false, error: err instanceof Error ? err.message : err },
      500
    )
  }
})

serve(
  {
    fetch: app.fetch,
    port: 3000
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`)
  }
)
