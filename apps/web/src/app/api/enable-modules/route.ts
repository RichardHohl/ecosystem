import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { clientId } = body;
    if (!clientId) {
      return NextResponse.json({ error: 'Missing clientId' }, { status: 400 });
    }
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
    const body = await request.json();
    const { clientId, moduleId, enabled } = body;
    if (!clientId || !moduleId || typeof enabled !== 'boolean') {
      return NextResponse.json({ error: 'Missing clientId, moduleId, or enabled' }, { status: 400 });
    }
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