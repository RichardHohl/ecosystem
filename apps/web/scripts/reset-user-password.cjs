// Reseta a senha de um usuário do Supabase Auth via Admin API.
// Uso: node scripts/reset-user-password.cjs <email> [nova-senha]
// Se a senha for omitida, gera uma aleatória e imprime no terminal.
const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const env = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
const vars = Object.fromEntries(
  env.split('\n')
    .filter(l => l.includes('=') && !l.startsWith('#'))
    .map(l => {
      const i = l.indexOf('=');
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);

const email = process.argv[2];
if (!email) {
  console.error('Uso: node scripts/reset-user-password.cjs <email> [nova-senha]');
  process.exit(1);
}

const newPassword = process.argv[3] || crypto.randomBytes(12).toString('base64url');

const supabase = createClient(vars.NEXT_PUBLIC_SUPABASE_URL, vars.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

(async () => {
  // Pagina até achar o usuário (listUsers retorna no máximo 1000/página)
  let user = null;
  for (let page = 1; page <= 10 && !user; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 100 });
    if (error) throw error;
    user = data.users.find(u => u.email === email);
    if (data.users.length < 100) break;
  }

  if (!user) {
    console.error(`Usuário não encontrado: ${email}`);
    process.exit(1);
  }

  const { error } = await supabase.auth.admin.updateUserById(user.id, {
    password: newPassword,
    email_confirm: true,
  });

  if (error) {
    console.error('Erro ao atualizar:', error.message);
    process.exit(1);
  }

  console.log(`Senha de ${email} (id: ${user.id}) redefinida com sucesso.`);
  console.log(`Nova senha: ${newPassword}`);
})();
