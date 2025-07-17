"use client";
import { useSearchParams, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import PublicCatalogModule from "@/features/clients/modules/PublicCatalogModule";
import { supabase } from '@/lib/supabase/supabaseClient';

export default function PublicCatalogSlugPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const [clientId, setClientId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    async function fetchClientId() {
      setLoading(true);
      setError(null);
      // Fetch all clients and find by slugified name
      const { data: clients, error: fetchError } = await supabase
        .from('clients')
        .select('id, business_name');
      if (fetchError || !clients) {
        setError('Erro ao buscar cliente.');
        setLoading(false);
        return;
      }
      const slugify = (str: string) => str.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
      const found = clients.find((c: any) => slugify(c.business_name) === slug);
      if (!found) {
        setError('Cliente não encontrado.');
        setLoading(false);
        return;
      }
      setClientId(found.id);
      setLoading(false);
    }
    fetchClientId();
  }, [slug]);

  if (loading) return <div className="p-8 text-center">Carregando...</div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;
  if (!clientId) return null;
  return <PublicCatalogModule clientId={clientId} />;
} 