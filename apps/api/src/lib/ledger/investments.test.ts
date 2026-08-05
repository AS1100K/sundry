import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import { db } from "../../db/client.js"
import { holdingsLots, priceCache, realizedPnl } from "../../db/schema.js"
import {
  createTestAccount,
  createTestTransaction,
  createTestUser
} from "../../../test/fixtures.js"
import {
  InsufficientLotsError,
  InvalidAccountTypeError,
  getUnrealizedPnl,
  recordBuy,
  recordSell
} from "./investments.js"

let userId: string

beforeEach(async () => {
  const user = await createTestUser()
  userId = user.id
})

const createInvestmentAccount = (
  overrides: Parameters<typeof createTestAccount>[1] = {}
) =>
  createTestAccount(userId, {
    type: "brokerage",
    currency: "USD",
    ...overrides
  })

describe("recordBuy", () => {
  it("creates a lot with remainingQty starting equal to qty and buyDate from the transaction", async () => {
    const account = await createInvestmentAccount()
    const transaction = await createTestTransaction(account.id, {
      date: "2026-01-15"
    })

    const lot = await recordBuy(
      account.id,
      "AAPL",
      "10.00000000",
      "150.00000000",
      transaction.id
    )

    expect(lot.qty).toBe("10.00000000")
    expect(lot.remainingQty).toBe("10.00000000")
    expect(lot.buyPrice).toBe("150.00000000")
    expect(lot.buyDate).toBe("2026-01-15")
    expect(lot.buyTransactionId).toBe(transaction.id)
  })

  it("rejects an account that isn't brokerage or crypto_wallet", async () => {
    const account = await createTestAccount(userId, { type: "bank" })
    const transaction = await createTestTransaction(account.id)

    await expect(
      recordBuy(account.id, "AAPL", "10", "150", transaction.id)
    ).rejects.toThrow(InvalidAccountTypeError)
  })

  it("throws when the buy transaction does not exist", async () => {
    const account = await createInvestmentAccount()

    await expect(
      recordBuy(
        account.id,
        "AAPL",
        "10",
        "150",
        "00000000-0000-0000-0000-000000000000"
      )
    ).rejects.toThrow(/not found/)
  })
})

describe("recordSell", () => {
  it("consumes the oldest lot first under fifo", async () => {
    const account = await createInvestmentAccount({ costBasisMethod: "fifo" })
    const buy1 = await createTestTransaction(account.id, {
      date: "2026-01-01"
    })
    const buy2 = await createTestTransaction(account.id, {
      date: "2026-02-01"
    })
    await recordBuy(account.id, "AAPL", "10", "100.00000000", buy1.id)
    await recordBuy(account.id, "AAPL", "10", "120.00000000", buy2.id)

    const sell = await createTestTransaction(account.id, {
      date: "2026-03-01"
    })
    const rows = await recordSell(
      account.id,
      "AAPL",
      "10",
      "150.00000000",
      sell.id
    )

    expect(rows).toHaveLength(1)
    expect(rows[0].costBasis).toBe("1000.00000000") // 10 * 100 (the older lot)
    expect(rows[0].proceeds).toBe("1500.00000000")
    expect(rows[0].pnl).toBe("500.00000000")

    const lots = await db
      .select()
      .from(holdingsLots)
      .where(eq(holdingsLots.accountId, account.id))
    const olderLot = lots.find((l) => l.buyPrice === "100.00000000")
    const newerLot = lots.find((l) => l.buyPrice === "120.00000000")
    expect(olderLot?.remainingQty).toBe("0.00000000")
    expect(newerLot?.remainingQty).toBe("10.00000000")
  })

  it("consumes the newest lot first under lifo", async () => {
    const account = await createInvestmentAccount({ costBasisMethod: "lifo" })
    const buy1 = await createTestTransaction(account.id, {
      date: "2026-01-01"
    })
    const buy2 = await createTestTransaction(account.id, {
      date: "2026-02-01"
    })
    await recordBuy(account.id, "AAPL", "10", "100.00000000", buy1.id)
    await recordBuy(account.id, "AAPL", "10", "120.00000000", buy2.id)

    const sell = await createTestTransaction(account.id, {
      date: "2026-03-01"
    })
    const rows = await recordSell(
      account.id,
      "AAPL",
      "10",
      "150.00000000",
      sell.id
    )

    expect(rows).toHaveLength(1)
    expect(rows[0].costBasis).toBe("1200.00000000") // 10 * 120 (the newer lot)

    const lots = await db
      .select()
      .from(holdingsLots)
      .where(eq(holdingsLots.accountId, account.id))
    const olderLot = lots.find((l) => l.buyPrice === "100.00000000")
    const newerLot = lots.find((l) => l.buyPrice === "120.00000000")
    expect(olderLot?.remainingQty).toBe("10.00000000")
    expect(newerLot?.remainingQty).toBe("0.00000000")
  })

  it("spans multiple lots and writes one realized_pnl row per lot touched", async () => {
    const account = await createInvestmentAccount({ costBasisMethod: "fifo" })
    const buy1 = await createTestTransaction(account.id, {
      date: "2026-01-01"
    })
    const buy2 = await createTestTransaction(account.id, {
      date: "2026-02-01"
    })
    await recordBuy(account.id, "AAPL", "5", "100.00000000", buy1.id)
    await recordBuy(account.id, "AAPL", "10", "120.00000000", buy2.id)

    const sell = await createTestTransaction(account.id, {
      date: "2026-03-01"
    })
    const rows = await recordSell(
      account.id,
      "AAPL",
      "8",
      "150.00000000",
      sell.id
    )

    expect(rows).toHaveLength(2)
    const fromFirstLot = rows.find((r) => r.costBasis === "500.00000000") // 5 * 100
    const fromSecondLot = rows.find((r) => r.costBasis === "360.00000000") // 3 * 120
    expect(fromFirstLot?.qty).toBe("5.00000000")
    expect(fromSecondLot?.qty).toBe("3.00000000")

    const lots = await db
      .select()
      .from(holdingsLots)
      .where(eq(holdingsLots.accountId, account.id))
    const secondLot = lots.find((l) => l.buyPrice === "120.00000000")
    expect(secondLot?.remainingQty).toBe("7.00000000")
  })

  it("throws InsufficientLotsError and rolls back when qty exceeds open lots", async () => {
    const account = await createInvestmentAccount()
    const buy = await createTestTransaction(account.id)
    await recordBuy(account.id, "AAPL", "5", "100.00000000", buy.id)

    const sell = await createTestTransaction(account.id)
    await expect(
      recordSell(account.id, "AAPL", "10", "150.00000000", sell.id)
    ).rejects.toThrow(InsufficientLotsError)

    const lots = await db
      .select()
      .from(holdingsLots)
      .where(eq(holdingsLots.accountId, account.id))
    expect(lots[0].remainingQty).toBe("5.00000000")

    const realizedRows = await db
      .select()
      .from(realizedPnl)
      .where(eq(realizedPnl.accountId, account.id))
    expect(realizedRows).toHaveLength(0)
  })

  it("rejects an account that isn't brokerage or crypto_wallet", async () => {
    const account = await createTestAccount(userId, { type: "cash" })
    const sell = await createTestTransaction(account.id)

    await expect(
      recordSell(account.id, "AAPL", "10", "150", sell.id)
    ).rejects.toThrow(InvalidAccountTypeError)
  })
})

describe("getUnrealizedPnl", () => {
  it("computes unrealized pnl from open lots against the latest cached price", async () => {
    const account = await createInvestmentAccount()
    const buy = await createTestTransaction(account.id)
    await recordBuy(account.id, "AAPL", "10", "100.00000000", buy.id)

    await db
      .insert(priceCache)
      .values({ symbol: "AAPL", price: "90.00000000", currency: "USD" })
    await db
      .insert(priceCache)
      .values({ symbol: "AAPL", price: "130.00000000", currency: "USD" })

    const [result] = await getUnrealizedPnl(account.id)

    expect(result.symbol).toBe("AAPL")
    expect(result.qty).toBe("10.00000000")
    expect(result.costBasis).toBe("1000.00000000")
    expect(result.marketPrice).toBe("130.00000000") // latest fetched price, not the first
    expect(result.unrealizedPnl).toBe("300.00000000")
  })

  it("returns a null market price and pnl when no cached price exists for the symbol", async () => {
    const account = await createInvestmentAccount()
    const buy = await createTestTransaction(account.id)
    await recordBuy(account.id, "AAPL", "10", "100.00000000", buy.id)

    const [result] = await getUnrealizedPnl(account.id)

    expect(result.marketPrice).toBeNull()
    expect(result.unrealizedPnl).toBeNull()
  })

  it("excludes fully consumed lots (remainingQty = 0)", async () => {
    const account = await createInvestmentAccount()
    const buy = await createTestTransaction(account.id)
    await recordBuy(account.id, "AAPL", "10", "100.00000000", buy.id)
    const sell = await createTestTransaction(account.id)
    await recordSell(account.id, "AAPL", "10", "150.00000000", sell.id)

    expect(await getUnrealizedPnl(account.id)).toEqual([])
  })

  it("returns an empty array for an account with no lots", async () => {
    const account = await createInvestmentAccount()
    expect(await getUnrealizedPnl(account.id)).toEqual([])
  })
})
