import { NextRequest, NextResponse } from 'next/server';

// Busca foto do veículo por marca/modelo/ano via Google Custom Search JSON API.
// Requer GOOGLE_API_KEY e GOOGLE_CSE_ID (ambos gratuitos).
// Retorna a primeira imagem encontrada (thumbnailLink ou link).
export async function GET(request: NextRequest) {
  const brand = request.nextUrl.searchParams.get('brand');
  const model = request.nextUrl.searchParams.get('model');
  const year = request.nextUrl.searchParams.get('year');

  if (!brand || !model) {
    return NextResponse.json({ error: 'brand and model are required' }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_API_KEY;
  const cseId = process.env.GOOGLE_CSE_ID;
  if (!apiKey || !cseId) {
    return NextResponse.json(
      { error: 'Photo search is not configured (GOOGLE_API_KEY / GOOGLE_CSE_ID missing)' },
      { status: 503 }
    );
  }

  const query = `${brand} ${model} ${year || ''} carro`.trim();
  const cx = encodeURIComponent(cseId);
  const q = encodeURIComponent(query);
  const key = encodeURIComponent(apiKey);

  try {
    const res = await fetch(
      `https://www.googleapis.com/customsearch/v1?key=${key}&cx=${cx}&q=${q}&searchType=image&num=1&imgSize=medium&safe=active`,
      { next: { revalidate: 86400 } } // cache 24h — fotos não mudam
    );
    const data = await res.json();

    if (!res.ok) {
      return NextResponse.json(
        { error: data?.error?.message || `Image search failed (${res.status})` },
        { status: res.status }
      );
    }

    const item = data?.items?.[0];
    if (!item) {
      return NextResponse.json({ error: 'No image found' }, { status: 404 });
    }

    return NextResponse.json({
      imageUrl: item.link,
      thumbnailUrl: item.image?.thumbnailLink || item.link,
      title: item.title,
      source: item.displayLink,
      query,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Image search failed' }, { status: 502 });
  }
}
