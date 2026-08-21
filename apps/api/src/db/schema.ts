import { randomUUID } from "crypto"
import { relations } from "drizzle-orm"
import {
  boolean,
  index,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  type AnyPgColumn
} from "drizzle-orm/pg-core"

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

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account)
}))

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

// === Ledger Model ===

export const availableCurrency = pgEnum("available_currency", ["INR"])

export const ledgerClass = pgEnum("ledger_class", ["cash", "asset"])

// TODO: Improve ledger kind
export const ledgerKind = pgEnum("ledger_kind", ["cash"])

export const statusEnum = pgEnum("status", ["active", "archive"])

export const ledger = pgTable(
  "ledger",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    baseCurrency: availableCurrency("base_currency").default("INR").notNull(),
    class: ledgerClass("class").notNull(),
    // Enforced at app level, eg. Zerodha Wallet, Kotak Bank Account, etc.
    kind: text("kind").notNull(),
    // Enforced at app level, for containg info to allowing sync with the provider
    metadata: jsonb("metadata"),
    status: statusEnum("status").default("active").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull()
  },
  (table) => [index("ledger_userId_idx").on(table.userId)]
)

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ledgerId: uuid("ledger_id")
      .notNull()
      .references(() => ledger.id, { onDelete: "cascade" }),
    creditTransaction: boolean("credit_transaction").notNull(),
    // `amount` is equivalent to lots/qty/etc. for the specific ledger kind,
    // and its interpretation is derived by the app.
    amount: numeric("amount", { precision: 20, scale: 8 }).notNull(),
    description: text("description"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull()
  },
  (table) => [index("transactions_ledgerId_idx").on(table.ledgerId)]
)

export const assetTransactionDetail = pgTable("asset_transaction_detail", {
  id: uuid("id").primaryKey().defaultRandom(),
  transactionId: uuid("transaction_id")
    .notNull()
    .references(() => transactions.id, { onDelete: "cascade" }),
  symbol: text("symbol").notNull(),
  pricePerUnit: numeric("price_per_unit", {
    precision: 20,
    scale: 8
  }).notNull(),
  fees: numeric("fees", { precision: 20, scale: 8 }).default("0").notNull()
})

export const contact = pgTable(
  "contact",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    notes: text("notes"),
    status: statusEnum("status").default("active").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull()
  },
  (table) => [index("contact_userId_idx").on(table.userId)]
)

export const splitPurpose = pgEnum("split_purpose", [
  "spend", // ordinary categorized expense/income, no counterparty
  "reimbursement", // paid on someone's behalf / they paid on yours
  "loan", // principal lent or borrowed
  "gift", // no expectation of return
  "settlement" // a repayment against an earlier reimbursement/loan split
])

export const owedDirection = pgEnum("owed_direction", ["receivable", "payable"])

export const category = pgTable("category", {
  id: text("id")
    .$defaultFn(() => randomUUID())
    .primaryKey(),
  userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description")
})

export const defaultCategories = [
  { id: "1", name: "Food", description: "TODO" }
  // TODO: More categories...
]

export const transactionSplit = pgTable(
  "transaction_split",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    transactionId: uuid("transaction_id")
      .notNull()
      .references(() => transactions.id),
    amount: numeric("amount", { precision: 20, scale: 8 }).notNull(),
    purpose: splitPurpose("purpose").notNull(),
    categoryId: text("category_id").references(() => category.id, {
      onDelete: "cascade"
    }),
    contactId: text("contact_id")
      .notNull()
      .references(() => contact.id, { onDelete: "cascade" }),
    owedDirection: owedDirection("owed_direction"),
    // set only when purpose = 'settlement'; points at the obligation
    // split this repayment reduces
    settlesSplitId: text("settles_split_id").references(
      (): AnyPgColumn => transactionSplit.id
    ),
    description: text("description"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull()
  },
  (table) => [
    index("transaction_split_transactionId_idx").on(table.transactionId),
    index("transaction_split_contactId_idx").on(table.contactId),
    index("transaction_split_settlesSplitId_idx").on(table.settlesSplitId)
  ]
)
