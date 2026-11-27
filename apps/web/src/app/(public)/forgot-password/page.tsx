"use client";
import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/supabaseClient";
import { useDarkMode } from "@/providers/AppProviders";
import { PageLayout } from "@ecosystem/design-system/components";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const { darkMode } = useDarkMode();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (resetError) throw resetError;

      setSent(true);
    } catch (err: any) {
      setError(err.message || "An error occurred. Please try again.");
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
          <h1 className="text-3xl font-bold text-[var(--color-text-primary)]">Reset password</h1>
          <p className="mt-2 text-[var(--color-text-secondary)]">
            {sent
              ? "Check your email for a reset link"
              : "Enter your email and we'll send you a reset link"}
          </p>
          {error && (
            <div className="mt-4 p-3 text-sm text-[var(--color-error-text)] bg-[var(--color-error-bg)] rounded-md">
              {error}
            </div>
          )}
        </div>

        {sent ? (
          <div className="mt-8 space-y-6 text-center">
            <p className="text-sm text-[var(--color-text-secondary)]">
              If an account exists for <strong>{email}</strong>, you will receive a password
              reset email shortly. The link expires in 1 hour.
            </p>
            <Link
              href="/login"
              className="inline-block text-sm font-medium text-[var(--color-accent)] hover:opacity-80"
            >
              Back to sign in
            </Link>
          </div>
        ) : (
          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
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
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-[var(--color-button-text)] bg-[var(--color-accent)] hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-accent)] disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
              >
                {loading ? "Sending..." : "Send reset link"}
              </button>
            </div>

            <div className="text-center text-sm">
              <Link href="/login" className="font-medium text-[var(--color-accent)] hover:opacity-80">
                Back to sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </PageLayout>
  );
}
