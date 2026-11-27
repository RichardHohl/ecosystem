import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser, createServiceClient } from '@/lib/api/auth';

// Consulta débitos veiculares por placa.
// Provider: APIBrasil (https://doc.apibrasil.io) — requer token em APIBRASIL_TOKEN.
// Cada consulta é tarifada (~R$8); use ?homolog=true para testar sem custo.
export async function GET(request: NextRequest) {
  const supabase = createServiceClient();
  const user = await getAuthenticatedUser(supabase, request);
  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const plate = request.nextUrl.searchParams.get('plate')?.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!plate || !/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate)) {
    return NextResponse.json({ error: 'Invalid plate format' }, { status: 400 });
  }

  const token = process.env.APIBRASIL_TOKEN;
  if (!token) {
    return NextResponse.json(
      { error: 'Debt lookup is not configured (APIBRASIL_TOKEN missing)' },
      { status: 503 }
    );
  }

  const homolog = request.nextUrl.searchParams.get('homolog') === 'true';

  try {
    const res = await fetch('https://gateway.apibrasil.io/api/v2/consulta/veiculos/credits', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        tipo: 'debitos-v4',
        placa: plate,
        homolog,
      }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      return NextResponse.json(
        { error: data?.message || data?.msg || `Debt lookup failed (${res.status})` },
        { status: res.status }
      );
    }

    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Debt lookup failed' }, { status: 502 });
  }
}
