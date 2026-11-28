"use client";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/supabaseClient";
import { useDarkMode } from "@/providers/AppProviders";
import { Button } from "@ecosystem/design-system/components";
import { PageLayout } from "@ecosystem/design-system/components";

function themed(light: any, dark: any, darkMode: boolean) {
  return darkMode ? dark : light;
}

export default function SellerDashboard() {
  const router = useRouter();
  const { darkMode, setDarkMode } = useDarkMode();
  const userEmail = supabase.auth.getUser().then(res => res.data.user?.email);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  return (
    <PageLayout darkMode={darkMode}>
      <div className="relative z-10 flex flex-col min-h-screen w-full">
        {/* Top Bar */}
        <header className={
          `w-full flex items-center justify-between flex-wrap gap-y-2 px-4 sm:px-6 py-4 shadow-md z-10 `
        } style={{
          background: themed('rgba(255,255,255,0.8)', 'rgba(10,10,10,0.95)', darkMode),
          borderBottom: themed('1px solid #e5e7eb', '1px solid #374151', darkMode),
          backdropFilter: 'blur(8px)',
        }}>
          <div className="flex items-center gap-2 select-none">
            <span className="text-2xl">🧩</span>
            <span className="font-bold text-lg tracking-tight text-blue-600 dark:text-blue-400">Modular Platform</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 flex-wrap justify-end">
            <Button
              type="button"
              aria-label="Toggle dark mode"
              className="text-2xl focus:outline-none transition-transform duration-300 hover:rotate-12 !w-auto !py-0 !px-0 !rounded-none !shadow-none !border-0 bg-transparent hover:bg-transparent"
              onClick={() => setDarkMode((d: boolean) => !d)}
            >
              <span className="inline-block transition-transform duration-300">
                {darkMode ? "🌙" : "☀️"}
              </span>
            </Button>
            <span className="hidden sm:inline text-sm font-medium opacity-80">Seller</span>
            <Button
              onClick={() => router.push("/settings")}
              className="ml-2"
            >
              Settings
            </Button>
            <Button
              onClick={handleLogout}
              className="ml-2"
            >
              Logout
            </Button>
          </div>
        </header>
        {/* Main Content */}
        <main className="flex-1 flex flex-col items-center px-4 py-10 w-full max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-6 text-center">Welcome, Seller!</h1>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
            <div className={
              `rounded-xl p-6 shadow-lg transition-colors duration-300 `
            } style={{
              background: "var(--color-login-input-bg)",
              border: "1px solid var(--color-login-input-border)",
              borderRadius: "var(--radius-xl)",
            }}>
              <h2 className="font-semibold text-lg mb-2">My Clients</h2>
              <p className="text-sm opacity-80 mb-2">View and manage your assigned clients. Monitor their module usage and performance.</p>
              <Button
                className="mt-2 text-sm"
                onClick={() => router.push("/seller/manageclients")}
              >View Clients</Button>
            </div>
            <div className={
              "rounded-xl p-6 shadow-lg transition-colors duration-300 bg-[var(--color-login-input-bg)] border border-[var(--color-login-input-border)]"
            }>
              <h2 className="font-semibold text-lg mb-2">My Commissions</h2>
              <p className="text-sm opacity-80 mb-2">Track your commission earnings and view detailed reports.</p>
              <Button className="mt-2 text-sm">View Commissions</Button>
            </div>
            <div className={
              `rounded-xl p-6 shadow-lg transition-colors duration-300 ` +
              (darkMode ? "bg-[#18181A] border border-gray-700" : "bg-white border border-gray-200")
            }>
              <h2 className="font-semibold text-lg mb-2">My Profile</h2>
              <p className="text-sm opacity-80 mb-2">Update your personal information, address, and commission rate.</p>
              <Button className="mt-2 text-sm">Edit Profile</Button>
            </div>
          </div>
        </main>
      </div>
    </PageLayout>
  );
} 