import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      email, 
      fullName, 
      password, 
      phone, 
      cpf, 
      businessName,
      address 
    } = body;

    // Validate required fields
    if (!email || !fullName || !password || !phone || !cpf || !businessName || !address) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Get the current seller's ID from the request
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json(
        { error: 'No authorization header' },
        { status: 401 }
      );
    }

    // Extract user ID from the auth header (you might need to adjust this based on your auth setup)
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Invalid authentication' },
        { status: 401 }
      );
    }

    // Verify the user is a seller or admin
    const { data: userRoles, error: roleError } = await supabase
      .from('user_roles')
      .select(`
        role_id,
        roles(name)
      `)
      .eq('user_id', user.id);

    if (roleError || !userRoles || userRoles.length === 0) {
      return NextResponse.json(
        { error: 'User has no roles assigned' },
        { status: 403 }
      );
    }

    // Check if user has seller or admin role
    const hasValidRole = userRoles.some((userRole: any) => {
      const roleName = userRole.roles?.name;
      return roleName === 'seller' || roleName === 'admin';
    });

    if (!hasValidRole) {
      return NextResponse.json(
        { error: 'Only sellers and admins can create clients' },
        { status: 403 }
      );
    }

    // Start transaction - create user in Auth first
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
    const isAdmin = userRoles.some((ur: any) => ur.roles?.name === 'admin');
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

    // Insert into user_roles table
    const { error: userRoleError } = await supabase.from('user_roles').insert({
      user_id: userId,
      role_id: '2f8dfdbf-7f85-40b3-b63f-e234181c486a' // client role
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