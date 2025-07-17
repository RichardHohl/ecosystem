import React from "react";

interface PageContainer2Props {
  children: React.ReactNode;
  className?: string;
  card?: boolean; // If true, wrap children in a card
  darkMode: boolean;
  /** If true, apply MenuAgora-specific style (white bg, border, radius, shadow, no max-width, padding) */
  menuAgora?: boolean;
}

export function PageContainer2({ children, className = "", card = false, darkMode, menuAgora = false }: PageContainer2Props) {
  let cardClass = "relative z-10 w-full flex flex-col items-center ";
  if (card) {
    cardClass += "p-8 rounded-2xl shadow-2xl transition-colors duration-300 ";
    cardClass += "bg-[var(--color-login-input-bg)] border border-[var(--color-login-input-border)] text-[var(--color-login-input-text)]";
  }
  if (menuAgora) {
    cardClass += " bg-[var(--color-background)] border border-[var(--color-border)] rounded-xl shadow-lg p-8 ";
  }
  return (
    <div
      className={
        [
          "min-h-screen flex items-center justify-center transition-colors duration-300 relative",
          "bg-[var(--color-background)]",
          className,
        ].join(" ")
      }
    >
      {/* Soft red glow behind card in dark mode */}
      {darkMode && (
        <div
          aria-hidden
          className="absolute z-0 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[400px] rounded-3xl pointer-events-none"
          style={{
            background: "radial-gradient(ellipse at center, rgba(255,40,60,0.32) 0%, rgba(0,0,0,0) 80%)",
            filter: "blur(64px)",
          }}
        />
      )}
      <div className={cardClass} style={card || menuAgora ? { borderRadius: "var(--radius-xl)" } : undefined}>
        {children}
      </div>
    </div>
  );
} 