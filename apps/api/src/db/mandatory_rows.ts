import { sql } from "drizzle-orm"

import { db } from "./client.js"
import { category, defaultCategories } from "./schema.js"

export async function insertMandatoryRows() {
  await db
    .insert(category)
    .values(defaultCategories)
    .onConflictDoUpdate({
      target: category.id,
      set: {
        name: sql`EXCLUDED.name`,
        description: sql`EXCLUDED.description`
      }
    })
}
