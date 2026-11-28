"use client";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/supabaseClient";
import { useRouter } from "next/navigation";
import { useDarkMode } from "@/providers/AppProviders";
import { Button } from "@ecosystem/design-system/components";
import { PageLayout } from "@ecosystem/design-system/components";

type Client = {
  id: string;
  email: string;
  business_name: string;
  created_at: string;
  seller_email?: string;
};

export default function ManageClientsAdminPage() {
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
  // Add state for delete modal and logic
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [showModuleModal, setShowModuleModal] = useState(false);
  const [moduleModalClient, setModuleModalClient] = useState<Client | null>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [clientModuleStates, setClientModuleStates] = useState<Record<string, boolean>>({});
  const [modulesLoading, setModulesLoading] = useState(false);
  const [modulesError, setModulesError] = useState<string | null>(null);

  const { darkMode, setDarkMode } = useDarkMode();
  const router = useRouter();

  const fetchClients = async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from("clients")
      .select(`
        id,
        business_name,
        created_at,
        users(email),
        seller_id,
        sellers (
          id,
          users (
            email
          )
        )
      `);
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
        seller_email: c.sellers?.users?.email || "",
      }))
    );
    setLoading(false);
  };

  useEffect(() => {
    fetchClients();
  }, []);

  // Proper Brazilian CPF validation function
  const validateCPF = (cpf: string): boolean => {
    const cleanCPF = cpf.replace(/\D/g, '');
    if (cleanCPF.length !== 11) return false;
    if (/^(\d)\1{10}$/.test(cleanCPF)) return false;
    let sum = 0;
    let remainder;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (10 - i);
    }
    remainder = sum % 11;
    const firstDigit = remainder < 2 ? 0 : 11 - remainder;
    if (parseInt(cleanCPF.charAt(9)) !== firstDigit) return false;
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
    if (!newClient.email || !newClient.fullName || !newClient.password || !newClient.phone || !newClient.cpf || !newClient.businessName) {
      setAddError("Please fill in all required fields");
      setAddLoading(false);
      return;
    }
    if (!validateCPF(newClient.cpf)) {
      setAddError("Invalid CPF format");
      setAddLoading(false);
      return;
    }
    setClientDataComplete(true);
    setShowAddModal(false);
    setShowAddressModal(true);
    setAddLoading(false);
  };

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

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    setAddError(null);
    setAddSuccess(null);
    if (!newAddress.cep || !newAddress.street || !newAddress.city || !newAddress.state || !newAddress.number) {
      setAddError("Please fill in all required address fields");
      setAddLoading(false);
      return;
    }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setAddError("User not authenticated");
        setAddLoading(false);
        return;
      }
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

  const handleDeleteClient = async () => {
    if (!clientToDelete) return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      // 1. Delete from clients table (this will cascade if set up)
      const { error: clientsError } = await supabase
        .from("clients")
        .delete()
        .eq("id", clientToDelete.id);
      if (clientsError) {
        setDeleteError(clientsError.message);
        setDeleteLoading(false);
        return;
      }
      // 2. Delete from Supabase Auth via secure API route
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/delete-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ userId: clientToDelete.id }),
      });
      const result = await res.json();
      if (!res.ok) {
        console.warn("Could not delete from Auth (server):", result.error);
      }
      setDeleteLoading(false);
      setShowDeleteModal(false);
      setClientToDelete(null);
      fetchClients();
    } catch (error) {
      setDeleteError("Failed to delete client");
      setDeleteLoading(false);
    }
  };
  const confirmDelete = (client: Client) => {
    setClientToDelete(client);
    setShowDeleteModal(true);
    setDeleteError(null);
  };

  const openModuleModal = useCallback(async (client: Client) => {
    setModuleModalClient(client);
    setShowModuleModal(true);
    setModulesLoading(true);
    setModulesError(null);
    try {
      // Fetch all modules
      const { data: allModules, error: modulesErr } = await supabase.from('modules').select('id, name, description');
      if (modulesErr) throw new Error(modulesErr.message);
      // Fetch client_modules for this client
      const { data: clientModules, error: clientModulesErr } = await supabase.from('client_modules').select('module_id, enabled').eq('client_id', client.id);
      if (clientModulesErr) throw new Error(clientModulesErr.message);
      // Build state map
      const stateMap: Record<string, boolean> = {};
      (allModules || []).forEach((mod: any) => {
        const found = (clientModules || []).find((cm: any) => cm.module_id === mod.id);
        stateMap[mod.id] = found ? !!found.enabled : false;
      });
      setModules(allModules || []);
      setClientModuleStates(stateMap);
    } catch (err: any) {
      setModulesError(err.message || 'Failed to load modules');
    }
    setModulesLoading(false);
  }, []);

  const closeModuleModal = () => {
    setShowModuleModal(false);
    setModuleModalClient(null);
    setModules([]);
    setClientModuleStates({});
    setModulesError(null);
  };

  const handleModuleToggle = async (moduleId: string, enabled: boolean) => {
    if (!moduleModalClient) return;
    setClientModuleStates((prev) => ({ ...prev, [moduleId]: enabled }));
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const resp = await fetch('/api/enable-modules', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ clientId: moduleModalClient.id, moduleId, enabled }),
      });
      if (!resp.ok) {
        const result = await resp.json();
        throw new Error(result.error || 'Failed to update module');
      }
    } catch (err: any) {
      setModulesError(err.message || 'Failed to update module');
      setClientModuleStates((prev) => ({ ...prev, [moduleId]: !enabled })); // revert
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  function themed(light: any, dark: any) {
    return darkMode ? dark : light;
  }

  return (
    <PageLayout darkMode={darkMode}>
      <div className="relative z-10 flex flex-col min-h-screen w-full">
        {/* Top Bar (copied from managesellers) */}
        <header
          className="w-full flex items-center justify-between flex-wrap gap-y-2 px-4 sm:px-6 py-4 shadow-md z-10"
          style={{
            background: themed('rgba(255,255,255,0.8)', 'rgba(10,10,10,0.95)'),
            borderBottom: themed('1px solid #e5e7eb', '1px solid #374151'),
            backdropFilter: 'blur(8px)',
          }}
        >
          <div className="flex items-center gap-2 select-none cursor-pointer" onClick={() => router.push("/admin")}> 
            <span className="text-2xl">🧩</span>
            <span className="font-bold text-lg tracking-tight text-blue-600 dark:text-blue-400">Modular Platform</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 flex-wrap justify-end">
            <Button
              type="button"
              aria-label="Toggle dark mode"
              className="text-2xl focus:outline-none transition-transform duration-300 hover:rotate-12 !w-auto !py-0 !px-0 !rounded-none !shadow-none !border-0 bg-transparent hover:bg-transparent"
              onClick={() => setDarkMode((d: boolean) => !d)}
            >
              <span className="inline-block transition-transform duration-300">
                {darkMode ? "🌙" : "☀️"}
              </span>
            </Button>
            <span className="hidden sm:inline text-sm font-medium opacity-80">Admin</span>
            <Button
              onClick={handleLogout}
              className="ml-2"
            >
              Logout
            </Button>
          </div>
        </header>
        {/* Main Content */}
        <main className="flex-1 flex flex-col items-center px-4 py-10 w-full max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-6 text-center">Manage Clients</h1>
          <div className="flex justify-between items-center w-full mb-6">
            <Button
              className="px-4 py-2"
              onClick={() => setShowAddModal(true)}
            >Add Client</Button>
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
                    <th className="text-left px-4 py-2">Added By</th>
                    <th className="text-left px-4 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client) => (
                    <tr key={client.id} style={{ background: themed('#fff', '#18181b') }}>
                      <td className="px-4 py-2 rounded-l-lg">{client.email}</td>
                      <td className="px-4 py-2">{client.business_name}</td>
                      <td className="px-4 py-2">{new Date(client.created_at).toLocaleDateString()}</td>
                      <td className="px-4 py-2">{client.seller_email || "Admin"}</td>
                      <td className="px-4 py-2 rounded-r-lg flex gap-2">
                        <Button className="px-3 py-1 text-sm" onClick={() => {/* TODO: handleEditClient(client) */}}>Edit</Button>
                        <Button className="px-3 py-1 text-sm" onClick={() => openModuleModal(client)}>Modules</Button>
                        <Button className="px-3 py-1 text-sm" onClick={() => confirmDelete(client)}>Remove</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {/* Add Client Modal */}
          {showAddModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div className={
                `rounded-xl p-8 shadow-2xl w-full max-w-md transition-colors duration-300 bg-[var(--color-login-input-bg)] border border-[var(--color-login-input-border)] text-[var(--color-login-input-text)]`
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
                    <Button
                      type="button"
                      className="flex-1"
                      onClick={() => { setShowAddModal(false); setNewClient({ email: "", fullName: "", businessName: "", password: "", phone: "", cpf: "" }); }}
                      disabled={addLoading}
                    >Cancel</Button>
                    <Button
                      type="submit"
                      className="flex-1"
                      disabled={addLoading}
                    >{addLoading ? "Processing..." : "Add Address"}</Button>
                  </div>
                </form>
              </div>
            </div>
          )}
          {/* Add Address Modal */}
          {showAddressModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div className={
                `rounded-xl p-8 shadow-2xl w-full max-w-md transition-colors duration-300 bg-[var(--color-login-input-bg)] border border-[var(--color-login-input-border)] text-[var(--color-login-input-text)]`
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
                    <Button
                      type="button"
                      className="flex-1"
                      onClick={() => { setShowAddressModal(false); setNewAddress({ cep: "", street: "", city: "", state: "", zipCode: "", number: "", complement: "" }); }}
                      disabled={addLoading}
                    >Cancel</Button>
                    <Button
                      type="submit"
                      className="flex-1"
                      disabled={addLoading}
                    >{addLoading ? "Adding..." : "Complete Registration"}</Button>
                  </div>
                </form>
              </div>
            </div>
          )}
          {/* Delete Confirmation Modal */}
          {showDeleteModal && clientToDelete && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div className={
                `rounded-xl p-8 shadow-2xl w-full max-w-md transition-colors duration-300 bg-[var(--color-login-input-bg)] border border-[var(--color-login-input-border)] text-[var(--color-login-input-text)]`
              }>
                <h2 className="text-xl font-bold mb-4 text-red-500">Delete Client</h2>
                <p className="mb-4">
                  Are you sure you want to delete <strong>{clientToDelete.email}</strong>? 
                  This action cannot be undone and will remove all associated data.
                </p>
                {deleteError && <div className="text-red-500 text-sm mb-4">{deleteError}</div>}
                <div className="flex gap-2">
                  <Button
                    type="button"
                    className="flex-1"
                    onClick={() => { setShowDeleteModal(false); setClientToDelete(null); }}
                    disabled={deleteLoading}
                  >Cancel</Button>
                  <Button
                    type="button"
                    className="flex-1"
                    onClick={handleDeleteClient}
                    disabled={deleteLoading}
                  >{deleteLoading ? "Deleting..." : "Delete Client"}</Button>
                </div>
              </div>
            </div>
          )}
          {/* Module Management Modal */}
          {showModuleModal && moduleModalClient && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div className={`rounded-xl p-8 shadow-2xl w-full max-w-md transition-colors duration-300 bg-[var(--color-login-input-bg)] border border-[var(--color-login-input-border)] text-[var(--color-login-input-text)]`}>
                <h2 className="text-xl font-bold mb-4">Manage Modules for {moduleModalClient.email}</h2>
                {modulesLoading ? (
                  <div>Loading modules...</div>
                ) : modulesError ? (
                  <div className="text-red-500 mb-4">{modulesError}</div>
                ) : (
                  <form className="flex flex-col gap-4">
                    {modules.map((mod) => (
                      <label key={mod.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={!!clientModuleStates[mod.id]}
                          onChange={e => handleModuleToggle(mod.id, e.target.checked)}
                        />
                        <span className="font-medium">{mod.name}</span>
                        <span className="text-xs opacity-70">{mod.description}</span>
                      </label>
                    ))}
                  </form>
                )}
                <div className="flex gap-2 mt-6">
                  <Button
                    type="button"
                    className="flex-1"
                    onClick={closeModuleModal}
                  >Close</Button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </PageLayout>
  );
} 