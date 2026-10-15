ALTER TABLE "users" ADD COLUMN "verified_at" timestamp;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "trial_started_at" timestamp;--> statement-breakpoint
UPDATE "users" SET "verified_at" = now() WHERE "verified_at" IS NULL;