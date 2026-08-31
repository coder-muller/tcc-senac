CREATE TABLE "event_installments" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"event_id" text NOT NULL,
	"customer_id" text NOT NULL,
	"number" integer NOT NULL,
	"total_count" integer NOT NULL,
	"due_date" date NOT NULL,
	"amount" numeric(12, 2) NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
DROP INDEX "transactions_event_id_uidx";--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "installment_id" text;--> statement-breakpoint
ALTER TABLE "event_installments" ADD CONSTRAINT "event_installments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_installments" ADD CONSTRAINT "event_installments_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_installments" ADD CONSTRAINT "event_installments_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_installments_organizationId_eventId_number_idx" ON "event_installments" USING btree ("organization_id","event_id","number");--> statement-breakpoint
CREATE INDEX "event_installments_organizationId_customerId_dueDate_idx" ON "event_installments" USING btree ("organization_id","customer_id","due_date");--> statement-breakpoint
CREATE INDEX "event_installments_eventId_idx" ON "event_installments" USING btree ("event_id");--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_installment_id_event_installments_id_fk" FOREIGN KEY ("installment_id") REFERENCES "public"."event_installments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transactions_organizationId_eventId_idx" ON "transactions" USING btree ("organization_id","event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "transactions_installment_id_uidx" ON "transactions" USING btree ("installment_id");