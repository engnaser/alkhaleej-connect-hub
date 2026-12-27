BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';
-- Analytics event IDs and timestamps must be assigned by the database.
-- Keep the existing public event validation and browser payload columns.
REVOKE INSERT ON public.analytics_events FROM PUBLIC, anon, authenticated;
GRANT INSERT (event_type, path, service_id, meta, referrer, user_agent, session_id)
  ON public.analytics_events TO anon, authenticated;

-- RLS and application callers already check their own authenticated user ID.
-- Reject cross-account role probes while preserving the trusted service role.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT CASE
    WHEN _user_id = auth.uid() OR auth.role() = 'service_role' THEN
      EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
    ELSE false
  END;
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
COMMIT;
