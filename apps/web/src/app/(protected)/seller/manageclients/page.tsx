"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/supabaseClient";
import { useRouter } from "next/navigation";
import { useDarkMode } from "@/providers/AppProviders";
import { Button, PageContainer } from "@ecosystem/design-system/components";

type Client = {
  id: string;
  email: string;
  business_name: string;
  created_at: string;
};

export default function ManageClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState<string | null>(null);
  const [newClient, setNewClient] = useState({ email: "", fullName: "", businessName: "", password: "", phone: "", cpf: "" });
  const [newAddress, setNewAddress] = useState({ cep: "", street: "", city: "", state: "", zipCode: "", number: "", complement: "" });
  const [cepLoading, setCepLoading] = useState(false);
  const [clientDataComplete, setClientDataComplete] = useState(false);
  
  const { darkMode } = useDarkMode();
  const router = useRouter();

  const fetchClients = async () => {
    setLoading(true);
    setError(null);
    
    // Get current seller's ID
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("User not authenticated");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("clients")
      .select("id, business_name, created_at, users(email)")
      .eq("seller_id", user.id);
      
    if (error) {
      setError("Failed to fetch clients");
      setLoading(false);
      return;
    }
    
    setClients(
      (data || []).map((c: any) => ({
        id: c.id,
        email: c.users?.email || "",
        business_name: c.business_name,
        created_at: c.created_at,
      }))
    );
    setLoading(false);
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const handleCepLookup = async (cep: string) => {
    if (cep.length !== 8) return;
    
    setCepLoading(true);
    setAddError(null);
    
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await response.json();
      
      if (data.erro) {
        setAddError("CEP não encontrado");
        setCepLoading(false);
        return;
      }
      
      setNewAddress(prev => ({
        ...prev,
        street: data.logradouro || "",
        city: data.localidade || "",
        state: data.uf || "",
        zipCode: cep
      }));
      
    } catch (error) {
      setAddError("Erro ao buscar CEP");
    }
    
    setCepLoading(false);
  };

  // Proper Brazilian CPF validation function
  const validateCPF = (cpf: string): boolean => {
    // Remove all non-digits
    const cleanCPF = cpf.replace(/\D/g, '');
    
    // Must have exactly 11 digits
    if (cleanCPF.length !== 11) return false;
    
    // Cannot be all the same digits
    if (/^(\d)\1{10}$/.test(cleanCPF)) return false;
    
    // Validate using the official Brazilian CPF algorithm
    let sum = 0;
    let remainder;
    
    // Calculate first check digit
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (10 - i);
    }
    remainder = sum % 11;
    const firstDigit = remainder < 2 ? 0 : 11 - remainder;
    
    if (parseInt(cleanCPF.charAt(9)) !== firstDigit) return false;
    
    // Calculate second check digit
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (11 - i);
    }
    remainder = sum % 11;
    const secondDigit = remainder < 2 ? 0 : 11 - remainder;
    
    if (parseInt(cleanCPF.charAt(10)) !== secondDigit) return false;
    
    return true;
  };

  const handleClientFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    setAddError(null);
    setAddSuccess(null);
    
    // Validate client data
    if (!newClient.email || !newClient.fullName || !newClient.password || !newClient.phone || !newClient.cpf || !newClient.businessName) {
      setAddError("Please fill in all required fields");
      setAddLoading(false);
      return;
    }
    
    // Validate CPF
    if (!validateCPF(newClient.cpf)) {
      setAddError("Invalid CPF format");
      setAddLoading(false);
      return;
    }
    
    // Mark client data as complete and open address modal
    setClientDataComplete(true);
    setShowAddModal(false);
    setShowAddressModal(true);
    setAddLoading(false);
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    setAddError(null);
    setAddSuccess(null);
    
    // Validate address data
    if (!newAddress.cep || !newAddress.street || !newAddress.city || !newAddress.state || !newAddress.number) {
      setAddError("Please fill in all required address fields");
      setAddLoading(false);
      return;
    }
    
    try {
      // Get current user's session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setAddError("User not authenticated");
        setAddLoading(false);
        return;
      }

      // Call the secure API route with transaction
      const response = await fetch('/api/create-client', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          email: newClient.email,
          fullName: newClient.fullName,
          password: newClient.password,
          phone: newClient.phone,
          cpf: newClient.cpf,
          businessName: newClient.businessName,
          address: {
            cep: newAddress.cep,
            street: newAddress.street,
            number: newAddress.number,
            complement: newAddress.complement || null,
            city: newAddress.city,
            state: newAddress.state,
          }
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setAddError(result.error || "Failed to create client");
        setAddLoading(false);
        return;
      }
      
      setAddSuccess("Client and address added successfully!");
      setAddLoading(false);
      setShowAddressModal(false);
      setNewClient({ email: "", fullName: "", businessName: "", password: "", phone: "", cpf: "" });
      setNewAddress({ cep: "", street: "", city: "", state: "", zipCode: "", number: "", complement: "" });
      setClientDataComplete(false);
      fetchClients();
      
    } catch (error) {
      setAddError("An unexpected error occurred");
      setAddLoading(false);
    }
  };

  return (
    <PageContainer darkMode={darkMode}>
      <main className="flex-1 flex flex-col items-center px-4 py-10 w-full max-w-4xl mx-auto">
        <div className="flex justify-between items-center w-full mb-6">
          <h1 className="text-2xl font-bold">Manage Clients</h1>
          <button
            style={{
              background: "var(--color-login-button-bg)",
              color: "var(--color-login-button-text)",
              border: "1px solid var(--color-login-button-border)",
              borderRadius: "var(--radius-md)",
              transition: 'background 0.2s',
            }}
            onMouseOver={e => e.currentTarget.style.background = "var(--color-login-button-hover-bg)"}
            onMouseOut={e => e.currentTarget.style.background = "var(--color-login-button-bg)"}
            onFocus={e => e.currentTarget.style.background = "var(--color-login-button-hover-bg)"}
            onBlur={e => e.currentTarget.style.background = "var(--color-login-button-bg)"}
            className="px-4 py-2 font-semibold"
            onClick={() => setShowAddModal(true)}
          >Add Client</button>
        </div>
        {loading ? (
          <div className="py-10 text-center text-lg">Loading clients...</div>
        ) : error ? (
          <div className="text-red-500 mb-4">{error}</div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="min-w-full border-separate border-spacing-y-2">
              <thead>
                <tr>
                  <th className="text-left px-4 py-2">Email</th>
                  <th className="text-left px-4 py-2">Business Name</th>
                  <th className="text-left px-4 py-2">Created At</th>
                  <th className="text-left px-4 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => (
                  <tr key={client.id} style={{ background: darkMode ? "var(--color-background-dark)" : "var(--color-background-light)" }}>
                    <td className="px-4 py-2 rounded-l-lg">{client.email}</td>
                    <td className="px-4 py-2">{client.business_name}</td>
                    <td className="px-4 py-2">{new Date(client.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-2 rounded-r-lg flex gap-2">
                      {/* Removed Edit and Delete buttons */}
                      <button
                        style={{
                          background: "var(--color-login-button-bg)",
                          color: "var(--color-login-button-text)",
                          border: `1px solid var(--color-login-button-border)`,
                          borderRadius: "var(--radius-md)",
                          transition: 'background 0.2s',
                        }}
                        onMouseOver={e => e.currentTarget.style.background = "var(--color-login-button-hover-bg)"}
                        onMouseOut={e => e.currentTarget.style.background = "var(--color-login-button-bg)"}
                        onFocus={e => e.currentTarget.style.background = "var(--color-login-button-hover-bg)"}
                        onBlur={e => e.currentTarget.style.background = "var(--color-login-button-bg)"}
                        className={"px-3 py-1 text-sm font-semibold"}
                        onClick={() => router.push(`/seller/edit-catalog?client=${client.id}`)}
                      >
                        Edit Cat
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        
        {/* Add Client Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className={
              "rounded-xl p-8 shadow-2xl w-full max-w-md transition-colors duration-300 bg-[var(--color-login-input-bg)] border border-[var(--color-login-input-border)] text-[var(--color-login-input-text)]"
            }>
              <h2 className="text-xl font-bold mb-4">Add Client</h2>
              <form onSubmit={handleClientFormSubmit} className="flex flex-col gap-4">
                <input
                  type="email"
                  className="px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400 bg-[var(--color-login-input-bg)] border-[var(--color-login-input-border)] text-[var(--color-login-input-text)] placeholder-[var(--color-login-input-placeholder)]"
                  placeholder="Email"
                  value={newClient.email}
                  onChange={e => setNewClient(s => ({ ...s, email: e.target.value }))}
                  required
                />
                <input
                  type="text"
                  className="px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400 bg-[var(--color-login-input-bg)] border-[var(--color-login-input-border)] text-[var(--color-login-input-text)] placeholder-[var(--color-login-input-placeholder)]"
                  placeholder="Full Name"
                  value={newClient.fullName}
                  onChange={e => setNewClient(s => ({ ...s, fullName: e.target.value }))}
                  required
                />
                <input
                  type="text"
                  className="px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400 bg-[var(--color-login-input-bg)] border-[var(--color-login-input-border)] text-[var(--color-login-input-text)] placeholder-[var(--color-login-input-placeholder)]"
                  placeholder="Business Name"
                  value={newClient.businessName}
                  onChange={e => setNewClient(s => ({ ...s, businessName: e.target.value }))}
                  required
                />
                <input
                  type="password"
                  className="px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400 bg-[var(--color-login-input-bg)] border-[var(--color-login-input-border)] text-[var(--color-login-input-text)] placeholder-[var(--color-login-input-placeholder)]"
                  placeholder="Password"
                  value={newClient.password}
                  onChange={e => setNewClient(s => ({ ...s, password: e.target.value }))}
                  required
                  minLength={8}
                />
                <input
                  type="tel"
                  maxLength={11}
                  className="px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400 bg-[var(--color-login-input-bg)] border-[var(--color-login-input-border)] text-[var(--color-login-input-text)] placeholder-[var(--color-login-input-placeholder)]"
                  placeholder="DDD + Telefone"
                  value={newClient.phone}
                  onChange={e => {
                    const phone = e.target.value.replace(/\D/g, '');
                    setNewClient(s => ({ ...s, phone }));
                  }}
                  pattern="[0-9]{11}"
                  required
                />
                <input
                  type="text"
                  maxLength={14}
                  className="px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400 bg-[var(--color-login-input-bg)] border-[var(--color-login-input-border)] text-[var(--color-login-input-text)] placeholder-[var(--color-login-input-placeholder)]"
                  placeholder="CPF"
                  value={newClient.cpf}
                  onChange={e => {
                    let cpf = e.target.value.replace(/\D/g, '');
                    if (cpf.length <= 11) {
                      cpf = cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
                      cpf = cpf.replace(/(\d{3})(\d{3})(\d{3})/, '$1.$2.$3');
                      cpf = cpf.replace(/(\d{3})(\d{3})/, '$1.$2');
                      setNewClient(s => ({ ...s, cpf }));
                    }
                  }}
                  required
                />
                {addError && <div className="text-red-500 text-sm">{addError}</div>}
                {addSuccess && (
                  <div className="text-green-500 text-sm flex flex-col gap-1">
                    {addSuccess}
                  </div>
                )}
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    className="flex-1 py-2 rounded bg-gray-400 text-white hover:bg-gray-500 transition"
                    onClick={() => { setShowAddModal(false); setNewClient({ email: "", fullName: "", businessName: "", password: "", phone: "", cpf: "" }); }}
                    disabled={addLoading}
                  >Cancel</button>
                  <button
                    type="submit"
                    className="flex-1 py-2 rounded bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
                    disabled={addLoading}
                  >{addLoading ? "Processing..." : "Add Address"}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Add Address Modal */}
        {showAddressModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className={
              "rounded-xl p-8 shadow-2xl w-full max-w-md transition-colors duration-300 bg-[var(--color-login-input-bg)] border border-[var(--color-login-input-border)] text-[var(--color-login-input-text)]"
            }>
              <h2 className="text-xl font-bold mb-4">Add Address</h2>
              <form onSubmit={handleAddAddress} className="flex flex-col gap-4">
                <div className="relative">
                  <input
                    type="text"
                    maxLength={8}
                    className="px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400 w-full bg-[var(--color-login-input-bg)] border-[var(--color-login-input-border)] text-[var(--color-login-input-text)] placeholder-[var(--color-login-input-placeholder)]"
                    placeholder="CEP (digite apenas números)"
                    value={newAddress.cep}
                    onChange={e => {
                      const cep = e.target.value.replace(/\D/g, '');
                      setNewAddress(s => ({ ...s, cep }));
                      if (cep.length === 8) {
                        handleCepLookup(cep);
                      }
                    }}
                    required
                  />
                  {cepLoading && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                    </div>
                  )}
                </div>
                <input
                  type="text"
                  className="px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400 bg-[var(--color-login-input-bg)] border-[var(--color-login-input-border)] text-[var(--color-login-input-text)] placeholder-[var(--color-login-input-placeholder)]"
                  placeholder="Endereço"
                  value={newAddress.street}
                  onChange={e => setNewAddress(s => ({ ...s, street: e.target.value }))}
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    className="px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400 bg-[var(--color-login-input-bg)] border-[var(--color-login-input-border)] text-[var(--color-login-input-text)] placeholder-[var(--color-login-input-placeholder)]"
                    placeholder="Número"
                    value={newAddress.number}
                    onChange={e => setNewAddress(s => ({ ...s, number: e.target.value }))}
                    required
                  />
                  <input
                    type="text"
                    className="px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400 bg-[var(--color-login-input-bg)] border-[var(--color-login-input-border)] text-[var(--color-login-input-text)] placeholder-[var(--color-login-input-placeholder)]"
                    placeholder="Complemento (opcional)"
                    value={newAddress.complement}
                    onChange={e => setNewAddress(s => ({ ...s, complement: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    className="px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400 bg-[var(--color-login-input-bg)] border-[var(--color-login-input-border)] text-[var(--color-login-input-text)] placeholder-[var(--color-login-input-placeholder)]"
                    placeholder="Cidade"
                    value={newAddress.city}
                    onChange={e => setNewAddress(s => ({ ...s, city: e.target.value }))}
                    required
                  />
                  <input
                    type="text"
                    className="px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400 bg-[var(--color-login-input-bg)] border-[var(--color-login-input-border)] text-[var(--color-login-input-text)] placeholder-[var(--color-login-input-placeholder)]"
                    placeholder="Estado"
                    value={newAddress.state}
                    onChange={e => setNewAddress(s => ({ ...s, state: e.target.value }))}
                    required
                  />
                </div>
                {addError && <div className="text-red-500 text-sm">{addError}</div>}
                {addSuccess && (
                  <div className="text-green-500 text-sm flex flex-col gap-1">
                    {addSuccess}
                  </div>
                )}
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    className="flex-1 py-2 rounded bg-gray-400 text-white hover:bg-gray-500 transition"
                    onClick={() => { setShowAddressModal(false); setNewAddress({ cep: "", street: "", city: "", state: "", zipCode: "", number: "", complement: "" }); }}
                    disabled={addLoading}
                  >Cancel</button>
                  <button
                    type="submit"
                    className="flex-1 py-2 rounded bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
                    disabled={addLoading}
                  >{addLoading ? "Adding..." : "Complete Registration"}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </PageContainer>
  );
} 