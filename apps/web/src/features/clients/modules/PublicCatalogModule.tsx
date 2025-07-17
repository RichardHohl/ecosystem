import React, { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase/supabaseClient';
import { ModuleCard } from "@ecosystem/design-system/components/ModuleCard";

interface PublicCatalogModuleProps {
  clientId: string;
}

const PublicCatalogModule: React.FC<PublicCatalogModuleProps> = ({ clientId }) => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(true);
  const [cart, setCart] = useState<{ [id: string]: number }>({});

  // Compute cart items and total
  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .map(([id, qty]) => {
        const product = products.find((p) => p.id === id);
        return product ? { ...product, qty } : null;
      })
      .filter(Boolean) as Array<any & { qty: number }>;
  }, [cart, products]);
  const cartTotal = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + (item.price * item.qty), 0);
  }, [cartItems]);

  // Dark mode preference
  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('publicMenuDarkMode') : null;
    if (stored) setDarkMode(stored === 'true');
  }, []);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('publicMenuDarkMode', darkMode ? 'true' : 'false');
    }
  }, [darkMode]);

  // Fetch client info and products
  useEffect(() => {
    if (!clientId) {
      setError('No client specified.');
      setLoading(false);
      return;
    }
    const fetchMenu = async () => {
      setLoading(true);
      setError(null);
      // Fetch client info
      const { data: client, error: clientError } = await supabase
        .from('clients')
        .select('business_name, id, users(phone)')
        .eq('id', clientId)
        .single();
      if (clientError) {
        setError('Client not found.');
        setLoading(false);
        return;
      }
      setClientName(client.business_name);
      // Only set clientPhone from DB if wpp param is not present
      if (!window.location.search.includes('wpp=')) {
        setClientPhone(client.users?.[0]?.phone || null);
      }
      // Fetch products
      const { data, error: prodError } = await supabase.from('products').select('*').eq('client_id', clientId).eq('available', true);
      if (prodError) {
        setError('Failed to load products.');
        setLoading(false);
        return;
      }
      setProducts(data || []);
      setLoading(false);
    };
    fetchMenu();
  }, [clientId]);

  // Check for wpp param in URL and use as WhatsApp number if present
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const wpp = params.get('wpp');
      if (wpp) {
        setClientPhone(wpp);
      }
    }
  }, []);

  // Cart actions
  const addToCart = (productId: string) => {
    setCart(c => ({ ...c, [productId]: (c[productId] || 0) + 1 }));
  };
  const removeFromCart = (productId: string) => {
    setCart(c => {
      const qty = (c[productId] || 0) - 1;
      if (qty <= 0) {
        const { [productId]: _, ...rest } = c;
        return rest;
      }
      return { ...c, [productId]: qty };
    });
  };

  // Theming helper
  function themed(light: any, dark: any, darkMode: boolean) {
    return darkMode ? dark : light;
  }

  // WhatsApp checkout
  const handleCheckout = () => {
    if (!cartItems.length) return;
    if (!clientPhone) {
      alert('O cliente não possui WhatsApp cadastrado.');
      return;
    }
    let txt = `Pedido para ${clientName}\n`;
    txt += `Produtos:\n`;
    cartItems.forEach(item => {
      txt += `- ${item.name} (Categoria: ${item.category}) x${item.qty} = R$ ${(item.price * item.qty).toFixed(2)}\n`;
    });
    txt += `Total: R$ ${cartTotal.toFixed(2)}\n`;
    txt += `\nEnviado via PublicCatalog`;
    const wppUrl = `https://wa.me/${clientPhone.replace(/\D/g, '')}?text=${encodeURIComponent(txt)}`;
    window.open(wppUrl, '_blank');
    setCart({});
  };

  return (
    <div className="relative z-10 flex flex-col min-h-screen w-full">
        <main className="flex-1 flex flex-col items-center px-4 py-10 w-full max-w-3xl mx-auto">
          <div className={
            `w-full max-w-2xl shadow-lg p-8 transition-colors duration-300 `
          } style={{
            background: themed('var(--color-background-light)', 'var(--color-background-dark)', darkMode),
            border: themed('var(--color-input-border-light)', 'var(--color-input-border-dark)', darkMode),
            borderRadius: 'var(--radius-xl)',
            color: themed('var(--color-foreground-dark)', 'var(--color-foreground-light)', darkMode),
          }}>
            {loading ? (
              <div className="text-center py-8">Carregando catálogo...</div>
            ) : error ? (
              <div className="text-red-500 text-center py-8">{error}</div>
            ) : products.length === 0 ? (
              <div className="text-center py-8">Nenhum produto disponível.</div>
            ) : (
              <div className="flex flex-col gap-6 mt-6">
                {clientPhone && (
                  <div className="text-center text-green-500 font-medium mb-4">WhatsApp: {clientPhone}</div>
                )}
                <ModuleCard
                  title={clientName ? `${clientName} - Catálogo de Produtos` : 'Catálogo de Produtos'}
                >
                  <div className="flex flex-col gap-6">
                    {products.map(product => (
                          <div
                            key={product.id}
                            className="bg-black/40 rounded-xl shadow-md p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border border-neutral-800 hover:shadow-lg transition-shadow"
                          >
                            <div className="flex-1">
                              <div className="font-bold text-lg mb-1 text-white">{product.name}</div>
                              <div className="text-sm text-neutral-400 mb-1">{product.category}</div>
                              <div className="text-base text-neutral-200 mb-2 break-words">{product.description}</div>
                              <div className="font-extrabold text-xl text-amber-400 mb-2">R$ {Number(product.price).toFixed(2)}</div>
                            </div>
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => removeFromCart(product.id)}
                                disabled={!cart[product.id]}
                                className="w-10 h-10 rounded-lg border border-neutral-500 text-2xl font-bold flex items-center justify-center bg-neutral-900 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-neutral-800 transition-colors"
                                aria-label="Remover"
                              >-</button>
                              <span className="w-8 text-center text-lg font-mono">{cart[product.id] || 0}</span>
                              <button
                                onClick={() => addToCart(product.id)}
                                className="w-10 h-10 rounded-lg border border-neutral-500 text-2xl font-bold flex items-center justify-center bg-neutral-900 text-white hover:bg-neutral-800 transition-colors"
                                aria-label="Adicionar"
                              >+</button>
                            </div>
                          </div>
                        ))}
                  </div>
                  {/* Cart summary and checkout UI inside the ModuleCard */}
                  {cartItems.length > 0 && (
                        <div className="mt-8 p-6 rounded-xl border border-amber-700 bg-black/60 flex flex-col gap-4 shadow-lg">
                          <div className="font-bold text-lg text-amber-400 mb-2">Carrinho</div>
                          <div className="flex flex-col gap-2">
                            {cartItems.map(item => (
                              <div key={item.id} className="flex items-center justify-between gap-2">
                                <div className="flex-1 flex items-center gap-2">
                                  <span className="font-semibold text-white">{item.name}</span>
                                  <span className="ml-2 text-sm text-neutral-400">x{item.qty}</span>
                                </div>
                                <div className="font-mono text-base text-amber-300">R$ {(item.price * item.qty).toFixed(2)}</div>
                                <button
                                  onClick={() => removeFromCart(item.id)}
                                  className="ml-2 px-3 py-1 rounded-md border border-red-400 text-red-400 font-semibold bg-transparent hover:bg-red-900/30 transition-colors"
                                >Remover</button>
                              </div>
                            ))}
                          </div>
                          <div className="flex justify-between items-center mt-2 font-bold border-t border-amber-700 pt-3 text-lg">
                            <span className="text-white">Total:</span>
                            <span className="font-mono text-amber-400">R$ {cartTotal.toFixed(2)}</span>
                          </div>
                          <button
                            onClick={handleCheckout}
                            disabled={loading || !clientPhone}
                            className="mt-2 py-3 rounded-lg font-bold text-lg border border-amber-500 text-amber-400 bg-black/70 hover:bg-amber-900/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Finalizar Pedido
                          </button>
                        </div>
                      )}
                </ModuleCard>
              </div>
            )}
          </div>
        </main>
    </div>
  );
};
export default PublicCatalogModule; 