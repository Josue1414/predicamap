ALTER TABLE public.perfiles
ADD COLUMN IF NOT EXISTS permiso_s13 boolean NOT NULL DEFAULT false;
