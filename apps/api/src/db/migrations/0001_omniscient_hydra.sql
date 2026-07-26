CREATE TYPE "public"."account_type" AS ENUM('bank', 'cash', 'brokerage', 'crypto_wallet');--> statement-breakpoint
CREATE TYPE "public"."contact_split_kind" AS ENUM('loan_given', 'loan_taken', 'reimbursement_owed', 'reimbursement_due', 'gift_given', 'gift_received');--> statement-breakpoint
CREATE TYPE "public"."cost_basis_method" AS ENUM('fifo', 'lifo');--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"icon" text,
	"color" text,
	"parent_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "holdings_lots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"symbol" text NOT NULL,
	"qty" numeric(20, 8) NOT NULL,
	"remaining_qty" numeric(20, 8) NOT NULL,
	"buy_price" numeric(20, 8) NOT NULL,
	"buy_date" date NOT NULL,
	"buy_transaction_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"type" "account_type" NOT NULL,
	"currency" text NOT NULL,
	"cost_basis_method" "cost_basis_method" DEFAULT 'fifo' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_cache" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"symbol" text NOT NULL,
	"price" numeric(20, 8) NOT NULL,
	"currency" text NOT NULL,
	"fetched_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "realized_pnl" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"symbol" text NOT NULL,
	"sell_transaction_id" uuid NOT NULL,
	"lot_id" uuid NOT NULL,
	"qty" numeric(20, 8) NOT NULL,
	"cost_basis" numeric(20, 8) NOT NULL,
	"proceeds" numeric(20, 8) NOT NULL,
	"pnl" numeric(20, 8) NOT NULL,
	"realized_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settlement_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"settling_split_id" uuid NOT NULL,
	"settled_split_id" uuid NOT NULL,
	"amount_applied" numeric(20, 8) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transaction_splits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transaction_id" uuid NOT NULL,
	"amount" numeric(20, 8) NOT NULL,
	"category_id" uuid,
	"contact_id" uuid,
	"kind" "contact_split_kind",
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "transaction_splits_discriminator_check" CHECK (("transaction_splits"."category_id" IS NOT NULL AND "transaction_splits"."contact_id" IS NULL AND "transaction_splits"."kind" IS NULL)
        OR ("transaction_splits"."category_id" IS NULL AND "transaction_splits"."contact_id" IS NOT NULL AND "transaction_splits"."kind" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"amount" numeric(20, 8) NOT NULL,
	"date" date NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "unrealized_pnl_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"symbol" text NOT NULL,
	"date" date NOT NULL,
	"qty" numeric(20, 8) NOT NULL,
	"cost_basis" numeric(20, 8) NOT NULL,
	"market_price" numeric(20, 8) NOT NULL,
	"unrealized_pnl" numeric(20, 8) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "holdings_lots" ADD CONSTRAINT "holdings_lots_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "holdings_lots" ADD CONSTRAINT "holdings_lots_buy_transaction_id_transactions_id_fk" FOREIGN KEY ("buy_transaction_id") REFERENCES "public"."transactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "realized_pnl" ADD CONSTRAINT "realized_pnl_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "realized_pnl" ADD CONSTRAINT "realized_pnl_sell_transaction_id_transactions_id_fk" FOREIGN KEY ("sell_transaction_id") REFERENCES "public"."transactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "realized_pnl" ADD CONSTRAINT "realized_pnl_lot_id_holdings_lots_id_fk" FOREIGN KEY ("lot_id") REFERENCES "public"."holdings_lots"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement_links" ADD CONSTRAINT "settlement_links_settling_split_id_transaction_splits_id_fk" FOREIGN KEY ("settling_split_id") REFERENCES "public"."transaction_splits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement_links" ADD CONSTRAINT "settlement_links_settled_split_id_transaction_splits_id_fk" FOREIGN KEY ("settled_split_id") REFERENCES "public"."transaction_splits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_splits" ADD CONSTRAINT "transaction_splits_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_splits" ADD CONSTRAINT "transaction_splits_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_splits" ADD CONSTRAINT "transaction_splits_contact_id_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contacts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unrealized_pnl_snapshots" ADD CONSTRAINT "unrealized_pnl_snapshots_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "categories_userId_idx" ON "categories" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "categories_parentId_idx" ON "categories" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "contacts_userId_idx" ON "contacts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "holdings_lots_accountId_idx" ON "holdings_lots" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "holdings_lots_symbol_idx" ON "holdings_lots" USING btree ("symbol");--> statement-breakpoint
CREATE INDEX "holdings_lots_buyTransactionId_idx" ON "holdings_lots" USING btree ("buy_transaction_id");--> statement-breakpoint
CREATE INDEX "accounts_userId_idx" ON "accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "price_cache_symbol_idx" ON "price_cache" USING btree ("symbol");--> statement-breakpoint
CREATE INDEX "realized_pnl_accountId_idx" ON "realized_pnl" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "realized_pnl_symbol_idx" ON "realized_pnl" USING btree ("symbol");--> statement-breakpoint
CREATE INDEX "realized_pnl_sellTransactionId_idx" ON "realized_pnl" USING btree ("sell_transaction_id");--> statement-breakpoint
CREATE INDEX "realized_pnl_lotId_idx" ON "realized_pnl" USING btree ("lot_id");--> statement-breakpoint
CREATE INDEX "settlement_links_settlingSplitId_idx" ON "settlement_links" USING btree ("settling_split_id");--> statement-breakpoint
CREATE INDEX "settlement_links_settledSplitId_idx" ON "settlement_links" USING btree ("settled_split_id");--> statement-breakpoint
CREATE INDEX "transaction_splits_transactionId_idx" ON "transaction_splits" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "transaction_splits_categoryId_idx" ON "transaction_splits" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "transaction_splits_contactId_idx" ON "transaction_splits" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "transactions_accountId_idx" ON "transactions" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "unrealized_pnl_snapshots_accountId_idx" ON "unrealized_pnl_snapshots" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "unrealized_pnl_snapshots_symbol_idx" ON "unrealized_pnl_snapshots" USING btree ("symbol");--> statement-breakpoint
CREATE INDEX "unrealized_pnl_snapshots_date_idx" ON "unrealized_pnl_snapshots" USING btree ("date");