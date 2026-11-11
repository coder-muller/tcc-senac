DROP INDEX "audit_logs_organizationId_createdAt_idx";--> statement-breakpoint
DROP INDEX "transactions_organizationId_occurredOn_idx";--> statement-breakpoint
CREATE INDEX "customer_anamnesis_updatedByUserId_idx" ON "customer_anamnesis" USING btree ("updated_by_user_id");--> statement-breakpoint
CREATE INDEX "audit_logs_organizationId_createdAt_id_idx" ON "audit_logs" USING btree ("organization_id","created_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "audit_logs_organizationId_action_createdAt_idx" ON "audit_logs" USING btree ("organization_id","action","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "audit_logs_actorUserId_idx" ON "audit_logs" USING btree ("actor_user_id");--> statement-breakpoint
CREATE INDEX "customers_organizationId_createdAt_idx" ON "customers" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "customer_history_customerId_idx" ON "customer_history" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "customer_history_createdByUserId_idx" ON "customer_history" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "customer_documents_customerId_idx" ON "customer_documents" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "customer_documents_historyId_idx" ON "customer_documents" USING btree ("history_id");--> statement-breakpoint
CREATE INDEX "customer_documents_createdByUserId_idx" ON "customer_documents" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "event_installments_customerId_idx" ON "event_installments" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "event_installments_categoryId_idx" ON "event_installments" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "events_organizationId_end_active_idx" ON "events" USING btree ("organization_id","end_at") WHERE "events"."canceled_at" is null;--> statement-breakpoint
CREATE INDEX "transactions_organizationId_occurredOn_createdAt_id_idx" ON "transactions" USING btree ("organization_id","occurred_on" DESC NULLS LAST,"created_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "transactions_customerId_idx" ON "transactions" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "transactions_categoryId_idx" ON "transactions" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "transactions_eventId_idx" ON "transactions" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "transactions_createdByUserId_idx" ON "transactions" USING btree ("created_by_user_id");