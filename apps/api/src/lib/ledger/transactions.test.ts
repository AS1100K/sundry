import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import { db } from "../../db/client.js"
import { transactionSplits, transactions } from "../../db/schema.js"
import {
  createTestAccount,
  createTestCategory,
  createTestContact,
  createTestUser
} from "../../../test/fixtures.js"
import {
  SplitAmountMismatchError,
  createTransactionWithSplits
} from "./transactions.js"

let accountId: string
let categoryId: string
let contactId: string

beforeEach(async () => {
  const user = await createTestUser()
  const account = await createTestAccount(user.id)
  const category = await createTestCategory(user.id)
  const contact = await createTestContact(user.id)
  accountId = account.id
  categoryId = category.id
  contactId = contact.id
})

describe("createTransactionWithSplits", () => {
  it("creates a transaction with a single category split matching the amount", async () => {
    const { transaction, splits } = await createTransactionWithSplits({
      accountId,
      amount: "50.00000000",
      date: "2026-07-26",
      splits: [{ categoryId, amount: "50.00000000" }]
    })

    expect(transaction.amount).toBe("50.00000000")
    expect(splits).toHaveLength(1)
    expect(splits[0].categoryId).toBe(categoryId)
  })

  it("splits a transaction across a category and a contact (dinner example)", async () => {
    const { transaction, splits } = await createTransactionWithSplits({
      accountId,
      amount: "50.00000000",
      date: "2026-07-26",
      splits: [
        { categoryId, amount: "25.00000000" },
        { contactId, kind: "reimbursement_owed", amount: "25.00000000" }
      ]
    })

    expect(transaction.amount).toBe("50.00000000")
    expect(splits).toHaveLength(2)
    const contactSplit = splits.find((s) => s.contactId === contactId)
    expect(contactSplit?.kind).toBe("reimbursement_owed")
    expect(contactSplit?.amount).toBe("25.00000000")
  })

  it("throws SplitAmountMismatchError when splits sum higher than the transaction amount", async () => {
    await expect(
      createTransactionWithSplits({
        accountId,
        amount: "50.00000000",
        date: "2026-07-26",
        splits: [{ categoryId, amount: "60.00000000" }]
      })
    ).rejects.toThrow(SplitAmountMismatchError)
  })

  it("throws SplitAmountMismatchError when splits sum lower than the transaction amount", async () => {
    await expect(
      createTransactionWithSplits({
        accountId,
        amount: "50.00000000",
        date: "2026-07-26",
        splits: [{ categoryId, amount: "40.00000000" }]
      })
    ).rejects.toThrow(SplitAmountMismatchError)
  })

  it("includes the canonical splits total and the raw transaction amount in the mismatch message", async () => {
    await expect(
      createTransactionWithSplits({
        accountId,
        amount: "50",
        date: "2026-07-26",
        splits: [{ categoryId, amount: "40.00000000" }]
      })
    ).rejects.toThrow(
      "Split amounts (40.00000000) must sum to transaction amount (50)"
    )
  })

  it("throws (rather than persisting) for a zero-amount transaction with no splits", async () => {
    // The amount-conservation check itself would pass (0n === 0n), but
    // drizzle's `.values([])` rejects an empty array before it ever reaches
    // the DB, so this currently throws instead of creating a splitless
    // transaction. Documents current behavior — not a validated invariant.
    await expect(
      createTransactionWithSplits({
        accountId,
        amount: "0",
        date: "2026-07-26",
        splits: []
      })
    ).rejects.toThrow()
  })

  it("rejects an empty splits array against a non-zero transaction amount", async () => {
    await expect(
      createTransactionWithSplits({
        accountId,
        amount: "50.00000000",
        date: "2026-07-26",
        splits: []
      })
    ).rejects.toThrow(SplitAmountMismatchError)
  })

  it("allows negative amounts as long as splits balance (no sign convention enforced)", async () => {
    const { transaction, splits } = await createTransactionWithSplits({
      accountId,
      amount: "-50.00000000",
      date: "2026-07-26",
      splits: [{ categoryId, amount: "-50.00000000" }]
    })

    expect(transaction.amount).toBe("-50.00000000")
    expect(splits[0].amount).toBe("-50.00000000")
  })

  it("surfaces a raw FK violation for a non-existent accountId", async () => {
    await expect(
      createTransactionWithSplits({
        accountId: "00000000-0000-0000-0000-000000000000",
        amount: "50.00000000",
        date: "2026-07-26",
        splits: [{ categoryId, amount: "50.00000000" }]
      })
    ).rejects.toThrow()
  })

  it("rolls back the transaction row when the splits insert fails", async () => {
    await expect(
      createTransactionWithSplits({
        accountId,
        amount: "50.00000000",
        date: "2026-07-26",
        splits: [
          {
            categoryId: "00000000-0000-0000-0000-000000000000",
            amount: "50.00000000"
          }
        ]
      })
    ).rejects.toThrow()

    const rows = await db
      .select()
      .from(transactions)
      .where(eq(transactions.accountId, accountId))
    expect(rows).toHaveLength(0)
  })

  it("enforces the discriminator CHECK constraint at the DB level even if the app layer is bypassed", async () => {
    // createTransactionWithSplits's `"categoryId" in split` branch would
    // silently drop contactId/kind for a malformed mixed input, so it can't
    // exercise this constraint — insert directly to bypass the app layer.
    const { transaction } = await createTransactionWithSplits({
      accountId,
      amount: "50.00000000",
      date: "2026-07-26",
      splits: [{ categoryId, amount: "50.00000000" }]
    })

    await expect(
      db.insert(transactionSplits).values({
        transactionId: transaction.id,
        amount: "50.00000000",
        categoryId,
        contactId,
        kind: "reimbursement_owed"
      })
    ).rejects.toThrow()
  })
})
