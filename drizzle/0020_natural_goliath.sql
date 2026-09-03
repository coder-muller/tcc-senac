ALTER TABLE "event_installments" ALTER COLUMN "event_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "event_installments" ADD COLUMN "plan_id" text;--> statement-breakpoint
ALTER TABLE "event_installments" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "event_installments" ADD COLUMN "category_id" text;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "customer_id" text;--> statement-breakpoint
ALTER TABLE "event_installments" ADD CONSTRAINT "event_installments_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_installments_organizationId_planId_idx" ON "event_installments" USING btree ("organization_id","plan_id");--> statement-breakpoint
CREATE INDEX "transactions_organizationId_customerId_idx" ON "transactions" USING btree ("organization_id","customer_id");