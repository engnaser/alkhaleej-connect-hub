-- Public site configuration is not customer data. Preserve existing published
-- rows, but allow future explicitly private configuration and prevent exposure
-- of audit fields. Existing UI reads only the named public columns below.
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';
ALTER TABLE public.service_code_overrides
  ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT true;
ALTER TABLE public.template_layouts
  ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT true;
ALTER TABLE public.site_service_order
  ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT true;

DROP POLICY IF EXISTS "Anyone can view service code overrides" ON public.service_code_overrides;
DROP POLICY IF EXISTS "Public can read template layouts" ON public.template_layouts;
DROP POLICY IF EXISTS "service order readable by everyone" ON public.site_service_order;
-- Safe if the tested migration is replayed after applying through the SQL editor.
DROP POLICY IF EXISTS "Read published service code overrides" ON public.service_code_overrides;
DROP POLICY IF EXISTS "Read published template layouts" ON public.template_layouts;
DROP POLICY IF EXISTS "Read published site service order" ON public.site_service_order;
DROP POLICY IF EXISTS "Admins can read all service code overrides" ON public.service_code_overrides;
DROP POLICY IF EXISTS "Admins can read all template layouts" ON public.template_layouts;

CREATE POLICY "Read published service code overrides" ON public.service_code_overrides
  FOR SELECT TO anon, authenticated USING (is_public);
CREATE POLICY "Read published template layouts" ON public.template_layouts
  FOR SELECT TO anon, authenticated USING (is_public);
CREATE POLICY "Read published site service order" ON public.site_service_order
  FOR SELECT TO anon, authenticated USING (is_public);

CREATE POLICY "Admins can read all service code overrides" ON public.service_code_overrides
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can read all template layouts" ON public.template_layouts
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
-- site_service_order already has an authenticated admin FOR ALL policy.

-- Remove broad table-level reads, including the nullable admin audit identifier.
-- Keep the public site's exact field projections, preserving admin write RLS and
-- the service_role privileges; the public primary keys remain selectable.
REVOKE SELECT ON public.service_code_overrides FROM PUBLIC, anon, authenticated;
REVOKE SELECT ON public.template_layouts FROM PUBLIC, anon, authenticated;
REVOKE SELECT ON public.site_service_order FROM PUBLIC, anon, authenticated;
GRANT SELECT (service_id, kind, code_type, value, is_public)
  ON public.service_code_overrides TO anon, authenticated;
GRANT SELECT (template_id, layout, hidden, sort_order, is_public)
  ON public.template_layouts TO anon, authenticated;
GRANT SELECT (service_key, sort_order, hidden, is_public)
  ON public.site_service_order TO anon, authenticated;
COMMIT;
