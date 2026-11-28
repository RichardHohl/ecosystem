"use client";
import React, { useEffect, useState } from "react";
import { Header } from "@ecosystem/design-system/components/Header";
import { Button } from "@ecosystem/design-system/components/Button";
import { supabase } from "@/lib/supabase/supabaseClient";
import { moduleRegistry } from "@/features/clients/modules/registry";
const MODULES = [
  { key: "productcatalog", label: "Product Catalog" },
  { key: "portfolio", label: "Portfolio" },
  { key: "manageclients", label: "Manage Clients" },
  { key: "managesellers", label: "Manage Sellers" },
  { key: "notes", label: "Notes" },
];

export default function AdminDashboard() {
  const [userId, setUserId] = useState<string | null>(null);
  const [moduleIds, setModuleIds] = useState<Record<string, string>>({});
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});
  const [enabledModules, setEnabledModules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError("User not authenticated");
        setLoading(false);
        return;
      }
      setUserId(user.id);
      const { data: modules, error: modulesError } = await supabase
        .from("modules")
        .select("id, name, description");
      if (modulesError) {
        setError("Failed to fetch modules");
        setLoading(false);
        return;
      }
      const ids: Record<string, string> = {};
      for (const mod of modules) {
        ids[mod.name.toLowerCase().replace(/\s/g, "")] = mod.id;
      }
      setModuleIds(ids);
      const { data: clientModules, error: clientModulesError } = await supabase
        .from("client_modules")
        .select("module_id, enabled, modules(name, description)")
        .eq("client_id", user.id)
        .eq("enabled", true);
      if (clientModulesError) {
        setError("Failed to fetch enabled modules");
        setLoading(false);
        return;
      }
      const enabledState: Record<string, boolean> = {};
      for (const { module_id } of clientModules) {
        const key = Object.keys(ids).find(k => ids[k] === module_id);
        if (key) enabledState[key] = true;
      }
      setEnabled(enabledState);
      setEnabledModules(clientModules.map(cm => cm.modules));
      setLoading(false);
    };
    fetchData();
  }, []);

  const handleToggle = async (key: string, value: boolean) => {
    if (!userId || !moduleIds[key]) return;
    setSaving(prev => ({ ...prev, [key]: true }));
    setError(null);
    const { error: upsertError } = await supabase
      .from("client_modules")
      .upsert([
        { client_id: userId, module_id: moduleIds[key], enabled: value }
      ], { onConflict: "client_id,module_id" });
    if (upsertError) {
      setError("Failed to update module");
      setSaving(prev => ({ ...prev, [key]: false }));
      return;
    }
    setEnabled(prev => ({ ...prev, [key]: value }));
    // Refetch enabled modules after toggle
    const { data: clientModules } = await supabase
      .from("client_modules")
      .select("modules(name, description)")
      .eq("client_id", userId)
      .eq("enabled", true);
    setEnabledModules(clientModules ? clientModules.map(cm => cm.modules) : []);
    setSaving(prev => ({ ...prev, [key]: false }));
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <div style={{ minHeight: '80vh' }}>
      <Header
        title="Admin Dashboard"
        onLogout={handleLogout}
        action={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {MODULES.map(({ key, label }) => {
              const isOn = !!enabled[key];
              return (
                <Button
                  key={key}
                  type="button"
                  aria-pressed={isOn}
                  disabled={loading || !!saving[key] || !moduleIds[key]}
                  onClick={() => handleToggle(key, !isOn)}
                  className={[
                    'px-4 py-2 font-semibold rounded-full min-w-[120px] flex items-center gap-2 transition-all duration-200',
                    isOn
                      ? 'bg-[var(--color-accent)] text-white border-2 border-[var(--color-accent)] shadow-md outline outline-2 outline-[var(--color-accent)]'
                      : 'bg-[var(--color-button-bg)] text-[var(--color-button-text)] border-2 border-[var(--color-button-border)]',
                    (loading || !!saving[key] || !moduleIds[key]) ? 'opacity-60 cursor-not-allowed' : 'hover:shadow-lg',
                  ].join(' ')}
                  style={{
                    fontSize: 15,
                    letterSpacing: 0.5,
                  }}
                >
                  <span style={{ fontSize: 18, marginRight: 4, display: 'flex', alignItems: 'center' }}>
                    {isOn ? (
                      <span style={{ display: 'flex', alignItems: 'center' }}>✔️</span>
                    ) : (
                      <span style={{ display: 'flex', alignItems: 'center', color: 'var(--color-input-border)' }}>⏻</span>
                    )}
                  </span>
                  {label}
                  <span className={isOn ? 'text-[var(--color-header-text)] font-bold' : 'text-[var(--color-input-placeholder)]'} style={{ marginLeft: 8, fontSize: 13 }}>
                    {isOn ? 'On' : 'Off'}
                  </span>
                </Button>
              );
            })}
            <Button
              type="button"
              onClick={() => (window.location.href = "/admin/users")}
              className="px-4 py-2 font-semibold rounded-full min-w-[100px] bg-[var(--color-button-bg)] text-[var(--color-button-text)] border-2 border-[var(--color-button-border)] hover:shadow-lg transition-all duration-200"
            >
              Manage Users
            </Button>
            <Button
              type="button"
              onClick={() => (window.location.href = "/settings")}
              className="px-4 py-2 font-semibold rounded-full min-w-[100px] bg-[var(--color-button-bg)] text-[var(--color-button-text)] border-2 border-[var(--color-button-border)] hover:shadow-lg transition-all duration-200"
            >
              Settings
            </Button>
          </div>
        }
      />
      {error && (
        <div style={{ color: 'var(--color-error-text, #e53e3e)', textAlign: 'center', marginTop: 16 }}>{error}</div>
      )}
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '2rem 0' }}>
        {loading ? (
          <div style={{ textAlign: 'center', fontSize: 18, color: '#888' }}>Loading modules...</div>
        ) : enabledModules.length === 0 ? (
          <div style={{ textAlign: 'center', fontSize: 18, color: '#888' }}>No modules enabled.</div>
        ) : (
          enabledModules.map((mod, idx) => {
            const key = mod.name?.toLowerCase().replace(/\s/g, "");
            const ModuleComponent = moduleRegistry[key];
            return ModuleComponent ? (
              <div key={key} style={{ marginBottom: 32 }}>
                <ModuleComponent module={mod} />
              </div>
            ) : null;
          })
        )}
      </div>
    </div>
  );
} 