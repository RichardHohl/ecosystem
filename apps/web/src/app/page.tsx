"use client";
import Image from "next/image";
import { useDarkMode } from "@/providers/AppProviders";
import { PageLayout } from "@ecosystem/design-system/components";

export default function Home() {
  const { darkMode } = useDarkMode();
  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-background)]">
      <PageLayout 
        darkMode={darkMode} 
        center={true}
        className="flex-grow"
        padding="lg"
      >
        <div className="w-full max-w-3xl mx-auto text-center">
          <div className="flex flex-col items-center justify-center space-y-8">
            <Image
              className="dark:invert"
              src="/next.svg"
              alt="Next.js logo"
              width={180}
              height={38}
              priority
            />
            
            <div className="space-y-4">
              <h1 className="text-3xl font-bold text-[var(--color-text-primary)]">
                Welcome to Your App
              </h1>
              <p className="text-[var(--color-text-secondary)]">
                Get started by editing{' '}
                <code className="bg-[var(--color-input-bg)] px-2 py-1 rounded text-[var(--color-input-text)]">
                  src/app/page.tsx
                </code>
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md mx-auto">
              <a
                href="/login"
                className="px-6 py-3 bg-[var(--color-accent)] text-[var(--color-button-text)] font-medium rounded-lg hover:opacity-90 transition-opacity text-center"
              >
                Sign In
              </a>
              <a
                href="/register"
                className="px-6 py-3 border border-[var(--color-input-border)] text-[var(--color-text-primary)] font-medium rounded-lg hover:bg-[var(--color-card-bg)] transition-colors text-center"
              >
                Register
              </a>
            </div>
          </div>
        </div>
      </PageLayout>
      
      <footer className="py-6 border-t border-[var(--color-input-border)] bg-[var(--color-card-bg)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <p className="text-sm text-[var(--color-text-secondary)]">
              © {new Date().getFullYear()} Your Company. All rights reserved.
            </p>
            <div className="flex space-x-6">
              <a href="/privacy" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-accent)]">
                Privacy
              </a>
              <a href="/terms" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-accent)]">
                Terms
              </a>
              <a href="/contact" className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-accent)]">
                Contact
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
