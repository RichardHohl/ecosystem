"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/supabaseClient";
import { useAuth } from "@/contexts/AuthContext";
import { useDarkMode } from "@/providers/AppProviders";
import { PageLayout } from "@ecosystem/design-system/components";

export default function SettingsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { darkMode } = useDarkMode();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!user?.email) {
      setError("User not authenticated");
      return;
    }
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match");
      return;
    }
    if (currentPassword === newPassword) {
      setError("New password must be different from the current one");
      return;
    }

    setLoading(true);
    try {
      // Re-autentica com a senha atual para confirmar a identidade do usuário
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (signInError) {
        setError("Current password is incorrect");
        setLoading(false);
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateError) throw updateError;

      setSuccess("Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setError(err.message || "Failed to update password");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full px-4 py-2 border border-[var(--color-input-border)] rounded-md shadow-sm focus:ring-2 focus:ring-[var(--color-accent)] focus:border-transparent bg-[var(--color-input-bg)] text-[var(--color-input-text)] placeholder-[var(--color-input-placeholder)]";

  return (
    <PageLayout
      darkMode={darkMode}
      className="py-12"
    >
      <div className="max-w-md mx-auto">
        <div className="bg-[var(--color-card-bg)] rounded-lg shadow-sm border border-[var(--color-input-border)] p-8 space-y-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Account settings</h1>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{user?.email}</p>
          </div>

          {error && (
            <div className="p-3 text-sm text-[var(--color-error-text)] bg-[var(--color-error-bg)] rounded-md">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 text-sm text-green-700 dark:text-green-300 bg-green-100 dark:bg-green-900/30 rounded-md">
              {success}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label htmlFor="currentPassword" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">
                Current password
              </label>
              <input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                className={inputClass}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={loading}
              />
            </div>
            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">
                New password
              </label>
              <input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                className={inputClass}
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={loading}
              />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">
                Confirm new password
              </label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                className={inputClass}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-[var(--color-button-text)] bg-[var(--color-accent)] hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-accent)] disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            >
              {loading ? "Updating..." : "Change password"}
            </button>
          </form>

          <div className="pt-4 border-t border-[var(--color-input-border)] flex items-center justify-between text-sm">
            <Link href="/dashboard" className="text-[var(--color-accent)] hover:opacity-80">
              ← Back to dashboard
            </Link>
            <button
              onClick={() => {
                supabase.auth.signOut();
                router.replace("/login");
              }}
              className="text-[var(--color-error-text)] hover:opacity-80"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
