import { randomUUID } from "node:crypto"

import { db } from "../src/db/client.js"
import {
  categories,
  contacts,
  ledgerAccounts,
  transactions,
  user
} from "../src/db/schema.js"

export const createTestUser = async (
  overrides: Partial<typeof user.$inferInsert> = {}
) => {
  const [row] = await db
    .insert(user)
    .values({
      id: randomUUID(),
      name: "Test User",
      email: `${randomUUID()}@example.test`,
      ...overrides
    })
    .returning()
  return row
}

export const createTestAccount = async (
  userId: string,
  overrides: Partial<typeof ledgerAccounts.$inferInsert> = {}
) => {
  const [row] = await db
    .insert(ledgerAccounts)
    .values({
      userId,
      name: "Test Account",
      type: "bank",
      currency: "USD",
      ...overrides
    })
    .returning()
  return row
}

export const createTestCategory = async (
  userId: string,
  overrides: Partial<typeof categories.$inferInsert> = {}
) => {
  const [row] = await db
    .insert(categories)
    .values({ userId, name: "Test Category", ...overrides })
    .returning()
  return row
}

export const createTestContact = async (
  userId: string,
  overrides: Partial<typeof contacts.$inferInsert> = {}
) => {
  const [row] = await db
    .insert(contacts)
    .values({ userId, name: "Test Contact", ...overrides })
    .returning()
  return row
}

export const createTestTransaction = async (
  accountId: string,
  overrides: Partial<typeof transactions.$inferInsert> = {}
) => {
  const [row] = await db
    .insert(transactions)
    .values({
      accountId,
      amount: "0.00000000",
      date: "2026-07-26",
      ...overrides
    })
    .returning()
  return row
}
