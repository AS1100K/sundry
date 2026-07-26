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
ALTER TABLE "holdings_lots" ADD CONSTRAINT "holdings_lots_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "holdings_lots" ADD CONSTRAINT "holdings_lots_buy_transaction_id_transactions_id_fk" FOREIGN KEY ("buy_transaction_id") REFERENCES "public"."transactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "realized_pnl" ADD CONSTRAINT "realized_pnl_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "realized_pnl" ADD CONSTRAINT "realized_pnl_sell_transaction_id_transactions_id_fk" FOREIGN KEY ("sell_transaction_id") REFERENCES "public"."transactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "realized_pnl" ADD CONSTRAINT "realized_pnl_lot_id_holdings_lots_id_fk" FOREIGN KEY ("lot_id") REFERENCES "public"."holdings_lots"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unrealized_pnl_snapshots" ADD CONSTRAINT "unrealized_pnl_snapshots_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "holdings_lots_accountId_idx" ON "holdings_lots" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "holdings_lots_symbol_idx" ON "holdings_lots" USING btree ("symbol");--> statement-breakpoint
CREATE INDEX "holdings_lots_buyTransactionId_idx" ON "holdings_lots" USING btree ("buy_transaction_id");--> statement-breakpoint
CREATE INDEX "price_cache_symbol_idx" ON "price_cache" USING btree ("symbol");--> statement-breakpoint
CREATE INDEX "realized_pnl_accountId_idx" ON "realized_pnl" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "realized_pnl_symbol_idx" ON "realized_pnl" USING btree ("symbol");--> statement-breakpoint
CREATE INDEX "realized_pnl_sellTransactionId_idx" ON "realized_pnl" USING btree ("sell_transaction_id");--> statement-breakpoint
CREATE INDEX "realized_pnl_lotId_idx" ON "realized_pnl" USING btree ("lot_id");--> statement-breakpoint
CREATE INDEX "unrealized_pnl_snapshots_accountId_idx" ON "unrealized_pnl_snapshots" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "unrealized_pnl_snapshots_symbol_idx" ON "unrealized_pnl_snapshots" USING btree ("symbol");--> statement-breakpoint
CREATE INDEX "unrealized_pnl_snapshots_date_idx" ON "unrealized_pnl_snapshots" USING btree ("date");