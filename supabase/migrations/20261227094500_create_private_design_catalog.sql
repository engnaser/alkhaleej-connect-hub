BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';
CREATE TABLE IF NOT EXISTS public.design_catalog (
  template_id text PRIMARY KEY REFERENCES public.template_layouts(template_id) ON DELETE RESTRICT,
  asset_path text NOT NULL UNIQUE CHECK (asset_path ~ '^[a-z0-9-]+\.(png|jpe?g|webp)$'),
  default_sort integer NOT NULL DEFAULT 1000,
  definition jsonb NOT NULL CHECK (jsonb_typeof(definition) = 'object')
);
ALTER TABLE public.design_catalog ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.design_catalog FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.design_catalog TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.design_catalog TO authenticated;
GRANT ALL ON public.design_catalog TO service_role;
DROP POLICY IF EXISTS "Published designs only" ON public.design_catalog;
CREATE POLICY "Published designs only" ON public.design_catalog FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.template_layouts l WHERE l.template_id = design_catalog.template_id AND l.is_public AND NOT l.hidden));
DROP POLICY IF EXISTS "Administrators manage designs" ON public.design_catalog;
CREATE POLICY "Administrators manage designs" ON public.design_catalog FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
INSERT INTO storage.buckets(id, name, public) VALUES ('design-templates-private','design-templates-private',false)
  ON CONFLICT(id) DO NOTHING;
DROP POLICY IF EXISTS "Read only published design images" ON storage.objects;
CREATE POLICY "Read only published design images" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'design-templates-private' AND EXISTS (
    SELECT 1 FROM public.design_catalog c JOIN public.template_layouts l ON l.template_id=c.template_id
    WHERE c.asset_path=objects.name AND l.is_public AND NOT l.hidden));
DROP POLICY IF EXISTS "Administrators manage design images" ON storage.objects;
CREATE POLICY "Administrators manage design images" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'design-templates-private' AND public.has_role(auth.uid(),'admin'))
  WITH CHECK (bucket_id = 'design-templates-private' AND public.has_role(auth.uid(),'admin'));
COMMIT;
