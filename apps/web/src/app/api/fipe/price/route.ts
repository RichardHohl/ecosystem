import { NextRequest, NextResponse } from 'next/server';
import { fipeFetch, resolveVehicleType } from '@/lib/fipe';

export async function GET(request: NextRequest) {
  const type = resolveVehicleType(request.nextUrl.searchParams.get('type'));
  const brand = request.nextUrl.searchParams.get('brand');
  const model = request.nextUrl.searchParams.get('model');
  const year = request.nextUrl.searchParams.get('year');
  if (!type || !brand || !model || !year) {
    return NextResponse.json({ error: 'Missing type, brand, model or year' }, { status: 400 });
  }
  try {
    const data = await fipeFetch(`/${type}/brands/${brand}/models/${model}/years/${year}`);
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'FIPE lookup failed' }, { status: 502 });
  }
}
