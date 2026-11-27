import { NextRequest, NextResponse } from 'next/server';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

export function createServiceClient(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

export async function getAuthenticatedUser(
  supabase: SupabaseClient,
  request: NextRequest
): Promise<User | null> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.replace('Bearer ', '');
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);
  if (error || !user) return null;
  return user;
}

export async function getUserRoleNames(
  supabase: SupabaseClient,
  userId: string
): Promise<string[]> {
  const { data, error } = await supabase
    .from('user_roles')
    .select('roles(name)')
    .eq('user_id', userId);

  if (error || !data) return [];
  return data
    .map((row: any) => row.roles?.name)
    .filter((name: unknown): name is string => typeof name === 'string');
}

export async function getRoleIdByName(
  supabase: SupabaseClient,
  name: string
): Promise<string | null> {
  const { data, error } = await supabase
    .from('roles')
    .select('id')
    .eq('name', name)
    .single();
  if (error || !data) return null;
  return data.id;
}

type RequireRoleResult =
  | { user: User; supabase: SupabaseClient; roles: string[] }
  | { error: NextResponse };

export async function requireRole(
  request: NextRequest,
  allowedRoles: string[]
): Promise<RequireRoleResult> {
  const supabase = createServiceClient();
  const user = await getAuthenticatedUser(supabase, request);
  if (!user) {
    return { error: NextResponse.json({ error: 'Not authenticated' }, { status: 401 }) };
  }

  const roles = await getUserRoleNames(supabase, user.id);
  if (!allowedRoles.some(role => roles.includes(role))) {
    return {
      error: NextResponse.json(
        { error: `Requires one of roles: ${allowedRoles.join(', ')}` },
        { status: 403 }
      ),
    };
  }

  return { user, supabase, roles };
}
