// Database seeders
export const seeders = {
  // Seeder files will be added here
};

export async function seedModules(supabase: any) {
  // Ensure MenuAgora module exists
  const { data, error } = await supabase
    .from('modules')
    .upsert([
      {
        name: 'MenuAgora',
        description: 'Register your products, share your interactive menu with customers, and receive orders via WhatsApp.'
      }
    ], { onConflict: 'name' });
  if (error) throw error;
}

export async function seedProducts(supabase: any, clientId: string) {
  const { data, error } = await supabase
    .from('products')
    .upsert([
      {
        client_id: clientId,
        name: 'Pizza Margherita',
        description: 'Classic pizza with tomato, mozzarella, and basil.',
        price: 39.9,
        image_url: null,
        available: true,
        category: 'Pizza',
      },
      {
        client_id: clientId,
        name: 'Coca-Cola 350ml',
        description: 'Refreshing soft drink.',
        price: 6.0,
        image_url: null,
        available: true,
        category: 'Beverage',
      }
    ], { onConflict: 'client_id,name' });
  if (error) throw error;
}

export async function seedRoles(supabase: any) {
  // Ensure 'customer' role exists
  const { data, error } = await supabase
    .from('roles')
    .upsert([
      { name: 'customer' }
    ], { onConflict: 'name' });
  if (error) throw error;
}

export async function seedCustomers(supabase: any, userId: string, clientId: string) {
  // Ensure a customer exists for testing
  const { data, error } = await supabase
    .from('customers')
    .upsert([
      { id: userId, client_id: clientId }
    ], { onConflict: 'id' });
  if (error) throw error;
} 