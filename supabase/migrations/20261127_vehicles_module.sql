-- Manage Vehicles module: tabela de veículos + registro do módulo + storage

-- 1. Tabela de veículos (client_id = auth user id, mesmo padrão de notes/products)
CREATE TABLE IF NOT EXISTS public.vehicles (
  id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
  client_id uuid NOT NULL,
  name text,
  plate text,
  brand text,
  model text,
  model_year integer,
  fipe_code text,
  fipe_price numeric,
  photo_url text,
  document_url text,
  laudo_url text,
  expenses numeric DEFAULT 0,
  value numeric,
  notes text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS vehicles_select ON public.vehicles;
CREATE POLICY vehicles_select ON public.vehicles
  FOR SELECT TO authenticated USING (client_id = auth.uid());

DROP POLICY IF EXISTS vehicles_insert ON public.vehicles;
CREATE POLICY vehicles_insert ON public.vehicles
  FOR INSERT TO authenticated WITH CHECK (client_id = auth.uid());

DROP POLICY IF EXISTS vehicles_update ON public.vehicles;
CREATE POLICY vehicles_update ON public.vehicles
  FOR UPDATE TO authenticated USING (client_id = auth.uid()) WITH CHECK (client_id = auth.uid());

DROP POLICY IF EXISTS vehicles_delete ON public.vehicles;
CREATE POLICY vehicles_delete ON public.vehicles
  FOR DELETE TO authenticated USING (client_id = auth.uid());

-- 2. Registra o módulo no catálogo (nome minúsculo = chave do registry)
INSERT INTO public.modules (name, description)
VALUES ('vehicles', 'Manage Vehicles')
ON CONFLICT DO NOTHING;

-- 3. Bucket privado para fotos/documentos/laudos (pasta por user.id)
INSERT INTO storage.buckets (id, name, public)
VALUES ('vehicles', 'vehicles', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS vehicles_storage_select ON storage.objects;
CREATE POLICY vehicles_storage_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'vehicles' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS vehicles_storage_insert ON storage.objects;
CREATE POLICY vehicles_storage_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'vehicles' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS vehicles_storage_update ON storage.objects;
CREATE POLICY vehicles_storage_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'vehicles' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS vehicles_storage_delete ON storage.objects;
CREATE POLICY vehicles_storage_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'vehicles' AND (storage.foldername(name))[1] = auth.uid()::text);
