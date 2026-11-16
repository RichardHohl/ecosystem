import React, { useEffect, useState, useMemo, ChangeEvent, FormEvent } from 'react';
import { ModuleCard } from '@ecosystem/design-system/components/ModuleCard';
import { supabase } from '@/lib/supabase/supabaseClient';

// Define TypeScript interfaces
interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  description?: string;
}

interface RegistrationForm {
  fullName: string;
  email: string;
  businessName: string;
  phone: string;
  cpf: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  city: string;
  state: string;
}

// Simple input component with TypeScript types
interface InputProps {
  id: string;
  name: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  required?: boolean;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
}

const Input: React.FC<InputProps> = ({
  id,
  name,
  value,
  onChange,
  onBlur = () => {},
  type = 'text',
  required = false,
  className = '',
  disabled = false,
  placeholder = '',
}) => (
  <input
    id={id}
    name={name}
    type={type}
    value={value}
    onChange={onChange}
    onBlur={onBlur}
    required={required}
    disabled={disabled}
    placeholder={placeholder}
    className={`block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm ${className}`}
  />
);

// Simple label component with TypeScript types
interface LabelProps {
  htmlFor: string;
  children: React.ReactNode;
  className?: string;
}

const Label: React.FC<LabelProps> = ({ htmlFor, children, className = '' }) => (
  <label
    htmlFor={htmlFor}
    className={`block text-sm font-medium mb-1 ${className}`}
  >
    {children}
  </label>
);

interface PublicCatalogModuleProps {
  clientId: string;
}

const PublicCatalogModule: React.FC<PublicCatalogModuleProps> = ({ clientId }) => {
  // Component state
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [registrationLoading, setRegistrationLoading] = useState(false);
  const [registrationError, setRegistrationError] = useState<string | null>(null);
  const [registrationForm, setRegistrationForm] = useState<RegistrationForm>({
    fullName: '',
    email: '',
    businessName: '',
    phone: '',
    cpf: '',
    cep: '',
    street: '',
    number: '',
    complement: '',
    city: '',
    state: ''
  });

  // Theme classes for light/dark mode
  const themeClasses = 'bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white';
  const buttonClasses = 'bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-700 dark:hover:bg-blue-800';

  // Cart items with product details
  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([_, qty]) => qty > 0)
      .map(([productId, qty]) => {
        const product = products.find(p => p.id === productId);
        return product ? { ...product, qty } : null;
      })
      .filter(Boolean) as Array<Product & { qty: number }>;
  }, [cart, products]);

  // Calculate cart total
  const cartTotal = useMemo(() => {
    return cartItems.reduce((total, item) => total + (item.price * item.qty), 0);
  }, [cartItems]);

  // Simple button component since we're having issues with the design system
  const Button: React.FC<{
    onClick?: () => void;
    type?: 'button' | 'submit' | 'reset';
    disabled?: boolean;
    variant?: 'primary' | 'outline' | 'ghost';
    className?: string;
    children: React.ReactNode;
  }> = ({
    onClick = () => {},
    type = 'button',
    disabled = false,
    variant = 'primary',
    className = '',
    children,
  }) => {
    const baseClasses = 'px-4 py-2 rounded-md font-medium transition-colors';
    const variantClasses = {
      primary: 'bg-blue-600 text-white hover:bg-blue-700',
      outline: 'border border-gray-300 text-gray-700 hover:bg-gray-50',
      ghost: 'text-gray-700 hover:bg-gray-100',
    };

    return (
      <button
        type={type}
        onClick={onClick}
        disabled={disabled}
        className={`${baseClasses} ${variantClasses[variant]} ${
          disabled ? 'opacity-50 cursor-not-allowed' : ''
        } ${className}`}
      >
        {children}
      </button>
    );
  };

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
    setCart(prev => ({
      ...prev,
      [productId]: (prev[productId] || 0) + 1
    }));
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => {
      const newCart = { ...prev };
      if (newCart[productId] > 1) {
        newCart[productId]--;
      } else {
        delete newCart[productId];
      }
      return newCart;
    });
  };

  const handleRegistrationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setRegistrationForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle CEP lookup with loading state and better mobile UX
  const handleCepLookup = async () => {
    const cep = registrationForm.cep.replace(/\D/g, '');
    if (cep.length !== 8) return;

    try {
      // Add loading state
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await response.json();
      
      if (!data.erro) {
        setRegistrationForm(prev => ({
          ...prev,
          street: data.logradouro || '',
          city: data.localidade || '',
          state: data.uf || '',
          complement: data.complemento || '',
        }));
        
        // Auto-focus next field for better mobile flow
        const numberInput = document.getElementById('number') as HTMLInputElement;
        if (numberInput) {
          setTimeout(() => numberInput.focus(), 100);
        }
      } else {
        // Show error to user
        alert('CEP não encontrado. Por favor, verifique o número e tente novamente.');
      }
    } catch (error) {
      console.error('Error looking up CEP:', error);
      alert('Não foi possível buscar o CEP. Verifique sua conexão e tente novamente.');
    }
  };
  
  // Handle form submission and proceed to checkout
  const handleRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegistrationLoading(true);
    
    try {
      // Basic form validation
      if (!registrationForm.fullName.trim()) {
        throw new Error('Por favor, informe seu nome completo');
      }
      if (!registrationForm.phone.trim()) {
        throw new Error('Por favor, informe um número de telefone');
      }
      
      // Here you would typically send the registration data to your backend
      console.log('Registration data:', registrationForm);
      
      // Save client data for future use
      setClientName(registrationForm.fullName);
      setClientPhone(registrationForm.phone);
      
      // Proceed to checkout with the form data
      await handleCheckout(registrationForm);
      
      // Close modal after successful submission
      setShowRegistrationModal(false);
    } catch (error: any) {
      console.error('Registration error:', error);
      alert(error.message || 'Ocorreu um erro ao processar seu cadastro. Por favor, tente novamente.');
    } finally {
      setRegistrationLoading(false);
    }
  };

  // WhatsApp checkout with registration info
  const handleCheckout = (formData: RegistrationForm) => {
    if (!cartItems.length) return;
    
    const { phone, fullName, street, number: addressNumber, complement, city, state, cep } = formData;
    
    if (!phone) {
      alert('Por favor, informe um número de telefone.');
      return;
    }
    
    // Format address
    const address = [street, addressNumber, complement, `${city}/${state}`, cep]
      .filter(Boolean)
      .join(', ');
    
    // Build order message
    let message = `*NOVO PEDIDO*\n\n`;
    message += `*Cliente:* ${fullName || 'Não informado'}\n`;
    message += `*Telefone:* ${phone}\n`;
    message += `*Endereço:* ${address || 'Não informado'}\n\n`;
    message += `*Itens do Pedido:*\n`;
    message += cartItems.map(item => 
      `➤ ${item.qty}x ${item.name} - R$ ${(item.price * item.qty).toFixed(2)}`
    ).join('\n');
    message += `\n\n*Total: R$ ${cartTotal.toFixed(2)}*`;
    message += `\n\nObrigado pelo seu pedido!`;

    // Encode message for WhatsApp URL
    const whatsappUrl = `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
    
    // Open WhatsApp and clear cart
    window.open(whatsappUrl, '_blank');
    setCart({});
    setShowRegistrationModal(false);
  };

  // Always show registration modal when checkout is clicked
  const handleCheckoutClick = () => {
    setShowRegistrationModal(true);
  };

  return (
    <div className="relative z-10 flex flex-col min-h-screen w-full">
      <main className="flex-1 flex flex-col items-center px-4 py-10 w-full max-w-3xl mx-auto">
        <div className={`w-full max-w-2xl shadow-lg p-8 transition-colors duration-300 rounded-lg ${themeClasses}`}>
          {loading ? (
            <div className="text-center py-8">Carregando catálogo...</div>
          ) : error ? (
            <div className="text-red-500 text-center py-8">{error}</div>
          ) : products.length === 0 ? (
            <div className="text-center py-8">Nenhum produto disponível.</div>
          ) : (
            <div className="flex flex-col gap-6 mt-6">
              {clientPhone && (
                <div className="text-center text-green-500 font-medium mb-4">
                  WhatsApp: {clientPhone}
                </div>
              )}
              <ModuleCard
                title={clientName ? `${clientName} - Catálogo de Produtos` : 'Catálogo de Produtos'}
              >
                <div className="flex flex-col gap-6">
                  {products.map(product => (
                    <div
                      key={product.id}
                      className="bg-[var(--color-card-bg)] rounded-xl shadow-md p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border border-[var(--color-input-border)] hover:shadow-lg transition-all duration-200"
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
                          className={`w-10 h-10 rounded-lg border ${buttonClasses} text-2xl font-bold flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition-colors`}
                          aria-label="Remover"
                        >-</button>
                        <span className="w-8 text-center text-lg font-mono">{cart[product.id] || 0}</span>
                        <button
                          onClick={() => addToCart(product.id)}
                          className={`w-10 h-10 rounded-lg border ${buttonClasses} text-2xl font-bold flex items-center justify-center transition-colors`}
                          aria-label="Adicionar"
                        >+</button>
                      </div>
                    </div>
                  ))}
                </div>
              </ModuleCard>
              
              {/* Cart Summary */}
              {cartItems.length > 0 && (
                <div className="mt-8 border-t border-gray-200 dark:border-gray-700 pt-6">
                  <h3 className="text-lg font-medium mb-4">Resumo do Pedido</h3>
                  <div className="space-y-4">
                    {cartItems.map(item => (
                      <div key={item.id} className="flex justify-between">
                        <div>
                          <p className="font-medium">{item.name}</p>
                          <p className="text-sm text-gray-500">
                            {item.qty} x {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.price)}
                          </p>
                        </div>
                        <p className="font-medium">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.price * item.qty)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 border-t border-gray-200 dark:border-gray-700 pt-4">
                    <div className="flex justify-between text-lg font-bold">
                      <p>Total</p>
                      <p>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cartTotal)}</p>
                    </div>

                    <button
                      onClick={handleCheckoutClick}
                      className={`mt-6 w-full ${buttonClasses} py-2 px-4 rounded-md font-medium transition-colors`}
                    >
                      {clientPhone ? 'Finalizar Pedido' : 'Cadastrar e Finalizar'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Registration Modal - Enhanced for Mobile */}
      {showRegistrationModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center z-50 p-0 sm:p-4 overflow-y-auto"
          style={{
            WebkitOverflowScrolling: 'touch', // Smooth scrolling on iOS
            touchAction: 'manipulation', // Better touch handling
          }}
        >
          <div 
            className="bg-white dark:bg-gray-800 shadow-xl w-full h-full sm:h-auto sm:max-h-[90vh] sm:rounded-lg flex flex-col"
            style={{
              maxWidth: '100%',
              margin: 'auto',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div className="sticky top-0 bg-white dark:bg-gray-800 p-4 border-b border-gray-200 dark:border-gray-700 z-10">
              <div className="flex justify-between items-center">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">Cadastro para Pedido</h2>
                <button
                  onClick={() => setShowRegistrationModal(false)}
                  className="p-2 -mr-2 text-gray-400 hover:text-gray-500 dark:text-gray-400 dark:hover:text-gray-300"
                  aria-label="Fechar"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <form onSubmit={handleRegistration} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="fullName">Nome Completo *</Label>
                    <Input
                      id="fullName"
                      name="fullName"
                      value={registrationForm.fullName}
                      onChange={handleRegistrationChange}
                      required
                      placeholder="Seu nome completo"
                    />
                  </div>

                  <div>
                    <Label htmlFor="businessName">Nome do Estabelecimento</Label>
                    <Input
                      id="businessName"
                      name="businessName"
                      value={registrationForm.businessName}
                      onChange={handleRegistrationChange}
                      placeholder="Nome do seu estabelecimento"
                    />
                  </div>

                  <div>
                    <Label htmlFor="email">E-mail *</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={registrationForm.email}
                      onChange={handleRegistrationChange}
                      required
                      placeholder="Seu e-mail"
                    />
                  </div>

                  <div>
                    <Label htmlFor="cpf">CPF *</Label>
                    <Input
                      id="cpf"
                      name="cpf"
                      value={registrationForm.cpf}
                      onChange={handleRegistrationChange}
                      required
                      placeholder="Seu CPF"
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone">Telefone *</Label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={registrationForm.phone}
                      onChange={handleRegistrationChange}
                      required
                      placeholder="Seu telefone"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <h3 className="font-medium mb-3">Endereço</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-1">
                        <Label htmlFor="cep">CEP *</Label>
                        <div className="flex space-x-2">
                          <Input
                            id="cep"
                            name="cep"
                            value={registrationForm.cep}
                            onChange={handleRegistrationChange}
                            onBlur={handleCepLookup}
                            placeholder="00000-000"
                            required
                          />
                          <Button
                            type="button"
                            onClick={handleCepLookup}
                            variant="outline"
                            className="whitespace-nowrap"
                          >
                            Buscar CEP
                          </Button>
                        </div>
                      </div>

                      <div className="md:col-span-2">
                        <Label htmlFor="street">Rua *</Label>
                        <Input
                          id="street"
                          name="street"
                          value={registrationForm.street}
                          onChange={handleRegistrationChange}
                          required
                          placeholder="Rua"
                        />
                      </div>

                      <div>
                        <Label htmlFor="number">Número *</Label>
                        <Input
                          id="number"
                          name="number"
                          value={registrationForm.number}
                          onChange={handleRegistrationChange}
                          required
                          placeholder="Número"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <Label htmlFor="complement">Complemento</Label>
                        <Input
                          id="complement"
                          name="complement"
                          value={registrationForm.complement}
                          onChange={handleRegistrationChange}
                          placeholder="Complemento"
                        />
                      </div>

                      <div>
                        <Label htmlFor="city">Cidade *</Label>
                        <Input
                          id="city"
                          name="city"
                          value={registrationForm.city}
                          onChange={handleRegistrationChange}
                          required
                          placeholder="Cidade"
                        />
                      </div>

                      <div>
                        <Label htmlFor="state">Estado *</Label>
                        <Input
                          id="state"
                          name="state"
                          value={registrationForm.state}
                          onChange={handleRegistrationChange}
                          required
                          placeholder="Estado"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4 mt-4 border-t border-gray-200 dark:border-gray-700">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowRegistrationModal(false)}
                    className="ml-2"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={registrationLoading}
                    className="ml-2"
                  >
                    {registrationLoading ? 'Enviando...' : 'Confirmar Pedido'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PublicCatalogModule;