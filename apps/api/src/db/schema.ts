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
  categories: many(categories)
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
    // contactId gets its FK constraint wired up in Stage 3, once `contacts` exists.
    contactId: uuid("contact_id"),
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

// === LEDGER relations ===
// (userRelations above is shared — it references both better-auth and ledger tables)

export const ledgerAccountRelations = relations(
  ledgerAccounts,
  ({ one, many }) => ({
    user: one(user, {
      fields: [ledgerAccounts.userId],
      references: [user.id]
    }),
    transactions: many(transactions)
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
  ({ one }) => ({
    transaction: one(transactions, {
      fields: [transactionSplits.transactionId],
      references: [transactions.id]
    }),
    category: one(categories, {
      fields: [transactionSplits.categoryId],
      references: [categories.id]
    })
  })
)
