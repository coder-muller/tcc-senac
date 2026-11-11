DROP INDEX "audit_logs_organizationId_createdAt_id_idx";--> statement-breakpoint
DROP INDEX "transactions_organizationId_occurredOn_createdAt_id_idx";--> statement-breakpoint
CREATE INDEX "audit_logs_organizationId_createdAt_id_idx" ON "audit_logs" USING btree ("organization_id","created_at","id");--> statement-breakpoint
CREATE INDEX "transactions_organizationId_occurredOn_createdAt_id_idx" ON "transactions" USING btree ("organization_id","occurred_on","created_at","id");