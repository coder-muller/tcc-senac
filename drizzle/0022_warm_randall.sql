CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX "categories_search_name_idx" ON "categories" USING gin (lower(public.immutable_unaccent("name")) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "customers_search_name_idx" ON "customers" USING gin (lower(public.immutable_unaccent("name")) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "customers_search_email_idx" ON "customers" USING gin (lower(public.immutable_unaccent("email")) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "customers_search_phone_idx" ON "customers" USING gin (lower(public.immutable_unaccent("phone")) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "customers_search_document_idx" ON "customers" USING gin (lower(public.immutable_unaccent("document")) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "customer_history_search_description_idx" ON "customer_history" USING gin (lower(public.immutable_unaccent("description")) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "customer_documents_search_label_idx" ON "customer_documents" USING gin (lower(public.immutable_unaccent("label")) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "customer_documents_search_originalName_idx" ON "customer_documents" USING gin (lower(public.immutable_unaccent("original_name")) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "events_search_title_idx" ON "events" USING gin (lower(public.immutable_unaccent("title")) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "events_search_description_idx" ON "events" USING gin (lower(public.immutable_unaccent("description")) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "transactions_search_description_idx" ON "transactions" USING gin (lower(public.immutable_unaccent("description")) gin_trgm_ops);