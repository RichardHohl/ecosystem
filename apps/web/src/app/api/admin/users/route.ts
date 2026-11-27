import { NextRequest, NextResponse } from 'next/server';
import { requireRole, getRoleIdByName } from '@/lib/api/auth';

const VALID_ROLES = ['admin', 'seller', 'client', 'customer'];

// GET /api/admin/users — lista usuários do Auth com perfil, roles e módulos
export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ['admin']);
  if ('error' in auth) return auth.error;
  const { supabase } = auth;

  try {
    // Busca todos os usuários do Auth (paginado)
    const authUsers: any[] = [];
    for (let page = 1; page <= 10; page++) {
      const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 100 });
      if (error) throw error;
      authUsers.push(...data.users);
      if (data.users.length < 100) break;
    }

    const userIds = authUsers.map(u => u.id);

    const [profilesRes, rolesRes, modulesRes, clientsRes, sellersRes, addressesRes] =
      await Promise.all([
        supabase.from('users').select('*').in('id', userIds),
        supabase
          .from('user_roles')
          .select('user_id, roles(id, name)')
          .in('user_id', userIds),
        supabase
          .from('client_modules')
          .select('client_id, enabled, modules(id, name)')
          .in('client_id', userIds),
        supabase.from('clients').select('id, business_name').in('id', userIds),
        supabase.from('sellers').select('id, commission_rate').in('id', userIds),
        supabase
          .from('addresses')
          .select('user_id, cep, street, number, complement, city, state')
          .in('user_id', userIds),
      ]);

    if (profilesRes.error) throw profilesRes.error;
    if (rolesRes.error) throw rolesRes.error;
    if (modulesRes.error) throw modulesRes.error;
    if (clientsRes.error) throw clientsRes.error;
    if (sellersRes.error) throw sellersRes.error;
    if (addressesRes.error) throw addressesRes.error;

    const profiles = new Map((profilesRes.data || []).map((p: any) => [p.id, p]));
    const clients = new Map((clientsRes.data || []).map((c: any) => [c.id, c]));
    const sellers = new Map((sellersRes.data || []).map((s: any) => [s.id, s]));
    const addresses = new Map(
      (addressesRes.data || []).map((a: any) => [a.user_id, a])
    );

    const rolesByUser = new Map<string, { id: string; name: string }[]>();
    for (const row of rolesRes.data || []) {
      const role = Array.isArray(row.roles) ? row.roles[0] : row.roles;
      if (!role?.name) continue;
      const list = rolesByUser.get(row.user_id) || [];
      list.push({ id: role.id, name: role.name });
      rolesByUser.set(row.user_id, list);
    }

    const modulesByUser = new Map<string, { id: string; name: string; enabled: boolean }[]>();
    for (const row of modulesRes.data || []) {
      const mod = Array.isArray(row.modules) ? row.modules[0] : row.modules;
      if (!mod?.name) continue;
      const list = modulesByUser.get(row.client_id) || [];
      list.push({ id: mod.id, name: mod.name, enabled: !!row.enabled });
      modulesByUser.set(row.client_id, list);
    }

    const users = authUsers.map(u => ({
      id: u.id,
      email: u.email,
      created_at: u.created_at,
      email_confirmed: !!u.email_confirmed_at,
      profile: profiles.get(u.id) || null,
      client: clients.get(u.id) || null,
      seller: sellers.get(u.id) || null,
      address: addresses.get(u.id) || null,
      roles: rolesByUser.get(u.id) || [],
      modules: modulesByUser.get(u.id) || [],
    }));

    return NextResponse.json({ users });
  } catch (error: any) {
    console.error('Error listing users:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

// POST /api/admin/users — cria usuário com uma ou mais roles
export async function POST(request: NextRequest) {
  const auth = await requireRole(request, ['admin']);
  if ('error' in auth) return auth.error;
  const { supabase } = auth;

  try {
    const body = await request.json();
    const { email, password, fullName, phone, cpf, roleNames, businessName, commissionRate } = body;

    const roles: string[] = Array.isArray(roleNames)
      ? [...new Set(roleNames.filter((r: string) => VALID_ROLES.includes(r)))]
      : [];

    if (!email || !password) {
      return NextResponse.json({ error: 'email and password are required' }, { status: 400 });
    }

    // Cria no Auth
    const { data: signUpData, error: signUpError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (signUpError || !signUpData.user) {
      return NextResponse.json(
        { error: signUpError?.message || 'Failed to create user' },
        { status: 400 }
      );
    }
    const userId = signUpData.user.id;

    // Insere perfil (full_name/phone/cpf são nullable no schema)
    const { error: userError } = await supabase.from('users').insert({
      id: userId,
      email,
      full_name: fullName || null,
      phone: phone || null,
      cpf: cpf || null,
    });
    if (userError) {
      await supabase.auth.admin.deleteUser(userId);
      return NextResponse.json({ error: userError.message }, { status: 400 });
    }

    // Registros específicos por role
    if (roles.includes('seller')) {
      const { error } = await supabase.from('sellers').insert({
        id: userId,
        commission_rate: commissionRate ?? 0.1,
      });
      if (error) {
        await supabase.auth.admin.deleteUser(userId);
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
    }
    if (roles.includes('client')) {
      const { error } = await supabase.from('clients').insert({
        id: userId,
        business_name: businessName || null,
      });
      if (error) {
        await supabase.auth.admin.deleteUser(userId);
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
    }

    // Roles
    for (const roleName of roles) {
      const roleId = await getRoleIdByName(supabase, roleName);
      if (!roleId) {
        await supabase.auth.admin.deleteUser(userId);
        return NextResponse.json({ error: `Role '${roleName}' not found` }, { status: 500 });
      }
      const { error: roleError } = await supabase.from('user_roles').insert({
        user_id: userId,
        role_id: roleId,
      });
      if (roleError) {
        await supabase.auth.admin.deleteUser(userId);
        return NextResponse.json({ error: roleError.message }, { status: 400 });
      }
    }

    return NextResponse.json({ success: true, userId }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating user:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH /api/admin/users — substitui as roles de um usuário e/ou redefine a senha
export async function PATCH(request: NextRequest) {
  const auth = await requireRole(request, ['admin']);
  if ('error' in auth) return auth.error;
  const { user, supabase } = auth;

  try {
    const body = await request.json();
    const {
      userId,
      roleNames,
      newPassword,
      email,
      fullName,
      phone,
      cpf,
      businessName,
      commissionRate,
      address,
    } = body;

    const hasProfileUpdate = [email, fullName, phone, cpf, businessName, commissionRate, address]
      .some(v => v !== undefined);

    if (!userId || (!Array.isArray(roleNames) && !newPassword && !hasProfileUpdate)) {
      return NextResponse.json(
        { error: 'userId and at least one updatable field are required' },
        { status: 400 }
      );
    }
    if (userId === user.id && newPassword) {
      return NextResponse.json(
        { error: 'Use account settings to change your own password' },
        { status: 400 }
      );
    }

    // Redefinição de senha pelo admin
    if (newPassword) {
      if (typeof newPassword !== 'string' || newPassword.length < 6) {
        return NextResponse.json(
          { error: 'Password must be at least 6 characters' },
          { status: 400 }
        );
      }
      const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
        password: newPassword,
      });
      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 400 });
      }
    }

    // Email também vive no Auth — atualiza os dois lados
    if (email !== undefined) {
      if (typeof email !== 'string' || !email.includes('@')) {
        return NextResponse.json({ error: 'Invalid email' }, { status: 400 });
      }
      const { error: authEmailError } = await supabase.auth.admin.updateUserById(userId, {
        email,
        email_confirm: true,
      });
      if (authEmailError) {
        return NextResponse.json({ error: authEmailError.message }, { status: 400 });
      }
    }

    // Perfil (tabela users)
    const profileUpdate: Record<string, any> = {};
    if (fullName !== undefined) profileUpdate.full_name = fullName;
    if (phone !== undefined) profileUpdate.phone = phone || null;
    if (cpf !== undefined) profileUpdate.cpf = cpf || null;
    if (email !== undefined) profileUpdate.email = email;
    if (Object.keys(profileUpdate).length > 0) {
      const { error: profileError } = await supabase
        .from('users')
        .update(profileUpdate)
        .eq('id', userId);
      if (profileError) throw profileError;
    }

    // Dados de client
    if (businessName !== undefined) {
      const { error } = await supabase
        .from('clients')
        .upsert({ id: userId, business_name: businessName || null }, { onConflict: 'id' });
      if (error) throw error;
    }

    // Dados de seller
    if (commissionRate !== undefined) {
      const rate = Number(commissionRate);
      if (Number.isNaN(rate) || rate < 0 || rate > 1) {
        return NextResponse.json(
          { error: 'commissionRate must be a number between 0 and 1' },
          { status: 400 }
        );
      }
      const { error } = await supabase
        .from('sellers')
        .upsert({ id: userId, commission_rate: rate }, { onConflict: 'id' });
      if (error) throw error;
    }

    // Endereço (um por usuário — atualiza se existir, insere se não)
    if (address !== undefined) {
      if (typeof address !== 'object' || address === null) {
        return NextResponse.json({ error: 'address must be an object' }, { status: 400 });
      }
      const required = ['cep', 'street', 'number', 'city', 'state'];
      const provided = required.filter(f => address[f]);
      // Endereço totalmente vazio = não mexe no endereço existente
      if (provided.length === 0) {
        // pula a atualização de endereço
      } else {
        const missing = required.filter(f => !address[f]);
        if (missing.length > 0) {
          return NextResponse.json(
            { error: `Missing address fields: ${missing.join(', ')}` },
            { status: 400 }
          );
        }
        const { data: existing } = await supabase
          .from('addresses')
          .select('id')
          .eq('user_id', userId)
          .maybeSingle();
        const addressData = {
          user_id: userId,
          cep: address.cep,
          street: address.street,
          number: address.number,
          complement: address.complement || null,
          city: address.city,
          state: address.state,
        };
        const { error } = existing
          ? await supabase.from('addresses').update(addressData).eq('id', existing.id)
          : await supabase.from('addresses').insert(addressData);
        if (error) throw error;
      }
    }

    if (Array.isArray(roleNames)) {
      if (userId === user.id) {
        return NextResponse.json({ error: 'You cannot change your own roles' }, { status: 400 });
      }

      const validRoles = roleNames.filter((r: string) => VALID_ROLES.includes(r));
      if (validRoles.length === 0) {
        return NextResponse.json({ error: 'At least one valid role is required' }, { status: 400 });
      }

      // Resolve nomes -> ids
      const { data: roleRows, error: rolesError } = await supabase
        .from('roles')
        .select('id, name')
        .in('name', validRoles);
      if (rolesError) throw rolesError;
      if (!roleRows || roleRows.length !== validRoles.length) {
        return NextResponse.json({ error: 'One or more roles not found' }, { status: 400 });
      }

      // Remove roles atuais e insere as novas
      const { error: deleteError } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId);
      if (deleteError) throw deleteError;

      const { error: insertError } = await supabase.from('user_roles').insert(
        roleRows.map((r: any) => ({ user_id: userId, role_id: r.id }))
      );
      if (insertError) throw insertError;
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error updating user:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/admin/users — remove usuário e dados relacionados
export async function DELETE(request: NextRequest) {
  const auth = await requireRole(request, ['admin']);
  if ('error' in auth) return auth.error;
  const { user, supabase } = auth;

  try {
    const { userId } = await request.json();
    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }
    if (userId === user.id) {
      return NextResponse.json({ error: 'You cannot delete your own account' }, { status: 400 });
    }

    // Remove dados relacionados (sem FKs no schema, limpeza manual)
    const tables: { table: string; column: string }[] = [
      { table: 'user_roles', column: 'user_id' },
      { table: 'client_modules', column: 'client_id' },
      { table: 'addresses', column: 'user_id' },
      { table: 'portfolio_items', column: 'client_id' },
      { table: 'products', column: 'client_id' },
      { table: 'subscriptions', column: 'client_id' },
      { table: 'clients', column: 'id' },
      { table: 'sellers', column: 'id' },
      { table: 'users', column: 'id' },
    ];
    for (const { table, column } of tables) {
      const { error } = await supabase.from(table).delete().eq(column, userId);
      if (error) console.error(`Failed to delete from ${table}:`, error.message);
    }

    const { error } = await supabase.auth.admin.deleteUser(userId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting user:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
