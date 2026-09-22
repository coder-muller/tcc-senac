ALTER TABLE "events" ADD COLUMN "confirmation_token" text;--> statement-breakpoint
UPDATE "events" SET "confirmation_token" = replace(gen_random_uuid()::text, '-', '') WHERE "confirmation_token" IS NULL;--> statement-breakpoint
ALTER TABLE "events" ALTER COLUMN "confirmation_token" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "confirmed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "confirmed_by" text;--> statement-breakpoint
ALTER TABLE "organization_settings" ADD COLUMN "confirmations_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "events_confirmationToken_idx" ON "events" USING btree ("confirmation_token");
