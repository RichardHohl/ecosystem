"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/supabaseClient";
import { useDarkMode } from "@/providers/AppProviders";
import { PageLayout } from "@ecosystem/design-system/components";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [validLink, setValidLink] = useState(false);
  const router = useRouter();
  const { darkMode } = useDarkMode();

  useEffect(() => {
    // O link de recuperação do Supabase cria uma sessão temporária e dispara
    // o evento PASSWORD_RECOVERY. Também pode chegar com sessão já ativa.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
          setValidLink(true);
          setCheckingSession(false);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setValidLink(true);
        setCheckingSession(false);
      } else {
        // dá um tempo pro hash da URL ser processado antes de declarar inválido
        setTimeout(() => setCheckingSession(false), 1500);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setSuccess(true);
      setTimeout(() => router.push("/login"), 2000);
    } catch (err: any) {
      setError(err.message || "Failed to update password");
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
      <div className="w-full max-w-md p-8 space-y-8 bg-[var(--color-card-bg)] rounded-lg shadow-sm border border-[var(--color-input-border)] overflow-hidden">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-[var(--color-text-primary)]">New password</h1>
          <p className="mt-2 text-[var(--color-text-secondary)]">
            {success
              ? "Password updated! Redirecting to sign in..."
              : "Choose a new password for your account"}
          </p>
          {error && (
            <div className="mt-4 p-3 text-sm text-[var(--color-error-text)] bg-[var(--color-error-bg)] rounded-md">
              {error}
            </div>
          )}
        </div>

        {checkingSession ? (
          <div className="mt-8 flex justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[var(--color-accent)]"></div>
          </div>
        ) : success ? null : !validLink ? (
          <div className="mt-8 space-y-4 text-center">
            <p className="text-sm text-[var(--color-error-text)]">
              This reset link is invalid or has expired. Please request a new one.
            </p>
            <Link
              href="/forgot-password"
              className="inline-block text-sm font-medium text-[var(--color-accent)] hover:opacity-80"
            >
              Request new reset link
            </Link>
          </div>
        ) : (
          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">
                  New password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  className="w-full px-4 py-2 border border-[var(--color-input-border)] rounded-md shadow-sm focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent bg-[var(--color-input-bg)] text-[var(--color-input-text)] placeholder-[var(--color-input-placeholder)]"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  className="w-full px-4 py-2 border border-[var(--color-input-border)] rounded-md shadow-sm focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent bg-[var(--color-input-bg)] text-[var(--color-input-text)] placeholder-[var(--color-input-placeholder)]"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-[var(--color-button-text)] bg-[var(--color-accent)] hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-accent)] disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
              >
                {loading ? "Updating..." : "Update password"}
              </button>
            </div>
          </form>
        )}
      </div>
    </PageLayout>
  );
}
