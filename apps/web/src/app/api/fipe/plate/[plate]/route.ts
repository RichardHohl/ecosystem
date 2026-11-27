import { NextRequest, NextResponse } from 'next/server';
import { fipeFetch } from '@/lib/fipe';

// Consulta veículo por placa (endpoint alpha da FIPE API — cota limitada)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ plate: string }> }
) {
  const { plate } = await params;
  const normalized = plate.toUpperCase().replace(/[^A-Z0-9]/g, '');

  if (!/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(normalized)) {
    return NextResponse.json({ error: 'Invalid plate format' }, { status: 400 });
  }

  try {
    const data = await fipeFetch(`/plates/${normalized}`);
    return NextResponse.json(data);
  } catch (error: any) {
    const status = error.message?.includes('404') ? 404 : 502;
    return NextResponse.json(
      { error: error.message || 'Plate lookup failed' },
      { status }
    );
  }
}
