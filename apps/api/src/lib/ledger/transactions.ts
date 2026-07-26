import { db } from "../../db/client.js"
import {
  contactSplitKindEnum,
  transactions,
  transactionSplits
} from "../../db/schema.js"
import { fromScaled, toScaled } from "./decimal.js"

type ContactSplitKind = (typeof contactSplitKindEnum.enumValues)[number]

type SplitInput =
  | { categoryId: string; amount: string }
  | { contactId: string; kind: ContactSplitKind; amount: string }

export interface CreateTransactionWithSplitsInput {
  accountId: string
  amount: string
  date: string
  description?: string
  splits: SplitInput[]
}

export class SplitAmountMismatchError extends Error {
  constructor(transactionAmount: string, splitsTotal: string) {
    super(
      `Split amounts (${splitsTotal}) must sum to transaction amount (${transactionAmount})`
    )
    this.name = "SplitAmountMismatchError"
  }
}

export const createTransactionWithSplits = async (
  input: CreateTransactionWithSplitsInput
) => {
  const splitsTotal = input.splits.reduce(
    (total, split) => total + toScaled(split.amount),
    0n
  )
  const transactionAmount = toScaled(input.amount)

  if (splitsTotal !== transactionAmount) {
    throw new SplitAmountMismatchError(input.amount, fromScaled(splitsTotal))
  }

  return db.transaction(async (tx) => {
    const [transaction] = await tx
      .insert(transactions)
      .values({
        accountId: input.accountId,
        amount: input.amount,
        date: input.date,
        description: input.description
      })
      .returning()

    const splits = await tx
      .insert(transactionSplits)
      .values(
        input.splits.map((split) => ({
          transactionId: transaction.id,
          amount: split.amount,
          ...("categoryId" in split
            ? { categoryId: split.categoryId }
            : { contactId: split.contactId, kind: split.kind })
        }))
      )
      .returning()

    return { transaction, splits }
  })
}
