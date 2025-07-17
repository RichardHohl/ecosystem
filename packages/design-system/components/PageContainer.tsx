import React from "react";

interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
  card?: boolean; // If true, wrap children in a card
  darkMode: boolean;
}

export function PageContainer({ children, className = "", card = false, darkMode }: PageContainerProps) {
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
      <div className={
        [
          "relative z-10 flex flex-col items-center",
          card ?
            [
              "max-w-md w-full sm:w-[400px] p-8 rounded-2xl shadow-2xl transition-colors duration-300",
              "bg-[var(--color-card-bg)] border border-[var(--color-input-border)] text-[var(--color-input-text)]",
              "mx-auto"
            ].join(" ")
            : ""
        ].join(" ")
      } style={card ? { borderRadius: "var(--radius-xl)", boxShadow: "0 8px 32px rgba(0,0,0,0.18)" } : undefined}>
        {children}
      </div>
    </div>
  );
} 