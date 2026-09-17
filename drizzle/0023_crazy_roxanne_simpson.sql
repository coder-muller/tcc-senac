ALTER TABLE "events" ADD COLUMN "series_id" text;--> statement-breakpoint
ALTER TABLE "organization_settings" ADD COLUMN "sessions_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "events_organizationId_seriesId_idx" ON "events" USING btree ("organization_id","series_id");