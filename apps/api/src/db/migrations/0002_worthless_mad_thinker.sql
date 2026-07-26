CREATE TABLE "contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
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
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement_links" ADD CONSTRAINT "settlement_links_settling_split_id_transaction_splits_id_fk" FOREIGN KEY ("settling_split_id") REFERENCES "public"."transaction_splits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement_links" ADD CONSTRAINT "settlement_links_settled_split_id_transaction_splits_id_fk" FOREIGN KEY ("settled_split_id") REFERENCES "public"."transaction_splits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "contacts_userId_idx" ON "contacts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "settlement_links_settlingSplitId_idx" ON "settlement_links" USING btree ("settling_split_id");--> statement-breakpoint
CREATE INDEX "settlement_links_settledSplitId_idx" ON "settlement_links" USING btree ("settled_split_id");--> statement-breakpoint
ALTER TABLE "transaction_splits" ADD CONSTRAINT "transaction_splits_contact_id_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contacts"("id") ON DELETE no action ON UPDATE no action;