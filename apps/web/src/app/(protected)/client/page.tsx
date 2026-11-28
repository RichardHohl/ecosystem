"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/supabaseClient";
import { moduleRegistry } from "@/features/clients/modules/registry";
import { Button } from "@ecosystem/design-system/components";
import { useDarkMode } from "@/providers/AppProviders";
import Image from "next/image";

interface Module {
  id: string;
  name: string;
  description: string;
}

export default function ClientDashboard() {
  const router = useRouter();
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<{ userId: string; modules: any[] } | null>(null);
  const [hiddenModules, setHiddenModules] = useState<Set<string>>(new Set());
  const { darkMode } = useDarkMode();

  useEffect(() => {
    const fetchModules = async () => {
      setLoading(true);
      setError(null);
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError("User not authenticated");
        setLoading(false);
        return;
      }
      // Fetch enabled modules for this client
      let { data, error } = await supabase
        .from("client_modules")
        .select("modules(id, name, description), module_id")
        .eq("client_id", user.id)
        .eq("enabled", true);
      if (error) {
        setError("Failed to fetch modules");
        setLoading(false);
        return;
      }
      // If no modules enabled, show empty dashboard
      if (!data || data.length === 0) {
        setModules([]);
        setLoading(false);
        return;
      }
      setModules((data || []).map((cm: any) => cm.modules));
      if (process.env.NODE_ENV !== 'production') {
        setDebugInfo({ userId: user.id, modules: (data || []).map((cm: any) => cm.modules) });
      }
      setLoading(false);
    };
    fetchModules();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  const handleHideModule = (moduleId: string) => {
    setHiddenModules(prev => new Set([...prev, moduleId]));
  };

  const handleShowModule = (moduleId: string) => {
    setHiddenModules(prev => {
      const newSet = new Set(prev);
      newSet.delete(moduleId);
      return newSet;
    });
  };

  function themed(light: any, dark: any, darkMode: boolean) {
    return darkMode ? dark : light;
  }

  // Filter out hidden modules
  const visibleModules = modules.filter(mod => !hiddenModules.has(mod.id));

  return (
    <div className={darkMode ? 'dark' : ''}>
      {/* Top Bar/Header */}
      <header className="w-full bg-[var(--color-card-bg)] border-b border-[var(--color-input-border)] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center min-w-0">
              <Image 
                src="/assets/images/logo.png" 
                alt="Ecosystem Logo" 
                width={32} 
                height={32}
                className="h-8 w-auto flex-shrink-0"
                priority
              />
              <h1 className="ml-3 text-lg font-semibold text-[var(--color-text-primary)] truncate">Client Dashboard</h1>
            </div>
            <div className="flex items-center flex-wrap justify-end gap-y-2 gap-x-3">
              {hiddenModules.size > 0 && (
                <button
                  onClick={() => setHiddenModules(new Set())}
                  className="px-3 py-1.5 text-sm font-medium rounded-md bg-[var(--color-button-bg)] hover:opacity-90 text-[var(--color-button-text)] border border-[var(--color-button-border)] transition-opacity"
                >
                  Show Hidden ({hiddenModules.size})
                </button>
              )}
              <button
                onClick={() => router.push("/settings")}
                className="px-3 py-1.5 text-sm font-medium rounded-md bg-[var(--color-button-bg)] hover:opacity-90 text-[var(--color-button-text)] border border-[var(--color-button-border)] transition-opacity"
              >
                Settings
              </button>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 text-sm font-medium rounded-md bg-[var(--color-button-bg)] hover:opacity-90 text-[var(--color-button-text)] border border-[var(--color-button-border)] transition-opacity"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="min-h-[calc(100vh-4rem)] bg-[var(--color-background)] py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {visibleModules.length === 0 ? (
            <div className="bg-[var(--color-card-bg)] rounded-lg shadow p-6 text-center border border-[var(--color-input-border)]">
              <h3 className="text-lg font-medium text-[var(--color-text-primary)] mb-2">
                {modules.length === 0 ? "No modules enabled" : "All modules are hidden"}
              </h3>
              <p className="text-[var(--color-text-secondary)]">
                {modules.length === 0 
                  ? "Your modules will appear here once they are enabled by your administrator."
                  : "Click 'Show Hidden' in the header to display them again."
                }
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {visibleModules.map((mod) => {
                const ModuleComponent = moduleRegistry[mod.name.toLowerCase()];
                return ModuleComponent ? (
                  <ModuleComponent 
                    key={mod.id}
                    module={mod} 
                    onHide={() => handleHideModule(mod.id)}
                    className="w-full"
                  />
                ) : null;
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
} 