CREATE OR REPLACE FUNCTION public.immutable_unaccent(text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
STRICT
AS $$
  SELECT public.unaccent('public.unaccent', $1)
$$;
--> statement-breakpoint
CREATE UNIQUE INDEX "categories_organizationId_normalizedName_uidx" ON "categories" USING btree ("organization_id",lower(public.immutable_unaccent("name")));
