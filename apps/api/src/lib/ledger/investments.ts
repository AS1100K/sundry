import { and, asc, desc, eq, sql } from "drizzle-orm"

import { db } from "../../db/client.js"
import {
  holdingsLots,
  ledgerAccounts,
  priceCache,
  realizedPnl,
  transactions
} from "../../db/schema.js"
import { fromScaled, multiplyScaled, toScaled } from "./decimal.js"

export class InvalidAccountTypeError extends Error {
  constructor(accountId: string, type: string) {
    super(
      `Account ${accountId} has type "${type}", expected brokerage or crypto_wallet`
    )
    this.name = "InvalidAccountTypeError"
  }
}

export class InsufficientLotsError extends Error {
  constructor(symbol: string, requestedQty: string, availableQty: string) {
    super(
      `Insufficient lots for ${symbol}: requested ${requestedQty}, only ${availableQty} available`
    )
    this.name = "InsufficientLotsError"
  }
}

// Executor type for code that must run inside db.transaction(async (tx) => ...).
type LedgerTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

const requireInvestmentAccount = async (accountId: string) => {
  const [account] = await db
    .select()
    .from(ledgerAccounts)
    .where(eq(ledgerAccounts.id, accountId))

  if (!account) {
    throw new Error(`Account ${accountId} not found`)
  }

  if (account.type !== "brokerage" && account.type !== "crypto_wallet") {
    throw new InvalidAccountTypeError(accountId, account.type)
  }

  return account
}

export const recordBuy = async (
  accountId: string,
  symbol: string,
  qty: string,
  price: string,
  buyTransactionId: string
) => {
  await requireInvestmentAccount(accountId)

  const [transaction] = await db
    .select()
    .from(transactions)
    .where(eq(transactions.id, buyTransactionId))

  if (!transaction) {
    throw new Error(`Transaction ${buyTransactionId} not found`)
  }

  const [lot] = await db
    .insert(holdingsLots)
    .values({
      accountId,
      symbol,
      qty,
      remainingQty: qty,
      buyPrice: price,
      buyDate: transaction.date,
      buyTransactionId
    })
    .returning()

  return lot
}

export const recordSell = async (
  accountId: string,
  symbol: string,
  qty: string,
  price: string,
  sellTransactionId: string
) => {
  const account = await requireInvestmentAccount(accountId)
  const sellPrice = toScaled(price)

  return db.transaction(async (tx: LedgerTransaction) => {
    const orderDirection = account.costBasisMethod === "fifo" ? asc : desc

    // Lock open lots (SELECT ... FOR UPDATE) so concurrent sells against the
    // same account/symbol serialize instead of both consuming stale
    // remainingQty (same TOCTOU concern as linkSettlement in settlements.ts).
    const lots = await tx
      .select()
      .from(holdingsLots)
      .where(
        and(
          eq(holdingsLots.accountId, accountId),
          eq(holdingsLots.symbol, symbol),
          sql`${holdingsLots.remainingQty} > 0`
        )
      )
      .orderBy(
        orderDirection(holdingsLots.buyDate),
        orderDirection(holdingsLots.createdAt)
      )
      .for("update")

    let remaining = toScaled(qty)
    const realizedRows: (typeof realizedPnl.$inferSelect)[] = []

    for (const lot of lots) {
      if (remaining <= 0n) break

      const available = toScaled(lot.remainingQty)
      const consumed = available < remaining ? available : remaining
      const costBasis = multiplyScaled(consumed, toScaled(lot.buyPrice))
      const proceeds = multiplyScaled(consumed, sellPrice)

      await tx
        .update(holdingsLots)
        .set({ remainingQty: fromScaled(available - consumed) })
        .where(eq(holdingsLots.id, lot.id))

      const [row] = await tx
        .insert(realizedPnl)
        .values({
          accountId,
          symbol,
          sellTransactionId,
          lotId: lot.id,
          qty: fromScaled(consumed),
          costBasis: fromScaled(costBasis),
          proceeds: fromScaled(proceeds),
          pnl: fromScaled(proceeds - costBasis)
        })
        .returning()
      realizedRows.push(row)

      remaining -= consumed
    }

    if (remaining > 0n) {
      throw new InsufficientLotsError(
        symbol,
        qty,
        fromScaled(toScaled(qty) - remaining)
      )
    }

    return realizedRows
  })
}

export interface UnrealizedPnl {
  symbol: string
  qty: string
  costBasis: string
  marketPrice: string | null
  unrealizedPnl: string | null
}

// Live calculation from open lots (remainingQty > 0) joined against
// price_cache's latest row per symbol — never reads
// unrealized_pnl_snapshots, which is a separate write path purely for
// historical trend charts (see docs/domain/0001-ledger-model.md #7).
export const getUnrealizedPnl = async (
  accountId: string
): Promise<UnrealizedPnl[]> => {
  const openLotTotals = await db
    .select({
      symbol: holdingsLots.symbol,
      qty: sql<string>`coalesce(sum(${holdingsLots.remainingQty}), 0)`,
      // remainingQty * buyPrice multiplies two scale-8 numerics, which
      // Postgres widens to scale 16 — round back down to scale 8 to match
      // every other amount column before it round-trips through toScaled.
      costBasis: sql<string>`round(coalesce(sum(${holdingsLots.remainingQty} * ${holdingsLots.buyPrice}), 0), 8)`
    })
    .from(holdingsLots)
    .where(
      and(
        eq(holdingsLots.accountId, accountId),
        sql`${holdingsLots.remainingQty} > 0`
      )
    )
    .groupBy(holdingsLots.symbol)

  const results: UnrealizedPnl[] = []

  for (const lotTotal of openLotTotals) {
    const [latestPrice] = await db
      .select()
      .from(priceCache)
      .where(eq(priceCache.symbol, lotTotal.symbol))
      .orderBy(desc(priceCache.fetchedAt))
      .limit(1)

    const marketPrice = latestPrice?.price ?? null
    const unrealizedPnl = marketPrice
      ? fromScaled(
          multiplyScaled(toScaled(lotTotal.qty), toScaled(marketPrice)) -
            toScaled(lotTotal.costBasis)
        )
      : null

    results.push({
      symbol: lotTotal.symbol,
      qty: lotTotal.qty,
      costBasis: lotTotal.costBasis,
      marketPrice,
      unrealizedPnl
    })
  }

  return results
}
