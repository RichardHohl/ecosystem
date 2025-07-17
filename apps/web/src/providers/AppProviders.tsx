"use client";
import { AuthProvider } from "./AuthProvider";
import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/supabaseClient";

const DarkModeContext = createContext<{ darkMode: boolean; setDarkMode: (v: boolean | ((d: boolean) => boolean)) => void }>({ darkMode: true, setDarkMode: () => {} });
export function useDarkMode() {
  return useContext(DarkModeContext);
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [darkMode, setDarkMode] = useState(true); // default to dark

  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem("darkMode") : null;
    if (stored) setDarkMode(stored === "true");
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("darkMode", darkMode ? "true" : "false");
      document.body.classList.toggle("bg-gray-900", darkMode);
      document.body.classList.toggle("bg-gray-100", !darkMode);
      document.body.classList.toggle("text-gray-100", darkMode);
      document.body.classList.toggle("text-gray-900", !darkMode);
    }
  }, [darkMode]);

  return (
    <DarkModeContext.Provider value={{ darkMode, setDarkMode }}>
      <AuthProvider>
        {children}
      </AuthProvider>
    </DarkModeContext.Provider>
  );
} 