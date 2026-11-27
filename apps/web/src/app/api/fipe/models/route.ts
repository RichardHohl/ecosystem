import { NextRequest, NextResponse } from 'next/server';
import { fipeFetch, resolveVehicleType } from '@/lib/fipe';

export async function GET(request: NextRequest) {
  const type = resolveVehicleType(request.nextUrl.searchParams.get('type'));
  const brand = request.nextUrl.searchParams.get('brand');
  if (!type || !brand) {
    return NextResponse.json({ error: 'Missing type or brand' }, { status: 400 });
  }
  try {
    const data = await fipeFetch(`/${type}/brands/${brand}/models`);
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'FIPE lookup failed' }, { status: 502 });
  }
}
