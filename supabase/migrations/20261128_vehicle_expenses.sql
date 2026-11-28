-- Manage Vehicles: despesas futuras/itemizadas por veículo

CREATE TABLE IF NOT EXISTS public.vehicle_expenses (
  id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  description text,
  amount numeric NOT NULL DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS vehicle_expenses_vehicle_id_idx
  ON public.vehicle_expenses (vehicle_id);

ALTER TABLE public.vehicle_expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS vehicle_expenses_select ON public.vehicle_expenses;
CREATE POLICY vehicle_expenses_select ON public.vehicle_expenses
  FOR SELECT TO authenticated
  USING (vehicle_id IN (SELECT id FROM public.vehicles WHERE client_id = auth.uid()));

DROP POLICY IF EXISTS vehicle_expenses_insert ON public.vehicle_expenses;
CREATE POLICY vehicle_expenses_insert ON public.vehicle_expenses
  FOR INSERT TO authenticated
  WITH CHECK (vehicle_id IN (SELECT id FROM public.vehicles WHERE client_id = auth.uid()));

DROP POLICY IF EXISTS vehicle_expenses_update ON public.vehicle_expenses;
CREATE POLICY vehicle_expenses_update ON public.vehicle_expenses
  FOR UPDATE TO authenticated
  USING (vehicle_id IN (SELECT id FROM public.vehicles WHERE client_id = auth.uid()))
  WITH CHECK (vehicle_id IN (SELECT id FROM public.vehicles WHERE client_id = auth.uid()));

DROP POLICY IF EXISTS vehicle_expenses_delete ON public.vehicle_expenses;
CREATE POLICY vehicle_expenses_delete ON public.vehicle_expenses
  FOR DELETE TO authenticated
  USING (vehicle_id IN (SELECT id FROM public.vehicles WHERE client_id = auth.uid()));
