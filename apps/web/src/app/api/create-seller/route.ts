import { NextRequest, NextResponse } from 'next/server';
import { requireRole, getRoleIdByName } from '@/lib/api/auth';

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(request, ['admin']);
    if ('error' in auth) return auth.error;
    const { supabase } = auth;

    const body = await request.json();
    const { email, fullName, password, phone, cpf, commissionRate } = body;

    if (!email || !fullName || !password || !phone || !cpf) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create user in Auth
    const { data: signUpData, error: signUpError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (signUpError || !signUpData.user) {
      return NextResponse.json(
        { error: signUpError?.message || 'Failed to create user in Auth' },
        { status: 400 }
      );
    }
    const userId = signUpData.user.id;

    // Insert into users table
    const { error: userError } = await supabase.from('users').insert({
      id: userId,
      email,
      full_name: fullName,
      phone,
      cpf,
    });
    if (userError) {
      await supabase.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: userError.message },
        { status: 400 }
      );
    }

    // Insert into sellers table
    const { error: sellerError } = await supabase.from('sellers').insert({
      id: userId,
      commission_rate: commissionRate ?? 0.1,
    });
    if (sellerError) {
      await supabase.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: sellerError.message },
        { status: 400 }
      );
    }

    const sellerRoleId = await getRoleIdByName(supabase, 'seller');
    if (!sellerRoleId) {
      await supabase.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: 'Seller role not found' },
        { status: 500 }
      );
    }

    // Insert into user_roles table
    const { error: roleError } = await supabase.from('user_roles').insert({
      user_id: userId,
      role_id: sellerRoleId,
    });
    if (roleError) {
      await supabase.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: roleError.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Seller created successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error creating seller:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
