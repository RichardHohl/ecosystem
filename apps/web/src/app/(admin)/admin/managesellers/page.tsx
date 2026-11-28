// This is the main route file for /admin/managesellers
"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/supabaseClient";
import { useRouter } from "next/navigation";
import { useDarkMode } from "@/providers/AppProviders";
import { PageLayout, Button } from "@ecosystem/design-system/components";

export default function ManageSellersPage() {
  const [sellers, setSellers] = useState<any[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSeller, setNewSeller] = useState({
    email: "",
    fullName: "",
    password: "",
    phone: "",
    cpf: "",
    commissionRate: 0.1,
  });
  const [loading, setLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState<string | null>(null);
  const router = useRouter();
  const { darkMode, setDarkMode } = useDarkMode();

  useEffect(() => {
    fetchSellers();
  }, []);

  async function fetchSellers() {
    setLoading(true);
    const { data, error } = await supabase.from("sellers").select("*");
    if (!error) setSellers(data || []);
    setLoading(false);
  }

  async function addSeller(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setAddError(null);
    setAddSuccess(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch("/api/create-seller", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify(newSeller),
      });
      const result = await response.json();
      if (!response.ok) {
        setAddError(result.error || "Failed to create seller");
        setLoading(false);
        return;
      }
      setAddSuccess("Seller created successfully!");
      setShowAddModal(false);
      setNewSeller({ email: "", fullName: "", password: "", phone: "", cpf: "", commissionRate: 0.1 });
      fetchSellers();
    } catch (err) {
      setAddError("Unexpected error");
    }
    setLoading(false);
  }

  async function deleteSeller(id: string) {
    setLoading(true);
    await supabase.from("sellers").delete().eq("id", id);
    fetchSellers();
    setLoading(false);
  }

  function themed(light: any, dark: any) {
    return darkMode ? dark : light;
  }

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  return (
    <PageLayout darkMode={darkMode}>
      <div className="relative z-10 flex flex-col min-h-screen w-full">
        {/* Top Bar (copied from dashboard) */}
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
          <h1 className="text-3xl font-bold mb-6 text-center">Manage Sellers</h1>
          <div className="flex justify-end w-full mb-6">
            <Button
              style={{
                background: "var(--color-login-button-bg)",
                color: "var(--color-login-button-text)",
                border: "1px solid var(--color-login-button-border)",
                borderRadius: "var(--radius-md)",
                transition: 'background 0.2s',
              }}
              onMouseOver={e => e.currentTarget.style.background = "var(--color-login-button-hover-bg)"}
              onMouseOut={e => e.currentTarget.style.background = "var(--color-login-button-bg)"}
              onClick={() => setShowAddModal(true)}
            >Add Seller</Button>
          </div>
          <div className="overflow-x-auto w-full">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Commission Rate</th>
                <th className="px-4 py-2">Created At</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sellers.map((seller) => (
                <tr key={seller.id} style={{ background: themed('var(--color-background-light)', 'var(--color-background-dark)') }}>
                  <td className="px-4 py-2">{seller.email}</td>
                  <td className="px-4 py-2">{seller.commission_rate}%</td>
                  <td className="px-4 py-2">{new Date(seller.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-2">
                    <Button
                      style={{
                        background: 'var(--color-login-button-bg)',
                        color: 'var(--color-login-button-text)',
                        border: `1px solid ${'var(--color-login-button-border)'}`,
                        borderRadius: 'var(--radius-md)',
                        transition: 'background 0.2s',
                      }}
                      onMouseOver={e => e.currentTarget.style.background = 'var(--color-login-button-hover-bg)'
                      }
                      onMouseOut={e => e.currentTarget.style.background = 'var(--color-login-button-bg)'
                      }
                      onClick={() => deleteSeller(seller.id)}
                    >Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          {showAddModal && (
            <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50 p-4">
              {/* Purple glow behind modal */}
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '520px',
                  height: '340px',
                  zIndex: 0,
                  pointerEvents: 'none',
                  filter: 'blur(60px)',
                  background: 'radial-gradient(circle at 50% 50%, rgba(168,85,247,0.35) 0%, rgba(168,85,247,0.12) 60%, transparent 100%)',
                }}
              />
              <form
                onSubmit={addSeller}
                className="w-full max-w-md p-0"
                style={{ borderRadius: "var(--radius-xl)", boxShadow: '0 8px 32px rgba(0,0,0,0.25)', zIndex: 1, position: 'relative' }}
              >
                <div
                  style={{
                    background: "var(--color-background)",
                    border: "1px solid var(--color-border)",
                    borderTopLeftRadius: "var(--radius-xl)",
                    borderTopRightRadius: "var(--radius-xl)",
                    padding: '2rem 2rem 1.5rem 2rem',
                  }}
                >
                  <h2 className="text-2xl font-bold mb-6 text-center" style={{ color: "var(--color-foreground)" }}>Add Seller</h2>
                  <div className="flex flex-col gap-4">
                    <input
                      type="email"
                      placeholder="Email"
                      value={newSeller.email}
                      onChange={e => setNewSeller({ ...newSeller, email: e.target.value })}
                      className="w-full px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400"
                      style={{ background: "var(--color-login-input-bg)", color: "var(--color-login-input-text)", borderColor: "var(--color-login-input-border)" }}
                      required
                    />
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={newSeller.fullName}
                      onChange={e => setNewSeller({ ...newSeller, fullName: e.target.value })}
                      className="w-full px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400"
                      style={{ background: "var(--color-login-input-bg)", color: "var(--color-login-input-text)", borderColor: "var(--color-login-input-border)" }}
                      required
                    />
                    <input
                      type="password"
                      placeholder="Password"
                      value={newSeller.password}
                      onChange={e => setNewSeller({ ...newSeller, password: e.target.value })}
                      className="w-full px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400"
                      style={{ background: "var(--color-login-input-bg)", color: "var(--color-login-input-text)", borderColor: "var(--color-login-input-border)" }}
                      required
                      minLength={8}
                    />
                    <input
                      type="tel"
                      placeholder="Phone"
                      value={newSeller.phone}
                      onChange={e => setNewSeller({ ...newSeller, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400"
                      style={{ background: "var(--color-login-input-bg)", color: "var(--color-login-input-text)", borderColor: "var(--color-login-input-border)" }}
                      required
                    />
                    <input
                      type="text"
                      placeholder="CPF"
                      value={newSeller.cpf}
                      onChange={e => setNewSeller({ ...newSeller, cpf: e.target.value })}
                      className="w-full px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400"
                      style={{ background: "var(--color-login-input-bg)", color: "var(--color-login-input-text)", borderColor: "var(--color-login-input-border)" }}
                      required
                    />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Commission Rate (%)"
                      value={newSeller.commissionRate}
                      onChange={e => setNewSeller({ ...newSeller, commissionRate: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded border outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-400"
                      style={{ background: "var(--color-login-input-bg)", color: "var(--color-login-input-text)", borderColor: "var(--color-login-input-border)" }}
                      required
                    />
                    {addError && <div className="text-red-500 text-sm mb-2 text-center">{addError}</div>}
                    {addSuccess && <div className="text-green-500 text-sm mb-2 text-center">{addSuccess}</div>}
                  </div>
                </div>
                <div
                  style={{
                    background: "var(--color-background)",
                    borderBottomLeftRadius: "var(--radius-xl)",
                    borderBottomRightRadius: "var(--radius-xl)",
                    padding: '1.25rem 2rem 1.5rem 2rem',
                    borderTop: "1px solid var(--color-border)",
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '0.75rem',
                  }}
                >
                  <Button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 rounded border"
                    style={{ background: 'none', color: "var(--color-foreground)", borderColor: "var(--color-login-input-border)" }}
                  >Cancel</Button>
                  <Button
                    type="submit"
                    disabled={loading}
                    style={{
                      background: "var(--color-login-button-bg)",
                      color: "var(--color-login-button-text)",
                      border: "1px solid var(--color-login-button-border)",
                      borderRadius: "var(--radius-md)",
                      transition: 'background 0.2s',
                    }}
                    onMouseOver={e => e.currentTarget.style.background = "var(--color-login-button-hover-bg)"}
                    onMouseOut={e => e.currentTarget.style.background = "var(--color-login-button-bg)"}
                    className="px-4 py-2"
                  >{loading ? "Adding..." : "Add Seller"}</Button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>
    </PageLayout>
  );
} 