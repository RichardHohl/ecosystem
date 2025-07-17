"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/supabaseClient";
import { useRouter } from "next/navigation";
import { useDarkMode } from "@/providers/AppProviders";
import { PageContainer } from "@ecosystem/design-system/components";

// Add type for Supabase role join result
 type UserRoleResult = {
  role: { name: string } | { name: string }[] | null;
};

// Helper to select light/dark mode values
function themed(light: any, dark: any, darkMode: boolean) {
  return darkMode ? dark : light;
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { darkMode, setDarkMode } = useDarkMode();
  const [rememberMe, setRememberMe] = useState(false);

  // On mount, prefill email if remembered
  useEffect(() => {
    const savedEmail = localStorage.getItem("rememberedEmail");
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  // Determine which field to autofocus
  const emailAutoFocus = !email;
  const passwordAutoFocus = !!email;

  const ADMIN_LOGIN = "admin";
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setLoading(false);
        setError(signInError.message);
        return;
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
        setLoading(false);
        setError("No user returned from login.");
        return;
      }
      const { data, error: roleError } = await supabase
        .from('user_roles')
        .select('role:roles(name)')
        .eq('user_id', user.id)
        .maybeSingle();
      setLoading(false);
      if (roleError) {
        setError("Could not fetch user role");
        return;
      }
      let role: string | undefined;
      if (Array.isArray(data?.role)) {
        role = (data.role[0] && typeof data.role[0] === 'object' && 'name' in data.role[0]) ? (data.role[0] as { name: string }).name : undefined;
      } else if (data?.role && typeof data.role === 'object' && 'name' in data.role) {
        role = (data.role as { name: string }).name;
      } else {
        role = undefined;
      }
      if (!role) {
        setError("No role assigned to this user.");
        return;
      }
      // Redirect based on role
      if (role === 'admin') {
        router.push("/admin");
      } else if (role === 'seller') {
        router.push("/seller");
      } else if (role === 'client') {
        router.push("/client");
      } else if (role === 'customer') {
        router.push("/dashboard/customer");
      } else {
        setError("Unknown role: " + role);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100vw",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--color-background)",
        transition: "background 0.3s",
      }}
    >
      <div
        style={{
          background: "var(--color-card-bg)",
          border: "1px solid var(--color-input-border)",
          color: "var(--color-input-text)",
          borderRadius: "var(--radius-xl)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
          maxWidth: 400,
          width: "100%",
          padding: 32,
          position: "relative",
        }}
      >
        <form
          onSubmit={handleLogin}
          className="w-full"
          autoComplete="on"
        >
          {/* Dark mode toggle */}
          <button
            type="button"
            aria-label="Toggle dark mode"
            style={{ position: "absolute", top: 16, right: 16, fontSize: 24, background: "none", border: "none", cursor: "pointer" }}
            onClick={() => setDarkMode((d: boolean) => !d)}
          >
            <span className="inline-block transition-transform duration-300">
              {darkMode ? "🌙" : "☀️"}
            </span>
          </button>
          <h1 className="text-2xl font-bold mb-6 text-center tracking-tight">Login</h1>
          <label className="block mb-2 text-sm font-medium">Email</label>
          <input
            type="email"
            name="email"
            autoComplete="username"
            style={{
              background: "var(--color-input-bg)",
              borderColor: "var(--color-input-border)",
              color: "var(--color-input-text)",
              borderRadius: "var(--radius-lg)",
              width: "100%",
              padding: "0.5rem 0.75rem",
              marginBottom: 16,
              border: "1px solid var(--color-input-border)",
              outline: "none",
              transition: "all 0.2s",
            }}
            className={
              darkMode
                ? "placeholder-gray-400 focus:border-[#333]"
                : "placeholder-gray-500 focus:border-blue-500"
            }
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="Enter your email"
          />
          <label className="block mb-2 text-sm font-medium">Password</label>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            style={{
              background: "var(--color-input-bg)",
              borderColor: "var(--color-input-border)",
              color: "var(--color-input-text)",
              borderRadius: "var(--radius-lg)",
              width: "100%",
              padding: "0.5rem 0.75rem",
              marginBottom: 16,
              border: "1px solid var(--color-input-border)",
              outline: "none",
              transition: "all 0.2s",
            }}
            className={
              darkMode
                ? "placeholder-gray-400 focus:border-[#333]"
                : "placeholder-gray-500 focus:border-blue-500"
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="Enter your password"
          />
          {/* Remember me checkbox */}
          <div className="flex items-center mb-4">
            <input
              id="rememberMe"
              type="checkbox"
              checked={rememberMe}
              onChange={e => setRememberMe(e.target.checked)}
              className="mr-2"
            />
            <label htmlFor="rememberMe" className="text-sm">Remember me</label>
          </div>
          {error && <div style={{ color: "var(--color-error-text)" }} className="mb-4 animate-fade-in">{error}</div>}
          {/* Add margin between password and button */}
          <div style={{ height: 16 }} />
          <button
            type="submit"
            style={{
              background: "var(--color-button-bg)",
              color: "var(--color-button-text)",
              border: "1px solid var(--color-button-border)",
              borderRadius: "var(--radius-lg)",
              width: "100%",
              padding: "0.5rem 0",
              fontWeight: 600,
              boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
              transition: "all 0.2s",
            }}
            className="focus:outline-none"
            disabled={loading}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" style={{ color: "var(--color-button-text)" }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
                Logging in...
              </span>
            ) : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
} 