import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { requireRole } from '@/lib/api/auth';

async function assertClientAccess(
  supabase: SupabaseClient,
  user: User,
  roles: string[],
  clientId: string
): Promise<NextResponse | null> {
  if (roles.includes('admin')) return null;

  const { data: client, error } = await supabase
    .from('clients')
    .select('id')
    .eq('id', clientId)
    .eq('seller_id', user.id)
    .maybeSingle();

  if (error || !client) {
    return NextResponse.json(
      { error: 'You do not have access to this client' },
      { status: 403 }
    );
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(request, ['seller', 'admin']);
    if ('error' in auth) return auth.error;
    const { user, supabase, roles } = auth;

    const body = await request.json();
    const { clientId } = body;
    if (!clientId) {
      return NextResponse.json({ error: 'Missing clientId' }, { status: 400 });
    }

    const accessError = await assertClientAccess(supabase, user, roles, clientId);
    if (accessError) return accessError;

    // Fetch all modules
    const { data: modules, error: modulesError } = await supabase
      .from('modules')
      .select('id');
    if (modulesError) {
      return NextResponse.json({ error: modulesError.message }, { status: 500 });
    }
    // Prepare inserts
    const inserts = (modules || []).map((mod: any) => ({
      client_id: clientId,
      module_id: mod.id,
      enabled: true,
    }));
    if (inserts.length === 0) {
      return NextResponse.json({ error: 'No modules found' }, { status: 400 });
    }
    // Upsert into client_modules
    const { error: insertError } = await supabase
      .from('client_modules')
      .upsert(inserts, { onConflict: 'client_id,module_id' });
    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireRole(request, ['seller', 'admin']);
    if ('error' in auth) return auth.error;
    const { user, supabase, roles } = auth;

    const body = await request.json();
    const { clientId, moduleId, enabled } = body;
    if (!clientId || !moduleId || typeof enabled !== 'boolean') {
      return NextResponse.json({ error: 'Missing clientId, moduleId, or enabled' }, { status: 400 });
    }

    const accessError = await assertClientAccess(supabase, user, roles, clientId);
    if (accessError) return accessError;

    // Upsert or update the enabled field for the client-module pair
    const { error } = await supabase
      .from('client_modules')
      .upsert([
        { client_id: clientId, module_id: moduleId, enabled }
      ], { onConflict: 'client_id,module_id' });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
