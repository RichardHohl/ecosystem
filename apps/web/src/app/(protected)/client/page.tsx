"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/supabaseClient";
import { moduleRegistry } from "@/features/clients/modules/registry";
import { PageContainer, Button, Header } from "@ecosystem/design-system/components";
import { useDarkMode } from "@/providers/AppProviders";
import { PageContainer2 } from "@ecosystem/design-system/components/PageContainer2";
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
    <>
      <PageContainer darkMode={darkMode} card={false}>
        <div className="relative z-10 flex flex-col min-h-screen w-full items-center justify-center">
          {/* Invisible 2-column, 3-row grid background (rows are 550px for ~15cm) */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 z-0 w-full h-full"
            style={{ top: 0, left: 0, right: 0, bottom: 0, background: 'transparent', minHeight: '1650px' }}
          >
            {/* Vertical line for columns */}
            <div className="absolute left-1/2 top-0 h-full w-0.5" style={{ background: 'rgba(107,114,128,0.08)', zIndex: 1 }} />
            {/* Horizontal lines for rows */}
            <div className="absolute" style={{ top: '550px', left: 0, width: '100%', height: '1px', background: 'rgba(107,114,128,0.08)', zIndex: 1 }} />
            <div className="absolute" style={{ top: '1100px', left: 0, width: '100%', height: '1px', background: 'rgba(107,114,128,0.08)', zIndex: 1 }} />
          </div>
          {/* Top Bar/Header for consistency */}
          <Header
            title="Client Dashboard"
            icon={<Image src="/assets/images/logo.png" alt="Ecosystem Logo" width={80} height={80} priority style={{ objectFit: 'contain', display: 'block', maxHeight: 48, maxWidth: 48 }} />}
            onLogout={handleLogout}
            action={
              hiddenModules.size > 0 ? (
                <Button
                  onClick={() => setHiddenModules(new Set())}
                  className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
                >
                  Show Hidden ({hiddenModules.size})
                </Button>
              ) : undefined
            }
          />
          
          {/* Main Content Card */}
          <PageContainer2 darkMode={darkMode}>
            {visibleModules.length === 0 ? (
              <div className="text-center py-8">
                <h3 className="text-lg font-semibold mb-2">
                  {modules.length === 0 ? "No modules enabled" : "All modules are hidden"}
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  {modules.length === 0 
                    ? "Your modules will appear here once they are enabled by your administrator."
                    : "Click 'Show Hidden' in the header to display them again."
                  }
                </p>
              </div>
            ) : (
              visibleModules.map((mod) => {
                const ModuleComponent = moduleRegistry[mod.name.toLowerCase()];
                return ModuleComponent ? (
                  <ModuleComponent 
                    key={mod.id} 
                    module={mod} 
                    onHide={() => handleHideModule(mod.id)}
                  />
                ) : null;
              })
            )}
          </PageContainer2>
        </div>
      </PageContainer>
    </>
  );
} 