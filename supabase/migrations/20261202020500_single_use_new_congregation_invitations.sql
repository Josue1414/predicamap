CREATE TABLE public.invitaciones_nueva_congregacion (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creado_por uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  creado_en timestamptz NOT NULL DEFAULT now(),
  consumido_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  consumido_en timestamptz
);

ALTER TABLE public.invitaciones_nueva_congregacion ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.invitaciones_nueva_congregacion FROM PUBLIC;
REVOKE ALL ON TABLE public.invitaciones_nueva_congregacion FROM anon;
REVOKE ALL ON TABLE public.invitaciones_nueva_congregacion FROM authenticated;

REVOKE UPDATE ON TABLE public.perfiles FROM anon, authenticated;
GRANT UPDATE (nombre, permiso_informes, permiso_s13) ON TABLE public.perfiles TO authenticated;

CREATE OR REPLACE FUNCTION public.crear_invitacion_nueva_congregacion()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_token uuid;
BEGIN
  IF auth.uid() IS NULL OR auth.jwt() ->> 'rol' IS DISTINCT FROM 'Administrador Mayor' THEN
    RAISE EXCEPTION 'Solo un Administrador Mayor puede crear esta invitación.'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.invitaciones_nueva_congregacion (creado_por)
  VALUES (auth.uid())
  RETURNING token INTO v_token;

  RETURN v_token;
END;
$$;

REVOKE ALL ON FUNCTION public.crear_invitacion_nueva_congregacion() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.crear_invitacion_nueva_congregacion() FROM anon;
GRANT EXECUTE ON FUNCTION public.crear_invitacion_nueva_congregacion() TO authenticated;

CREATE OR REPLACE FUNCTION public.manejar_nuevo_usuario()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  rol_asignado text;
  id_congregacion uuid;
  total_usuarios int;
  token_invitacion uuid;
BEGIN
  SELECT count(*) INTO total_usuarios FROM auth.users;

  IF total_usuarios = 1 THEN
    rol_asignado := 'Administrador Mayor';
    id_congregacion := NULL;
  ELSIF NULLIF(new.raw_user_meta_data ->> 'invitacion_nueva_congregacion', '') IS NOT NULL THEN
    BEGIN
      token_invitacion := (new.raw_user_meta_data ->> 'invitacion_nueva_congregacion')::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
      RAISE EXCEPTION 'El enlace para crear la congregación no es válido.'
        USING ERRCODE = '42501';
    END;

    UPDATE public.invitaciones_nueva_congregacion
    SET consumido_por = new.id,
        consumido_en = now()
    WHERE token = token_invitacion
      AND consumido_en IS NULL;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'La invitación ya fue utilizada o no es válida. Solicita un enlace nuevo.'
        USING ERRCODE = '42501';
    END IF;

    rol_asignado := 'Administrador';
    INSERT INTO public.congregaciones (nombre, enlace_corto)
    VALUES (
      'Nueva Congregación',
      'cong-' || substring(md5(random()::text || new.id::text || clock_timestamp()::text) FROM 1 FOR 6)
    )
    RETURNING id INTO id_congregacion;
  ELSIF NULLIF(new.raw_user_meta_data ->> 'congregacion_id', '') IS NOT NULL THEN
    id_congregacion := (new.raw_user_meta_data ->> 'congregacion_id')::uuid;
    rol_asignado := COALESCE(new.raw_user_meta_data ->> 'rol', 'Precursor');
    IF rol_asignado NOT IN ('Publicador', 'Precursor', 'Capitán', 'Administrador') THEN
      RAISE EXCEPTION 'El rol solicitado no es válido para una invitación de congregación.'
        USING ERRCODE = '42501';
    END IF;
  ELSE
    RAISE EXCEPTION 'Se requiere una invitación válida para crear una cuenta.'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.perfiles (id, nombre, rol, congregacion_id)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data ->> 'nombre', 'Usuario'),
    rol_asignado,
    id_congregacion
  );

  RETURN new;
END;
$$;

NOTIFY pgrst, 'reload schema';
