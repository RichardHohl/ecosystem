import { NextRequest, NextResponse } from 'next/server';
import { requireRole, getRoleIdByName } from '@/lib/api/auth';

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(request, ['seller', 'admin']);
    if ('error' in auth) return auth.error;
    const { user, supabase, roles } = auth;

    const body = await request.json();
    const {
      email,
      fullName,
      password,
      phone,
      cpf,
      businessName,
      address,
    } = body;

    // Validate required fields
    if (!email || !fullName || !password || !phone || !cpf || !businessName || !address) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create user in Auth first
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

    // Determine seller_id based on user role
    const isAdmin = roles.includes('admin');
    const sellerId = isAdmin ? undefined : user.id;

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

    // Insert into clients table
    const clientData: any = {
      id: userId,
      business_name: businessName,
    };

    // Only add seller_id if it's not an admin
    if (!isAdmin) {
      clientData.seller_id = sellerId;
    }

    const { error: clientError } = await supabase.from('clients').insert(clientData);

    if (clientError) {
      await supabase.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: clientError.message },
        { status: 400 }
      );
    }

    // Insert into addresses table
    const { error: addressError } = await supabase.from('addresses').insert({
      user_id: userId,
      cep: address.cep,
      street: address.street,
      number: address.number,
      complement: address.complement || null,
      city: address.city,
      state: address.state,
    });

    if (addressError) {
      await supabase.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: addressError.message },
        { status: 400 }
      );
    }

    const clientRoleId = await getRoleIdByName(supabase, 'client');
    if (!clientRoleId) {
      await supabase.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: 'Client role not found' },
        { status: 500 }
      );
    }

    // Insert into user_roles table
    const { error: userRoleError } = await supabase.from('user_roles').insert({
      user_id: userId,
      role_id: clientRoleId,
    });

    if (userRoleError) {
      await supabase.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: userRoleError.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Client created successfully' },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error creating client:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
