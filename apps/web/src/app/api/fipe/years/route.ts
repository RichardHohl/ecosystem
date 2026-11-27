import { NextRequest, NextResponse } from 'next/server';
import { fipeFetch, resolveVehicleType } from '@/lib/fipe';

export async function GET(request: NextRequest) {
  const type = resolveVehicleType(request.nextUrl.searchParams.get('type'));
  const brand = request.nextUrl.searchParams.get('brand');
  const model = request.nextUrl.searchParams.get('model');
  if (!type || !brand || !model) {
    return NextResponse.json({ error: 'Missing type, brand or model' }, { status: 400 });
  }
  try {
    const data = await fipeFetch(`/${type}/brands/${brand}/models/${model}/years`);
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'FIPE lookup failed' }, { status: 502 });
  }
}
