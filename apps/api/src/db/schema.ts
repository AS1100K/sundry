import { relations, sql } from "drizzle-orm"
import {
  type AnyPgColumn,
  boolean,
  check,
  date,
  index,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid
} from "drizzle-orm/pg-core"

// === BETTER AUTH ===

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull()
})

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" })
  },
  (table) => [index("session_userId_idx").on(table.userId)]
)

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull()
  },
  (table) => [index("account_userId_idx").on(table.userId)]
)

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull()
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)]
)

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id]
  })
}))

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id]
  })
}))

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  ledgerAccounts: many(ledgerAccounts),
  categories: many(categories),
  contacts: many(contacts)
}))

// === LEDGER ===

export const accountTypeEnum = pgEnum("account_type", [
  "bank",
  "cash",
  "brokerage",
  "crypto_wallet"
])

export const costBasisMethodEnum = pgEnum("cost_basis_method", ["fifo", "lifo"])

export const contactSplitKindEnum = pgEnum("contact_split_kind", [
  "loan_given",
  "loan_taken",
  "reimbursement_owed",
  "reimbursement_due",
  "gift_given",
  "gift_received"
])

export const ledgerAccounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: accountTypeEnum("type").notNull(),
    currency: text("currency").notNull(),
    costBasisMethod: costBasisMethodEnum("cost_basis_method")
      .notNull()
      .default("fifo"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull()
  },
  (table) => [index("accounts_userId_idx").on(table.userId)]
)

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    icon: text("icon"),
    color: text("color"),
    parentId: uuid("parent_id").references((): AnyPgColumn => categories.id),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull()
  },
  (table) => [
    index("categories_userId_idx").on(table.userId),
    index("categories_parentId_idx").on(table.parentId)
  ]
)

export const contacts = pgTable(
  "contacts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull()
  },
  (table) => [index("contacts_userId_idx").on(table.userId)]
)

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => ledgerAccounts.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 20, scale: 8 }).notNull(),
    date: date("date").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull()
  },
  (table) => [index("transactions_accountId_idx").on(table.accountId)]
)

export const transactionSplits = pgTable(
  "transaction_splits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    transactionId: uuid("transaction_id")
      .notNull()
      .references(() => transactions.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 20, scale: 8 }).notNull(),
    categoryId: uuid("category_id").references(() => categories.id),
    contactId: uuid("contact_id").references(() => contacts.id),
    kind: contactSplitKindEnum("kind"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull()
  },
  (table) => [
    index("transaction_splits_transactionId_idx").on(table.transactionId),
    index("transaction_splits_categoryId_idx").on(table.categoryId),
    index("transaction_splits_contactId_idx").on(table.contactId),
    check(
      "transaction_splits_discriminator_check",
      sql`(${table.categoryId} IS NOT NULL AND ${table.contactId} IS NULL AND ${table.kind} IS NULL)
        OR (${table.categoryId} IS NULL AND ${table.contactId} IS NOT NULL AND ${table.kind} IS NOT NULL)`
    )
  ]
)

// Many-to-many join: a repayment split ("settling") can pay down several
// owed splits ("settled"), and one owed split can be paid off across
// several repayments — see docs/domain/0001-ledger-model.md #2.
//
// Worked examples this shape must support:
// - Dinner $50, you pay, friend's half $25: transaction_splits row
//   {amount: 25, contactId: Friend, kind: reimbursement_owed}. Friend's
//   later repayment is its own transaction/split, linked via a
//   settlement_links row {settlingSplitId: <repayment split>,
//   settledSplitId: <dinner split>, amountApplied: 25}.
// - Friend sends $40 covering that $25 dinner debt + $15 of a separate
//   $20 movie debt: the repayment's single settling split links to two
//   settled splits via two settlement_links rows — {amountApplied: 25}
//   (dinner, fully settled) and {amountApplied: 15} (movie, $5 left
//   outstanding, derived as movie split.amount - 15).
export const settlementLinks = pgTable(
  "settlement_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    settlingSplitId: uuid("settling_split_id")
      .notNull()
      .references(() => transactionSplits.id, { onDelete: "cascade" }),
    settledSplitId: uuid("settled_split_id")
      .notNull()
      .references(() => transactionSplits.id, { onDelete: "cascade" }),
    amountApplied: numeric("amount_applied", {
      precision: 20,
      scale: 8
    }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull()
  },
  (table) => [
    index("settlement_links_settlingSplitId_idx").on(table.settlingSplitId),
    index("settlement_links_settledSplitId_idx").on(table.settledSplitId)
  ]
)

// === LEDGER relations ===
// (userRelations above is shared — it references both better-auth and ledger tables)

export const ledgerAccountRelations = relations(
  ledgerAccounts,
  ({ one, many }) => ({
    user: one(user, {
      fields: [ledgerAccounts.userId],
      references: [user.id]
    }),
    transactions: many(transactions),
    holdingsLots: many(holdingsLots),
    realizedPnl: many(realizedPnl),
    unrealizedPnlSnapshots: many(unrealizedPnlSnapshots)
  })
)

export const categoryRelations = relations(categories, ({ one, many }) => ({
  user: one(user, {
    fields: [categories.userId],
    references: [user.id]
  }),
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id]
  }),
  splits: many(transactionSplits)
}))

export const contactRelations = relations(contacts, ({ one, many }) => ({
  user: one(user, {
    fields: [contacts.userId],
    references: [user.id]
  }),
  splits: many(transactionSplits)
}))

export const transactionRelations = relations(
  transactions,
  ({ one, many }) => ({
    account: one(ledgerAccounts, {
      fields: [transactions.accountId],
      references: [ledgerAccounts.id]
    }),
    splits: many(transactionSplits)
  })
)

export const transactionSplitRelations = relations(
  transactionSplits,
  ({ one, many }) => ({
    transaction: one(transactions, {
      fields: [transactionSplits.transactionId],
      references: [transactions.id]
    }),
    category: one(categories, {
      fields: [transactionSplits.categoryId],
      references: [categories.id]
    }),
    contact: one(contacts, {
      fields: [transactionSplits.contactId],
      references: [contacts.id]
    }),
    settlingLinks: many(settlementLinks, { relationName: "settlingSplit" }),
    settledLinks: many(settlementLinks, { relationName: "settledSplit" })
  })
)

export const settlementLinkRelations = relations(
  settlementLinks,
  ({ one }) => ({
    settlingSplit: one(transactionSplits, {
      fields: [settlementLinks.settlingSplitId],
      references: [transactionSplits.id],
      relationName: "settlingSplit"
    }),
    settledSplit: one(transactionSplits, {
      fields: [settlementLinks.settledSplitId],
      references: [transactionSplits.id],
      relationName: "settledSplit"
    })
  })
)

// === INVESTMENTS ===
// Schema only — lot-consumption/PnL calculation is Stage 6, price/FX data
// source and snapshot job cadence are open questions (see PLAN.md Stage 4).

export const holdingsLots = pgTable(
  "holdings_lots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => ledgerAccounts.id, { onDelete: "cascade" }),
    symbol: text("symbol").notNull(),
    qty: numeric("qty", { precision: 20, scale: 8 }).notNull(),
    remainingQty: numeric("remaining_qty", {
      precision: 20,
      scale: 8
    }).notNull(),
    buyPrice: numeric("buy_price", { precision: 20, scale: 8 }).notNull(),
    buyDate: date("buy_date").notNull(),
    buyTransactionId: uuid("buy_transaction_id")
      .notNull()
      .references(() => transactions.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull()
  },
  (table) => [
    index("holdings_lots_accountId_idx").on(table.accountId),
    index("holdings_lots_symbol_idx").on(table.symbol),
    index("holdings_lots_buyTransactionId_idx").on(table.buyTransactionId)
  ]
)

export const realizedPnl = pgTable(
  "realized_pnl",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => ledgerAccounts.id, { onDelete: "cascade" }),
    symbol: text("symbol").notNull(),
    sellTransactionId: uuid("sell_transaction_id")
      .notNull()
      .references(() => transactions.id, { onDelete: "cascade" }),
    lotId: uuid("lot_id")
      .notNull()
      .references(() => holdingsLots.id, { onDelete: "cascade" }),
    qty: numeric("qty", { precision: 20, scale: 8 }).notNull(),
    costBasis: numeric("cost_basis", { precision: 20, scale: 8 }).notNull(),
    proceeds: numeric("proceeds", { precision: 20, scale: 8 }).notNull(),
    pnl: numeric("pnl", { precision: 20, scale: 8 }).notNull(),
    realizedAt: timestamp("realized_at").defaultNow().notNull()
  },
  (table) => [
    index("realized_pnl_accountId_idx").on(table.accountId),
    index("realized_pnl_symbol_idx").on(table.symbol),
    index("realized_pnl_sellTransactionId_idx").on(table.sellTransactionId),
    index("realized_pnl_lotId_idx").on(table.lotId)
  ]
)

export const priceCache = pgTable(
  "price_cache",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    symbol: text("symbol").notNull(),
    price: numeric("price", { precision: 20, scale: 8 }).notNull(),
    currency: text("currency").notNull(),
    fetchedAt: timestamp("fetched_at").defaultNow().notNull()
  },
  (table) => [index("price_cache_symbol_idx").on(table.symbol)]
)

export const unrealizedPnlSnapshots = pgTable(
  "unrealized_pnl_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => ledgerAccounts.id, { onDelete: "cascade" }),
    symbol: text("symbol").notNull(),
    date: date("date").notNull(),
    qty: numeric("qty", { precision: 20, scale: 8 }).notNull(),
    costBasis: numeric("cost_basis", { precision: 20, scale: 8 }).notNull(),
    marketPrice: numeric("market_price", { precision: 20, scale: 8 }).notNull(),
    unrealizedPnl: numeric("unrealized_pnl", {
      precision: 20,
      scale: 8
    }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull()
  },
  (table) => [
    index("unrealized_pnl_snapshots_accountId_idx").on(table.accountId),
    index("unrealized_pnl_snapshots_symbol_idx").on(table.symbol),
    index("unrealized_pnl_snapshots_date_idx").on(table.date)
  ]
)

// === INVESTMENTS relations ===

export const holdingsLotRelations = relations(
  holdingsLots,
  ({ one, many }) => ({
    account: one(ledgerAccounts, {
      fields: [holdingsLots.accountId],
      references: [ledgerAccounts.id]
    }),
    buyTransaction: one(transactions, {
      fields: [holdingsLots.buyTransactionId],
      references: [transactions.id]
    }),
    realizedPnl: many(realizedPnl)
  })
)

export const realizedPnlRelations = relations(realizedPnl, ({ one }) => ({
  account: one(ledgerAccounts, {
    fields: [realizedPnl.accountId],
    references: [ledgerAccounts.id]
  }),
  sellTransaction: one(transactions, {
    fields: [realizedPnl.sellTransactionId],
    references: [transactions.id]
  }),
  lot: one(holdingsLots, {
    fields: [realizedPnl.lotId],
    references: [holdingsLots.id]
  })
}))

export const unrealizedPnlSnapshotRelations = relations(
  unrealizedPnlSnapshots,
  ({ one }) => ({
    account: one(ledgerAccounts, {
      fields: [unrealizedPnlSnapshots.accountId],
      references: [ledgerAccounts.id]
    })
  })
)
