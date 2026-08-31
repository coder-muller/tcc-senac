CREATE TABLE "anamnesis_questions" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"section_id" text NOT NULL,
	"label" text NOT NULL,
	"type" text NOT NULL,
	"position" integer NOT NULL,
	"archived_at" timestamp,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "anamnesis_sections" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"title" text NOT NULL,
	"position" integer NOT NULL,
	"archived_at" timestamp,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "anamnesis_settings" (
	"organization_id" text PRIMARY KEY NOT NULL,
	"term_enabled" boolean DEFAULT true NOT NULL,
	"term_text" text DEFAULT '' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customer_anamnesis" (
	"customer_id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"answers" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_by_user_id" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "organization_settings" ADD COLUMN "anamnesis_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "anamnesis_questions" ADD CONSTRAINT "anamnesis_questions_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "anamnesis_questions" ADD CONSTRAINT "anamnesis_questions_section_id_anamnesis_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."anamnesis_sections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "anamnesis_sections" ADD CONSTRAINT "anamnesis_sections_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "anamnesis_settings" ADD CONSTRAINT "anamnesis_settings_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_anamnesis" ADD CONSTRAINT "customer_anamnesis_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_anamnesis" ADD CONSTRAINT "customer_anamnesis_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_anamnesis" ADD CONSTRAINT "customer_anamnesis_updated_by_user_id_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "anamnesis_questions_sectionId_position_idx" ON "anamnesis_questions" USING btree ("section_id","position");--> statement-breakpoint
CREATE INDEX "anamnesis_questions_organizationId_idx" ON "anamnesis_questions" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "anamnesis_sections_organizationId_position_idx" ON "anamnesis_sections" USING btree ("organization_id","position");--> statement-breakpoint
CREATE INDEX "customer_anamnesis_organizationId_idx" ON "customer_anamnesis" USING btree ("organization_id");