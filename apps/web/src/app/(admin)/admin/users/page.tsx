"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/supabaseClient";
import { useDarkMode } from "@/providers/AppProviders";
import { PageLayout } from "@ecosystem/design-system/components";

const ALL_ROLES = ["admin", "seller", "client", "customer"];

interface ModuleInfo {
  id: string;
  name: string;
  enabled: boolean;
}

interface AdminUser {
  id: string;
  email: string;
  created_at: string;
  email_confirmed: boolean;
  profile: { full_name?: string; phone?: string; cpf?: string; email?: string } | null;
  client: { id: string; business_name?: string } | null;
  seller: { id: string; commission_rate?: number } | null;
  address: {
    cep?: string;
    street?: string;
    number?: string;
    complement?: string;
    city?: string;
    state?: string;
  } | null;
  roles: { id: string; name: string }[];
  modules: ModuleInfo[];
}

interface EditDraft {
  email: string;
  fullName: string;
  phone: string;
  cpf: string;
  businessName: string;
  commissionRate: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  city: string;
  state: string;
}

interface ModuleDef {
  id: string;
  name: string;
  description?: string;
}

export default function AdminUsersPage() {
  const router = useRouter();
  const { darkMode } = useDarkMode();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [modules, setModules] = useState<ModuleDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newUser, setNewUser] = useState({
    email: "",
    password: "",
    fullName: "",
    phone: "",
    cpf: "",
    businessName: "",
    commissionRate: 0.1,
  });
  const [newUserRoles, setNewUserRoles] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [expandedUser, setExpandedUser] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [resetPasswords, setResetPasswords] = useState<Record<string, string>>({});
  const [resetFeedback, setResetFeedback] = useState<Record<string, { ok: boolean; msg: string }>>({});
  const [editDrafts, setEditDrafts] = useState<Record<string, EditDraft>>({});
  const [editFeedback, setEditFeedback] = useState<Record<string, { ok: boolean; msg: string }>>({});

  const authHeaders = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session?.access_token}`,
    };
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Verifica se o usuário logado é admin
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login");
        return;
      }
      const { data: roleRows } = await supabase
        .from("user_roles")
        .select("roles(name)")
        .eq("user_id", user.id);
      const roleNames = (roleRows || [])
        .map((r: any) => (Array.isArray(r.roles) ? r.roles[0]?.name : r.roles?.name))
        .filter(Boolean);
      if (!roleNames.includes("admin")) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      setIsAdmin(true);

      const headers = await authHeaders();
      const [usersRes, modulesRes] = await Promise.all([
        fetch("/api/admin/users", { headers }),
        supabase.from("modules").select("id, name, description"),
      ]);

      if (!usersRes.ok) {
        const result = await usersRes.json();
        throw new Error(result.error || "Failed to load users");
      }
      const { users } = await usersRes.json();
      setUsers(users);
      if (modulesRes.data) setModules(modulesRes.data);
    } catch (err: any) {
      setError(err.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [authHeaders, router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const moduleStateFor = (u: AdminUser, moduleId: string): boolean => {
    const found = u.modules.find(m => m.id === moduleId);
    return found ? found.enabled : false;
  };

  const handleRoleToggle = async (target: AdminUser, roleName: string, checked: boolean) => {
    const current = target.roles.map(r => r.name);
    const next = checked
      ? [...new Set([...current, roleName])]
      : current.filter(r => r !== roleName);
    if (next.length === 0) return;

    setActionLoading(`roles-${target.id}`);
    try {
      const headers = await authHeaders();
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers,
        body: JSON.stringify({ userId: target.id, roleNames: next }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to update roles");
      setUsers(prev => prev.map(u =>
        u.id === target.id
          ? { ...u, roles: next.map(name => ({ id: "", name })) }
          : u
      ));
    } catch (err: any) {
      alert(err.message || "Failed to update roles");
    } finally {
      setActionLoading(null);
    }
  };

  const handleModuleToggle = async (target: AdminUser, moduleId: string, enabled: boolean) => {
    setActionLoading(`module-${target.id}-${moduleId}`);
    // Atualização otimista
    setUsers(prev => prev.map(u => {
      if (u.id !== target.id) return u;
      const existing = u.modules.find(m => m.id === moduleId);
      const name = modules.find(m => m.id === moduleId)?.name || "";
      const modulesNext = existing
        ? u.modules.map(m => m.id === moduleId ? { ...m, enabled } : m)
        : [...u.modules, { id: moduleId, name, enabled }];
      return { ...u, modules: modulesNext };
    }));
    try {
      const headers = await authHeaders();
      const res = await fetch("/api/enable-modules", {
        method: "PATCH",
        headers,
        body: JSON.stringify({ clientId: target.id, moduleId, enabled }),
      });
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || "Failed to update module");
      }
    } catch (err: any) {
      alert(err.message || "Failed to update module");
      fetchData();
    } finally {
      setActionLoading(null);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const headers = await authHeaders();
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...newUser,
          roleNames: newUserRoles,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to create user");
      setShowAddModal(false);
      setNewUser({ email: "", password: "", fullName: "", phone: "", cpf: "", businessName: "", commissionRate: 0.1 });
      setNewUserRoles([]);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || "Failed to create user");
    } finally {
      setSaving(false);
    }
  };

  const generatePassword = () => {
    const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789!@#";
    let pwd = "";
    const arr = new Uint32Array(12);
    crypto.getRandomValues(arr);
    for (const n of arr) pwd += chars[n % chars.length];
    return pwd;
  };

  const handleResetPassword = async (target: AdminUser) => {
    const newPassword = resetPasswords[target.id];
    if (!newPassword || newPassword.length < 6) {
      setResetFeedback(prev => ({ ...prev, [target.id]: { ok: false, msg: "Password must be at least 6 characters" } }));
      return;
    }
    setActionLoading(`pwd-${target.id}`);
    setResetFeedback(prev => {
      const next = { ...prev };
      delete next[target.id];
      return next;
    });
    try {
      const headers = await authHeaders();
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers,
        body: JSON.stringify({ userId: target.id, newPassword }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to reset password");
      setResetFeedback(prev => ({ ...prev, [target.id]: { ok: true, msg: "Password updated" } }));
      setResetPasswords(prev => ({ ...prev, [target.id]: "" }));
    } catch (err: any) {
      setResetFeedback(prev => ({ ...prev, [target.id]: { ok: false, msg: err.message || "Failed to reset password" } }));
    } finally {
      setActionLoading(null);
    }
  };

  const draftFromUser = (u: AdminUser): EditDraft => ({
    email: u.email,
    fullName: u.profile?.full_name || "",
    phone: u.profile?.phone || "",
    cpf: u.profile?.cpf || "",
    businessName: u.client?.business_name || "",
    commissionRate: u.seller?.commission_rate != null ? String(u.seller.commission_rate) : "0.1",
    cep: u.address?.cep || "",
    street: u.address?.street || "",
    number: u.address?.number || "",
    complement: u.address?.complement || "",
    city: u.address?.city || "",
    state: u.address?.state || "",
  });

  const toggleExpand = (u: AdminUser) => {
    if (expandedUser === u.id) {
      setExpandedUser(null);
    } else {
      setExpandedUser(u.id);
      setEditDrafts(prev => ({ ...prev, [u.id]: draftFromUser(u) }));
    }
  };

  const setDraft = (userId: string, patch: Partial<EditDraft>) => {
    setEditDrafts(prev => ({
      ...prev,
      [userId]: { ...prev[userId], ...patch } as EditDraft,
    }));
  };

  const handleSaveProfile = async (target: AdminUser) => {
    const d = editDrafts[target.id];
    if (!d) return;
    setActionLoading(`save-${target.id}`);
    setEditFeedback(prev => {
      const next = { ...prev };
      delete next[target.id];
      return next;
    });
    try {
      const headers = await authHeaders();
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          userId: target.id,
          email: d.email,
          fullName: d.fullName,
          phone: d.phone,
          cpf: d.cpf,
          businessName: d.businessName,
          commissionRate: parseFloat(d.commissionRate) || 0,
          address: {
            cep: d.cep,
            street: d.street,
            number: d.number,
            complement: d.complement,
            city: d.city,
            state: d.state,
          },
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to save");
      setEditFeedback(prev => ({ ...prev, [target.id]: { ok: true, msg: "Saved" } }));
      fetchData();
    } catch (err: any) {
      setEditFeedback(prev => ({ ...prev, [target.id]: { ok: false, msg: err.message || "Failed to save" } }));
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setActionLoading(`delete-${deleteTarget.id}`);
    try {
      const headers = await authHeaders();
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        headers,
        body: JSON.stringify({ userId: deleteTarget.id }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to delete user");
      setDeleteTarget(null);
      fetchData();
    } catch (err: any) {
      alert(err.message || "Failed to delete user");
    } finally {
      setActionLoading(null);
    }
  };

  const inputClass =
    "w-full px-3 py-2 border border-[var(--color-input-border)] rounded-md bg-[var(--color-input-bg)] text-[var(--color-input-text)] placeholder-[var(--color-input-placeholder)] text-sm";

  if (loading) {
    return (
      <PageLayout darkMode={darkMode} className="py-12">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      </PageLayout>
    );
  }

  if (isAdmin === false) {
    return (
      <PageLayout darkMode={darkMode} className="py-12">
        <div className="max-w-md mx-auto text-center">
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Access denied</h1>
          <p className="mt-2 text-[var(--color-text-secondary)]">Admin role required.</p>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout darkMode={darkMode} className="py-8">
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Manage Users</h1>
            <p className="text-sm text-[var(--color-text-secondary)] mt-1">
              {users.length} user{users.length !== 1 ? "s" : ""} registered
            </p>
          </div>
          <button
            onClick={() => { setShowAddModal(true); setFormError(null); }}
            className="px-4 py-2 rounded-md text-sm font-medium text-[var(--color-button-text)] bg-[var(--color-accent)] hover:opacity-90 transition-opacity"
          >
            + Add user
          </button>
        </div>

        {error && (
          <div className="mb-6 p-3 text-sm text-[var(--color-error-text)] bg-[var(--color-error-bg)] rounded-md">
            {error}
          </div>
        )}

        <div className="space-y-4">
          {users.map(u => {
            const expanded = expandedUser === u.id;
            const roleNames = u.roles.map(r => r.name);
            return (
              <div
                key={u.id}
                className="bg-[var(--color-card-bg)] border border-[var(--color-input-border)] rounded-lg overflow-hidden"
              >
                <div className="flex items-center justify-between px-5 py-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-[var(--color-text-primary)] truncate">
                        {u.profile?.full_name || u.email}
                      </span>
                      <span className="text-xs text-[var(--color-text-secondary)]">{u.email}</span>
                      {!u.email_confirmed && (
                        <span className="text-xs px-2 py-0.5 rounded bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300">
                          unconfirmed
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1.5 mt-1.5 flex-wrap">
                      {roleNames.map(r => (
                        <span
                          key={r}
                          className="text-xs px-2 py-0.5 rounded-full bg-[var(--color-accent)]/10 text-[var(--color-accent)]"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => toggleExpand(u)}
                      className="px-3 py-1.5 text-sm rounded-md border border-[var(--color-input-border)] text-[var(--color-text-primary)] hover:opacity-80"
                    >
                      {expanded ? "Close" : "Manage"}
                    </button>
                    <button
                      onClick={() => setDeleteTarget(u)}
                      disabled={actionLoading === `delete-${u.id}`}
                      className="px-3 py-1.5 text-sm rounded-md bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/40 dark:text-red-300 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {expanded && editDrafts[u.id] && (
                  <div className="border-t border-[var(--color-input-border)] px-5 py-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">Profile</h3>
                      <button
                        onClick={() => handleSaveProfile(u)}
                        disabled={actionLoading === `save-${u.id}`}
                        className="px-4 py-1.5 text-sm rounded-md font-medium text-[var(--color-button-text)] bg-[var(--color-accent)] hover:opacity-90 disabled:opacity-50"
                      >
                        {actionLoading === `save-${u.id}` ? "Saving..." : "Save"}
                      </button>
                    </div>
                    {editFeedback[u.id] && (
                      <p className={`mb-3 text-sm ${editFeedback[u.id].ok ? "text-green-600 dark:text-green-400" : "text-[var(--color-error-text)]"}`}>
                        {editFeedback[u.id].msg}
                      </p>
                    )}
                    {(() => {
                      const d = editDrafts[u.id];
                      const field = (key: keyof EditDraft, placeholder: string, type = "text") => (
                        <input
                          type={type}
                          placeholder={placeholder}
                          value={d[key]}
                          onChange={(e) => setDraft(u.id, { [key]: e.target.value })}
                          className="w-full px-3 py-2 border border-[var(--color-input-border)] rounded-md bg-[var(--color-input-bg)] text-[var(--color-input-text)] text-sm"
                        />
                      );
                      return (
                        <div className="space-y-4">
                          <div className="grid sm:grid-cols-2 gap-3">
                            {field("email", "Email", "email")}
                            {field("fullName", "Full name")}
                            {field("phone", "Phone")}
                            {field("cpf", "CPF")}
                          </div>
                          {roleNames.includes("client") && (
                            <div>
                              <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-2 uppercase tracking-wide">Client</p>
                              <div className="grid sm:grid-cols-2 gap-3">
                                {field("businessName", "Business name")}
                              </div>
                            </div>
                          )}
                          {roleNames.includes("seller") && (
                            <div>
                              <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-2 uppercase tracking-wide">Seller</p>
                              <div className="grid sm:grid-cols-2 gap-3">
                                {field("commissionRate", "Commission rate (0-1)", "number")}
                              </div>
                            </div>
                          )}
                          <div>
                            <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-2 uppercase tracking-wide">Address</p>
                            <div className="grid sm:grid-cols-3 gap-3">
                              {field("cep", "CEP")}
                              {field("street", "Street")}
                              {field("number", "Number")}
                              {field("complement", "Complement")}
                              {field("city", "City")}
                              {field("state", "State (UF)")}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {expanded && (
                  <div className="border-t border-[var(--color-input-border)] px-5 py-4 grid md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">Roles</h3>
                      <div className="space-y-2">
                        {ALL_ROLES.map(role => {
                          const checked = roleNames.includes(role);
                          return (
                            <label key={role} className="flex items-center gap-2 text-sm text-[var(--color-text-primary)]">
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={actionLoading === `roles-${u.id}`}
                                onChange={(e) => handleRoleToggle(u, role, e.target.checked)}
                                className="rounded border-[var(--color-input-border)]"
                              />
                              {role}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">Module access</h3>
                      {modules.length === 0 ? (
                        <p className="text-sm text-[var(--color-text-secondary)]">No modules found.</p>
                      ) : (
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                          {modules.map(mod => (
                            <label key={mod.id} className="flex items-center gap-2 text-sm text-[var(--color-text-primary)]">
                              <input
                                type="checkbox"
                                checked={moduleStateFor(u, mod.id)}
                                disabled={actionLoading === `module-${u.id}-${mod.id}`}
                                onChange={(e) => handleModuleToggle(u, mod.id, e.target.checked)}
                                className="rounded border-[var(--color-input-border)]"
                              />
                              {mod.name}
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {expanded && (
                  <div className="border-t border-[var(--color-input-border)] px-5 py-4">
                    <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">
                      Reset password
                    </h3>
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        type="text"
                        placeholder="New password (min. 6 chars)"
                        value={resetPasswords[u.id] || ""}
                        onChange={(e) =>
                          setResetPasswords(prev => ({ ...prev, [u.id]: e.target.value }))
                        }
                        className="flex-1 min-w-[200px] px-3 py-2 border border-[var(--color-input-border)] rounded-md bg-[var(--color-input-bg)] text-[var(--color-input-text)] text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setResetPasswords(prev => ({ ...prev, [u.id]: generatePassword() }))
                        }
                        className="px-3 py-2 text-sm rounded-md border border-[var(--color-input-border)] text-[var(--color-text-primary)] hover:opacity-80"
                      >
                        Generate
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResetPassword(u)}
                        disabled={actionLoading === `pwd-${u.id}`}
                        className="px-4 py-2 text-sm rounded-md font-medium text-[var(--color-button-text)] bg-[var(--color-accent)] hover:opacity-90 disabled:opacity-50"
                      >
                        {actionLoading === `pwd-${u.id}` ? "Saving..." : "Set password"}
                      </button>
                    </div>
                    {resetFeedback[u.id] && (
                      <p className={`mt-2 text-sm ${resetFeedback[u.id].ok ? "text-green-600 dark:text-green-400" : "text-[var(--color-error-text)]"}`}>
                        {resetFeedback[u.id].msg}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal: add user */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--color-card-bg)] border border-[var(--color-input-border)] rounded-lg w-full max-w-md p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-[var(--color-text-primary)]">Add user</h2>
            {formError && (
              <div className="p-3 text-sm text-[var(--color-error-text)] bg-[var(--color-error-bg)] rounded-md">
                {formError}
              </div>
            )}
            <form onSubmit={handleAddUser} className="space-y-3">
              <input className={inputClass} type="email" placeholder="Email *" required
                value={newUser.email} onChange={e => setNewUser({ ...newUser, email: e.target.value })} />
              <input className={inputClass} type="password" placeholder="Password * (min. 6 chars)" required minLength={6}
                value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })} />
              <input className={inputClass} type="text" placeholder="Full name (optional)"
                value={newUser.fullName} onChange={e => setNewUser({ ...newUser, fullName: e.target.value })} />
              <input className={inputClass} type="text" placeholder="Phone (optional)"
                value={newUser.phone} onChange={e => setNewUser({ ...newUser, phone: e.target.value })} />
              <input className={inputClass} type="text" placeholder="CPF (optional)"
                value={newUser.cpf} onChange={e => setNewUser({ ...newUser, cpf: e.target.value })} />

              <div>
                <p className="text-sm font-medium text-[var(--color-text-primary)] mb-2">
                  Roles <span className="text-[var(--color-text-secondary)] font-normal">(optional — assign later via Manage)</span>
                </p>
                <div className="flex gap-4 flex-wrap">
                  {ALL_ROLES.map(role => (
                    <label key={role} className="flex items-center gap-1.5 text-sm text-[var(--color-text-primary)]">
                      <input
                        type="checkbox"
                        checked={newUserRoles.includes(role)}
                        onChange={(e) => {
                          setNewUserRoles(prev =>
                            e.target.checked ? [...prev, role] : prev.filter(r => r !== role)
                          );
                        }}
                      />
                      {role}
                    </label>
                  ))}
                </div>
              </div>

              {newUserRoles.includes("client") && (
                <input className={inputClass} type="text" placeholder="Business name"
                  value={newUser.businessName} onChange={e => setNewUser({ ...newUser, businessName: e.target.value })} />
              )}
              {newUserRoles.includes("seller") && (
                <input className={inputClass} type="number" step="0.01" min="0" max="1" placeholder="Commission rate (e.g. 0.1)"
                  value={newUser.commissionRate} onChange={e => setNewUser({ ...newUser, commissionRate: parseFloat(e.target.value) || 0 })} />
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 rounded-md border border-[var(--color-input-border)] text-sm text-[var(--color-text-primary)] hover:opacity-80">
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 py-2 rounded-md text-sm font-medium text-[var(--color-button-text)] bg-[var(--color-accent)] hover:opacity-90 disabled:opacity-50">
                  {saving ? "Creating..." : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: confirm delete */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--color-card-bg)] border border-[var(--color-input-border)] rounded-lg w-full max-w-sm p-6 space-y-4">
            <h2 className="text-lg font-bold text-[var(--color-text-primary)]">Delete user?</h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              This will permanently delete <strong>{deleteTarget.email}</strong> and all related data
              (profile, roles, modules, products, portfolio). This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2 rounded-md border border-[var(--color-input-border)] text-sm text-[var(--color-text-primary)] hover:opacity-80">
                Cancel
              </button>
              <button onClick={handleDelete}
                disabled={actionLoading === `delete-${deleteTarget.id}`}
                className="flex-1 py-2 rounded-md text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50">
                {actionLoading === `delete-${deleteTarget.id}` ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </PageLayout>
  );
}
