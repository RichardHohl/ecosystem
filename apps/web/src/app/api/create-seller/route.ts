import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Replace with your actual seller role UUID
const SELLER_ROLE_ID = '941bba5a-1e3f-42b5-831d-990721831844';

export async function POST(request: NextRequest) {
  try {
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

    // Insert into user_roles table
    const { error: roleError } = await supabase.from('user_roles').insert({
      user_id: userId,
      role_id: SELLER_ROLE_ID,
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