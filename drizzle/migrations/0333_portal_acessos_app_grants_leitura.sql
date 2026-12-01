REVOKE ALL ON TABLE public.portal_acessos_app FROM anon;
REVOKE ALL ON TABLE public.portal_acessos_app FROM authenticated;
GRANT SELECT ON TABLE public.portal_acessos_app TO authenticated;
GRANT ALL ON TABLE public.portal_acessos_app TO service_role;