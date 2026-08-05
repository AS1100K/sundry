import { beforeEach, describe, expect, it } from "vitest"

import { db } from "../../db/client.js"
import { contactSplitKindEnum, settlementLinks } from "../../db/schema.js"
import {
  createTestAccount,
  createTestContact,
  createTestUser
} from "../../../test/fixtures.js"
import {
  InvalidSettlementAmountError,
  SelfSettlementError,
  SettlementExceedsOutstandingError,
  getContactBalance,
  linkSettlement
} from "./settlements.js"
import { createTransactionWithSplits } from "./transactions.js"

type ContactSplitKind = (typeof contactSplitKindEnum.enumValues)[number]

let accountId: string
let contactId: string

beforeEach(async () => {
  const user = await createTestUser()
  const account = await createTestAccount(user.id)
  const contact = await createTestContact(user.id)
  accountId = account.id
  contactId = contact.id
})

const createContactSplit = async (kind: ContactSplitKind, amount: string) => {
  const { splits } = await createTransactionWithSplits({
    accountId,
    amount,
    date: "2026-07-26",
    splits: [{ contactId, kind, amount }]
  })
  return splits[0].id
}

describe("linkSettlement", () => {
  it("fully settles a split when the applied amount equals the outstanding balance", async () => {
    const owedSplitId = await createContactSplit(
      "reimbursement_owed",
      "25.00000000"
    )
    const settlingSplitId = await createContactSplit(
      "reimbursement_due",
      "25.00000000"
    )

    const link = await linkSettlement(
      settlingSplitId,
      owedSplitId,
      "25.00000000"
    )

    expect(link.amountApplied).toBe("25.00000000")

    const owedBalance = (await getContactBalance(contactId)).find(
      (b) => b.kind === "reimbursement_owed"
    )
    expect(owedBalance?.outstanding).toBe("0.00000000")
  })

  it("allows a partial settlement and reduces outstanding accordingly", async () => {
    const owedSplitId = await createContactSplit(
      "reimbursement_owed",
      "20.00000000"
    )
    const settlingSplitId = await createContactSplit(
      "reimbursement_due",
      "15.00000000"
    )

    await linkSettlement(settlingSplitId, owedSplitId, "15.00000000")

    const owedBalance = (await getContactBalance(contactId)).find(
      (b) => b.kind === "reimbursement_owed"
    )
    expect(owedBalance?.outstanding).toBe("5.00000000")
  })

  it("throws SettlementExceedsOutstandingError with the exact message when over-applied", async () => {
    const owedSplitId = await createContactSplit(
      "reimbursement_owed",
      "20.00000000"
    )
    const settlingSplitId = await createContactSplit(
      "reimbursement_due",
      "25.00000000"
    )

    await expect(
      linkSettlement(settlingSplitId, owedSplitId, "25.00000000")
    ).rejects.toThrow(
      "amountApplied (25.00000000) exceeds outstanding balance (20.00000000)"
    )
  })

  it("throws when the settled split does not exist", async () => {
    const settlingSplitId = await createContactSplit(
      "reimbursement_due",
      "10.00000000"
    )

    await expect(
      linkSettlement(
        settlingSplitId,
        "00000000-0000-0000-0000-000000000000",
        "10.00000000"
      )
    ).rejects.toThrow(/not found/)
  })

  it("rejects a zero amountApplied", async () => {
    const owedSplitId = await createContactSplit(
      "reimbursement_owed",
      "20.00000000"
    )
    const settlingSplitId = await createContactSplit(
      "reimbursement_due",
      "20.00000000"
    )

    await expect(
      linkSettlement(settlingSplitId, owedSplitId, "0.00000000")
    ).rejects.toThrow(InvalidSettlementAmountError)
  })

  it("rejects a negative amountApplied", async () => {
    const owedSplitId = await createContactSplit(
      "reimbursement_owed",
      "20.00000000"
    )
    const settlingSplitId = await createContactSplit(
      "reimbursement_due",
      "20.00000000"
    )

    await expect(
      linkSettlement(settlingSplitId, owedSplitId, "-5.00000000")
    ).rejects.toThrow(InvalidSettlementAmountError)
  })

  it("rejects a split settling itself", async () => {
    const splitId = await createContactSplit(
      "reimbursement_owed",
      "20.00000000"
    )

    await expect(
      linkSettlement(splitId, splitId, "10.00000000")
    ).rejects.toThrow(SelfSettlementError)
  })

  it("supports one settling split covering two separate debts (domain doc worked example)", async () => {
    const dinnerSplitId = await createContactSplit(
      "reimbursement_owed",
      "25.00000000"
    )
    const movieSplitId = await createContactSplit(
      "reimbursement_owed",
      "20.00000000"
    )
    const repaymentSplitId = await createContactSplit(
      "reimbursement_due",
      "40.00000000"
    )

    await linkSettlement(repaymentSplitId, dinnerSplitId, "25.00000000")
    await linkSettlement(repaymentSplitId, movieSplitId, "15.00000000")

    const balances = await getContactBalance(contactId)
    const owed = balances.find((b) => b.kind === "reimbursement_owed")
    // dinner (25) fully settled, movie (20) has 15 applied -> 5 remaining
    expect(owed?.total).toBe("45.00000000")
    expect(owed?.outstanding).toBe("5.00000000")
  })

  it("serializes concurrent settlements against the same split instead of over-settling it", async () => {
    const owedSplitId = await createContactSplit(
      "reimbursement_owed",
      "100.00000000"
    )
    const settlingSplitAId = await createContactSplit(
      "reimbursement_due",
      "60.00000000"
    )
    const settlingSplitBId = await createContactSplit(
      "reimbursement_due",
      "60.00000000"
    )

    const results = await Promise.allSettled([
      linkSettlement(settlingSplitAId, owedSplitId, "60.00000000"),
      linkSettlement(settlingSplitBId, owedSplitId, "60.00000000")
    ])

    const fulfilled = results.filter((r) => r.status === "fulfilled")
    const rejected = results.filter((r) => r.status === "rejected")
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(
      SettlementExceedsOutstandingError
    )

    const owedBalance = (await getContactBalance(contactId)).find(
      (b) => b.kind === "reimbursement_owed"
    )
    expect(owedBalance?.outstanding).toBe("40.00000000")
  })
})

describe("getContactBalance", () => {
  it("returns an empty array for a contact with no splits", async () => {
    expect(await getContactBalance(contactId)).toEqual([])
  })

  it("always reports zero outstanding for gift kinds, even with an adversarial settlement link", async () => {
    const giftSplitId = await createContactSplit("gift_given", "30.00000000")
    const settlingSplitId = await createContactSplit(
      "reimbursement_due",
      "10.00000000"
    )

    // Bypass linkSettlement entirely to simulate a settlement_links row
    // erroneously created against a gift split (e.g. bad migration/data).
    await db.insert(settlementLinks).values({
      settlingSplitId,
      settledSplitId: giftSplitId,
      amountApplied: "10.00000000"
    })

    const balances = await getContactBalance(contactId)
    const gift = balances.find((b) => b.kind === "gift_given")
    expect(gift?.total).toBe("30.00000000")
    expect(gift?.outstanding).toBe("0.00000000")
  })

  it("aggregates multiple kinds independently and only returns kinds with activity", async () => {
    await createContactSplit("loan_given", "100.00000000")
    await createContactSplit("reimbursement_owed", "50.00000000")
    await createContactSplit("gift_given", "30.00000000")

    const balances = await getContactBalance(contactId)
    const kinds = balances.map((b) => b.kind).sort()
    expect(kinds).toEqual(["gift_given", "loan_given", "reimbursement_owed"])

    const loan = balances.find((b) => b.kind === "loan_given")
    expect(loan?.total).toBe("100.00000000")
    expect(loan?.outstanding).toBe("100.00000000")
  })
})
