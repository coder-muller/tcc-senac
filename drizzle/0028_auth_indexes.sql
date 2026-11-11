-- Indexes on the generated auth tables (lib/db/schema/auth.ts must not be edited),
-- so they live only here, in the same trigram form as drizzle/0022.
CREATE INDEX "users_search_name_idx" ON "users" USING gin (lower(public.immutable_unaccent("name")) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "users_search_email_idx" ON "users" USING gin (lower(public.immutable_unaccent("email")) gin_trgm_ops);--> statement-breakpoint
-- Matches `lower(invitations.email) = $1` in get-pending-invitations.ts.
CREATE INDEX "invitations_email_lower_idx" ON "invitations" USING btree (lower("email"));--> statement-breakpoint
-- Serves the ON DELETE CASCADE from users.
CREATE INDEX "invitations_inviterId_idx" ON "invitations" USING btree ("inviter_id");
