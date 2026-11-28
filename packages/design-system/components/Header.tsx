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
  <header className="w-full sticky top-0 z-50 shadow-md bg-[var(--color-header-bg)] border-b border-[var(--color-input-border)] backdrop-blur-md">
    <div className="max-w-4xl mx-auto w-full flex items-center justify-between flex-wrap gap-y-2 px-4 sm:px-6 py-4">
      <div className="flex items-center gap-2 select-none h-full">
        {icon && <span className="text-2xl h-full flex items-center">{icon}</span>}
        <span className="font-bold text-lg tracking-tight text-[var(--color-header-text)]">
          {title}
        </span>
      </div>
      {children}
      <div className="flex items-center gap-2 flex-wrap justify-end">
        {action && action}
        {onLogout && (
          <Button
            onClick={onLogout}
            className="ml-2 bg-[var(--color-button-bg)] text-[var(--color-button-text)] border border-[var(--color-button-border)] rounded-[var(--radius-md)] transition-colors duration-200"
          >
            Logout
          </Button>
        )}
      </div>
    </div>
  </header>
); 