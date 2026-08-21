CREATE TYPE "public"."available_currency" AS ENUM('INR');--> statement-breakpoint
CREATE TYPE "public"."ledger_class" AS ENUM('cash', 'asset');--> statement-breakpoint
CREATE TYPE "public"."ledger_kind" AS ENUM('cash');--> statement-breakpoint
CREATE TYPE "public"."owed_direction" AS ENUM('receivable', 'payable');--> statement-breakpoint
CREATE TYPE "public"."split_purpose" AS ENUM('spend', 'reimbursement', 'loan', 'gift', 'settlement');--> statement-breakpoint
CREATE TYPE "public"."status" AS ENUM('active', 'archive');--> statement-breakpoint
CREATE TABLE "asset_transaction_detail" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transaction_id" uuid NOT NULL,
	"symbol" text NOT NULL,
	"price_per_unit" numeric(20, 8) NOT NULL,
	"fees" numeric(20, 8) DEFAULT '0' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "category" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"name" text NOT NULL,
	"description" text
);
--> statement-breakpoint
CREATE TABLE "contact" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"notes" text,
	"status" "status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"user_id" text NOT NULL,
	"base_currency" "available_currency" DEFAULT 'INR' NOT NULL,
	"class" "ledger_class" NOT NULL,
	"kind" text NOT NULL,
	"metadata" jsonb,
	"status" "status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transaction_split" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transaction_id" uuid NOT NULL,
	"amount" numeric(20, 8) NOT NULL,
	"purpose" "split_purpose" NOT NULL,
	"category_id" text,
	"contact_id" uuid NOT NULL,
	"owed_direction" "owed_direction",
	"settles_split_id" uuid,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ledger_id" uuid NOT NULL,
	"credit_transaction" boolean NOT NULL,
	"amount" numeric(20, 8) NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "asset_transaction_detail" ADD CONSTRAINT "asset_transaction_detail_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category" ADD CONSTRAINT "category_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact" ADD CONSTRAINT "contact_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger" ADD CONSTRAINT "ledger_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_split" ADD CONSTRAINT "transaction_split_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_split" ADD CONSTRAINT "transaction_split_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_split" ADD CONSTRAINT "transaction_split_contact_id_contact_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contact"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_split" ADD CONSTRAINT "transaction_split_settles_split_id_transaction_split_id_fk" FOREIGN KEY ("settles_split_id") REFERENCES "public"."transaction_split"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_ledger_id_ledger_id_fk" FOREIGN KEY ("ledger_id") REFERENCES "public"."ledger"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "contact_userId_idx" ON "contact" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ledger_userId_idx" ON "ledger" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "transaction_split_transactionId_idx" ON "transaction_split" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "transaction_split_contactId_idx" ON "transaction_split" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "transaction_split_settlesSplitId_idx" ON "transaction_split" USING btree ("settles_split_id");--> statement-breakpoint
CREATE INDEX "transactions_ledgerId_idx" ON "transactions" USING btree ("ledger_id");