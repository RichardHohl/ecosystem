"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/supabaseClient";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDarkMode } from "@/providers/AppProviders";
import { PageLayout } from "@ecosystem/design-system/components";

type UserRoleResult = {
  role: { name: string } | { name: string }[] | null;
};

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { darkMode } = useDarkMode();
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem("rememberedEmail");
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    
    try {
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ 
        email, 
        password 
      });

      if (signInError) {
        throw signInError;
      }

      // Save or clear remembered email
      if (rememberMe) {
        localStorage.setItem("rememberedEmail", email);
      } else {
        localStorage.removeItem("rememberedEmail");
      }

      // Fetch user role after login
      const user = signInData.user;
      if (!user) {
        throw new Error("No user returned from login.");
      }

      const { data, error: roleError } = await supabase
        .from('user_roles')
        .select('roles(name)')
        .eq('user_id', user.id);

      if (roleError) {
        throw roleError;
      }

      const roleNames = (data || [])
        .map((row: any) => {
          const r = row.roles;
          return Array.isArray(r) ? r[0]?.name : r?.name;
        })
        .filter((name: unknown): name is string => typeof name === 'string');

      // Usuários podem ter múltiplas roles — a rota segue a de maior prioridade
      const rolePriority = ['admin', 'seller', 'client', 'customer'];
      const role = rolePriority.find(r => roleNames.includes(r));

      if (!role) {
        throw new Error("No role assigned to this user.");
      }

      // Redirect based on role
      const roleRoutes: Record<string, string> = {
        'admin': '/admin',
        'seller': '/seller',
        'client': '/client',
        'customer': '/dashboard/customer'
      };

      const route = roleRoutes[role];
      if (route) {
        router.push(route);
      } else {
        throw new Error(`Unknown role: ${role}`);
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred during login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageLayout 
      darkMode={darkMode} 
      center={true}
      maxWidth="md"
      className="flex items-center justify-center min-h-screen bg-[var(--color-background)]"
    >
      <div 
        className="w-full max-w-md p-8 space-y-8 bg-[var(--color-card-bg)] rounded-lg shadow-sm border border-[var(--color-input-border)] overflow-hidden"
      >
        <div className="text-center">
          <h1 className="text-3xl font-bold text-[var(--color-text-primary)]">Welcome back</h1>
          <p className="mt-2 text-[var(--color-text-secondary)]">Sign in to your account</p>
          {error && (
            <div className="mt-4 p-3 text-sm text-[var(--color-error-text)] bg-[var(--color-error-bg)] rounded-md">
              {error}
            </div>
          )}
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleLogin}>
          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="w-full px-4 py-2 border border-[var(--color-input-border)] rounded-md shadow-sm focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent bg-[var(--color-input-bg)] text-[var(--color-input-text)] placeholder-[var(--color-input-placeholder)]"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="password" className="block text-sm font-medium text-[var(--color-text-primary)]">
                  Password
                </label>
                <Link href="/forgot-password" className="text-sm text-[var(--color-accent)] hover:opacity-80">
                  Forgot password?
                </Link>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="w-full px-4 py-2 border border-[var(--color-input-border)] rounded-md shadow-sm focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent bg-[var(--color-input-bg)] text-[var(--color-input-text)] placeholder-[var(--color-input-placeholder)]"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="relative flex items-start">
                <div className="flex h-5 items-center">
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--color-input-border)] bg-[var(--color-input-bg)] text-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]"
                    style={{
                      '--tw-ring-offset-color': 'var(--color-background)'
                    } as React.CSSProperties}
                  />
                </div>
              </div>
              <label htmlFor="remember-me" className="ml-2 block text-sm text-[var(--color-text-secondary)]">
                Remember me
              </label>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-[var(--color-button-text)] bg-[var(--color-accent)] hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-accent)] disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </div>
        </form>

        <div className="mt-6 text-center text-sm">
          <span className="text-[var(--color-text-secondary)]">Don't have an account? </span>
          <a href="/register" className="font-medium text-[var(--color-accent)] hover:opacity-80">
            Sign up
          </a>
        </div>
      </div>
    </PageLayout>
  );
}