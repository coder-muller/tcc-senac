ALTER TABLE "customer_history" ADD COLUMN "tooth_fdi" text;--> statement-breakpoint
ALTER TABLE "customer_history" ADD COLUMN "tooth_surfaces" text[];--> statement-breakpoint
CREATE INDEX "customer_history_organizationId_customerId_toothFdi_idx" ON "customer_history" USING btree ("organization_id","customer_id","tooth_fdi");