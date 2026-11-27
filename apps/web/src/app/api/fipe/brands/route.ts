import { NextRequest, NextResponse } from 'next/server';
import { fipeFetch, resolveVehicleType } from '@/lib/fipe';

export async function GET(request: NextRequest) {
  const type = resolveVehicleType(request.nextUrl.searchParams.get('type'));
  if (!type) {
    return NextResponse.json(
      { error: "Missing or invalid 'type' (carros, motos, caminhoes)" },
      { status: 400 }
    );
  }
  try {
    const data = await fipeFetch(`/${type}/brands`);
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'FIPE lookup failed' }, { status: 502 });
  }
}
