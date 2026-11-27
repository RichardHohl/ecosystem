const FIPE_BASE = 'https://fipe.parallelum.com.br/api/v2';

export const VEHICLE_TYPES: Record<string, string> = {
  carros: 'cars',
  motos: 'motorcycles',
  caminhoes: 'trucks',
  cars: 'cars',
  motorcycles: 'motorcycles',
  trucks: 'trucks',
};

export function resolveVehicleType(type?: string | null): string | null {
  if (!type) return null;
  return VEHICLE_TYPES[type.toLowerCase()] || null;
}

export async function fipeFetch(path: string) {
  const res = await fetch(`${FIPE_BASE}${path}`, {
    headers: { Accept: 'application/json' },
    next: { revalidate: 3600 }, // cache 1h — tabela FIPE atualiza mensalmente
  });
  if (!res.ok) {
    throw new Error(`FIPE API error: ${res.status}`);
  }
  return res.json();
}
