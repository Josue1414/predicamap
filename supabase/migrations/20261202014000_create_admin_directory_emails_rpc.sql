CREATE OR REPLACE FUNCTION public.obtener_correos_directorio(p_congregacion_id uuid)
RETURNS TABLE (perfil_id uuid, correo text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_rol text := auth.jwt() ->> 'rol';
  v_congregacion_id uuid := NULLIF(auth.jwt() ->> 'congregacion_id', '')::uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Se requiere una sesión autenticada.'
      USING ERRCODE = '42501';
  END IF;

  IF p_congregacion_id IS NULL THEN
    RAISE EXCEPTION 'Se requiere una congregación.'
      USING ERRCODE = '22023';
  END IF;

  IF v_rol IS NULL OR v_rol NOT IN ('Administrador', 'Administrador Mayor') THEN
    RAISE EXCEPTION 'Solo los administradores pueden consultar estos correos.'
      USING ERRCODE = '42501';
  END IF;

  IF v_rol = 'Administrador' AND v_congregacion_id IS DISTINCT FROM p_congregacion_id THEN
    RAISE EXCEPTION 'No puedes consultar usuarios de otra congregación.'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT p.id, u.email::text
  FROM public.perfiles AS p
  JOIN auth.users AS u ON u.id = p.id
  WHERE p.congregacion_id = p_congregacion_id
    AND p.rol <> 'Publicador';
END;
$$;

REVOKE ALL ON FUNCTION public.obtener_correos_directorio(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.obtener_correos_directorio(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.obtener_correos_directorio(uuid) TO authenticated;
