import { eq, sql } from "drizzle-orm"

import { db } from "../../db/client.js"
import {
  contactSplitKindEnum,
  settlementLinks,
  transactionSplits
} from "../../db/schema.js"
import { fromScaled, toScaled } from "./decimal.js"

type ContactSplitKind = (typeof contactSplitKindEnum.enumValues)[number]

const GIFT_KINDS = new Set<ContactSplitKind>(["gift_given", "gift_received"])

export class SettlementExceedsOutstandingError extends Error {
  constructor(amountApplied: string, outstanding: string) {
    super(
      `amountApplied (${amountApplied}) exceeds outstanding balance (${outstanding})`
    )
    this.name = "SettlementExceedsOutstandingError"
  }
}

export class InvalidSettlementAmountError extends Error {
  constructor(amountApplied: string) {
    super(`amountApplied (${amountApplied}) must be a positive amount`)
    this.name = "InvalidSettlementAmountError"
  }
}

export class SelfSettlementError extends Error {
  constructor(splitId: string) {
    super(`A split cannot settle itself (splitId: ${splitId})`)
    this.name = "SelfSettlementError"
  }
}

// Executor type for code that must run inside db.transaction(async (tx) => ...).
type LedgerTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

// Must be called from inside a db.transaction() callback: locks the settled
// split's row (SELECT ... FOR UPDATE) so concurrent linkSettlement calls
// against the same settledSplitId serialize instead of both reading a
// stale outstanding balance (TOCTOU).
const getOutstanding = async (
  tx: LedgerTransaction,
  splitId: string
): Promise<bigint> => {
  const [split] = await tx
    .select({ amount: transactionSplits.amount })
    .from(transactionSplits)
    .where(eq(transactionSplits.id, splitId))
    .for("update")

  if (!split) {
    throw new Error(`Split ${splitId} not found`)
  }

  const [settled] = await tx
    .select({
      total: sql<string>`coalesce(sum(${settlementLinks.amountApplied}), 0)`
    })
    .from(settlementLinks)
    .where(eq(settlementLinks.settledSplitId, splitId))

  return toScaled(split.amount) - toScaled(settled?.total ?? "0")
}

export const linkSettlement = async (
  settlingSplitId: string,
  settledSplitId: string,
  amountApplied: string
) => {
  const applied = toScaled(amountApplied)

  if (applied <= 0n) {
    throw new InvalidSettlementAmountError(amountApplied)
  }

  if (settlingSplitId === settledSplitId) {
    throw new SelfSettlementError(settlingSplitId)
  }

  return db.transaction(async (tx) => {
    const outstanding = await getOutstanding(tx, settledSplitId)

    if (applied > outstanding) {
      throw new SettlementExceedsOutstandingError(
        amountApplied,
        fromScaled(outstanding)
      )
    }

    const [link] = await tx
      .insert(settlementLinks)
      .values({ settlingSplitId, settledSplitId, amountApplied })
      .returning()

    return link
  })
}

export interface ContactKindBalance {
  kind: ContactSplitKind
  total: string
  outstanding: string
}

// Gifts are excluded from `outstanding` by domain rule (#3 in
// docs/domain/0001-ledger-model.md) — no expectation of repayment,
// so they never contribute to a "money owed" figure even if a
// settlement_links row exists against one.
export const getContactBalance = async (
  contactId: string
): Promise<ContactKindBalance[]> => {
  const totalsByKind = await db
    .select({
      kind: transactionSplits.kind,
      total: sql<string>`coalesce(sum(${transactionSplits.amount}), 0)`
    })
    .from(transactionSplits)
    .where(eq(transactionSplits.contactId, contactId))
    .groupBy(transactionSplits.kind)

  const settledByKind = await db
    .select({
      kind: transactionSplits.kind,
      settled: sql<string>`coalesce(sum(${settlementLinks.amountApplied}), 0)`
    })
    .from(settlementLinks)
    .innerJoin(
      transactionSplits,
      eq(settlementLinks.settledSplitId, transactionSplits.id)
    )
    .where(eq(transactionSplits.contactId, contactId))
    .groupBy(transactionSplits.kind)

  const settledMap = new Map(
    settledByKind
      .filter(
        (row): row is { kind: ContactSplitKind; settled: string } =>
          row.kind !== null
      )
      .map((row) => [row.kind, row.settled])
  )

  return totalsByKind
    .filter(
      (row): row is { kind: ContactSplitKind; total: string } =>
        row.kind !== null
    )
    .map(({ kind, total }) => ({
      kind,
      total,
      outstanding: GIFT_KINDS.has(kind)
        ? fromScaled(0n)
        : fromScaled(toScaled(total) - toScaled(settledMap.get(kind) ?? "0"))
    }))
}
