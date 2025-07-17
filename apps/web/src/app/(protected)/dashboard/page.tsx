"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase/supabaseClient";
import { PageContainer } from "@ecosystem/design-system/components";
import { useDarkMode } from "@/providers/AppProviders";

// Add type for Supabase role join result
type UserRoleResult = {
  role: { name: string } | { name: string }[] | null;
};

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { darkMode } = useDarkMode();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchRole = async () => {
      if (user) {
        setRoleLoading(true);
        setError(null);
        const { data, error } = await supabase
          .from("user_roles")
          .select("role:roles(name)")
          .eq("user_id", user.id)
          .single<UserRoleResult>();
        setRoleLoading(false);
        if (error) {
          setError("Could not fetch user role");
          setRole(null);
        } else {
          const roleName = Array.isArray(data?.role)
            ? (data.role[0] as { name: string })?.name || null
            : (data?.role as { name: string } | null)?.name || null;
          setRole(roleName);
          if (roleName) {
            router.replace(`/dashboard/${roleName}`);
          }
        }
      }
    };
    fetchRole();
  }, [user, router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  if (loading || !user) return <div className="p-8">Loading...</div>;
  if (roleLoading) return <div className="p-8">Loading role...</div>;

  return (
    <PageContainer darkMode={darkMode}>
      <div className="w-full max-w-2xl mx-auto">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <button
            onClick={handleLogout}
            className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300"
          >
            Logout
          </button>
        </div>
        {error && <div className="text-red-500 mb-4">{error}</div>}
        {!role && !error && <div>No role assigned.</div>}
      </div>
    </PageContainer>
  );
} 