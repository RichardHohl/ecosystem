import React from "react";
import { Button } from "./Button";

interface HeaderProps {
  title: string;
  icon?: React.ReactNode;
  onLogout?: () => void;
  action?: React.ReactNode;
  children?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({ title, icon, onLogout, action, children }) => (
  <header
    className="w-full sticky top-0 z-50 shadow-md"
    style={{
      background: "var(--color-header-bg)",
      borderBottom: "1px solid var(--color-input-border)",
      backdropFilter: 'blur(8px)',
    }}
  >
    <div className="max-w-4xl mx-auto w-full flex items-center justify-between px-6 py-4">
      <div className="flex items-center gap-2 select-none h-full">
        {icon && <span className="text-2xl h-full flex items-center">{icon}</span>}
        <span className="font-bold text-lg tracking-tight" style={{ color: 'var(--color-header-text)' }}>{title}</span>
      </div>
      {children}
      <div className="flex items-center gap-2">
        {action && action}
        {onLogout && (
          <Button
            onClick={onLogout}
            style={{
              background: "var(--color-button-bg)",
              color: "var(--color-button-text)",
              border: "1px solid var(--color-button-border)",
              borderRadius: "var(--radius-md)",
              transition: 'background 0.2s',
            }}
            className="ml-2"
          >
            Logout
          </Button>
        )}
      </div>
    </div>
  </header>
); 