"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase/supabaseClient";
import { PageLayout } from "@ecosystem/design-system/components";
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
          .select("roles(name)")
          .eq("user_id", user.id);
        setRoleLoading(false);
        if (error) {
          setError("Could not fetch user role");
          setRole(null);
        } else {
          const roleNames = (data || [])
            .map((row: any) => {
              const r = row.roles;
              return Array.isArray(r) ? r[0]?.name : r?.name;
            })
            .filter((name: unknown): name is string => typeof name === 'string');
          const rolePriority = ["admin", "seller", "client", "customer"];
          const roleName = rolePriority.find(r => roleNames.includes(r)) || null;
          setRole(roleName);
          if (roleName) {
            const roleRoutes: Record<string, string> = {
              admin: "/admin",
              seller: "/seller",
              client: "/client",
              customer: "/dashboard",
            };
            router.replace(roleRoutes[roleName] || "/dashboard");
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
    <PageLayout darkMode={darkMode} className="py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {error && (
          <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded-md mb-8">
            {error}
          </div>
        )}
        
        {roleLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-6">Welcome to Your Dashboard</h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-10">
              You are logged in as <span className="font-medium text-blue-600 dark:text-blue-400">{user?.email}</span>
            </p>
            
            {role && (
              <div className="bg-white dark:bg-gray-800 shadow-lg rounded-xl p-8 max-w-md mx-auto transform transition-all hover:scale-105">
                <div className="text-center">
                  <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 dark:bg-blue-900/50 mb-4">
                    <svg className="h-8 w-8 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Your Role</h2>
                  <div className="inline-flex items-center px-6 py-2 rounded-full text-sm font-medium bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200">
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                  </div>
                  <p className="mt-4 text-gray-600 dark:text-gray-300">
                    You have access to the {role} dashboard
                  </p>
                </div>
              </div>
            )}
            
            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow">
                <div className="text-blue-600 dark:text-blue-400 mb-4">
                  <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Quick Actions</h3>
                <p className="text-gray-600 dark:text-gray-300">Access frequently used features and tools</p>
              </div>
              
              <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow">
                <div className="text-green-600 dark:text-green-400 mb-4">
                  <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Recent Activity</h3>
                <p className="text-gray-600 dark:text-gray-300">View your recent actions and updates</p>
              </div>
              
              <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow md:col-span-2 lg:col-span-1">
                <div className="text-purple-600 dark:text-purple-400 mb-4">
                  <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Analytics</h3>
                <p className="text-gray-600 dark:text-gray-300">View your performance metrics and insights</p>
              </div>
            </div>

            <div className="mt-12 flex items-center justify-center gap-6 text-sm">
              <Link
                href="/settings"
                className="text-blue-600 dark:text-blue-400 hover:opacity-80 font-medium"
              >
                Account settings
              </Link>
              <button
                onClick={handleLogout}
                className="text-red-600 dark:text-red-400 hover:opacity-80 font-medium"
              >
                Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  );
}