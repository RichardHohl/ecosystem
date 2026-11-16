import React from "react";

interface PageLayoutProps {
  children: React.ReactNode;
  className?: string;
  /** If true, wrap children in a card with shadow and border */
  card?: boolean;
  /** If true, apply dark mode styles */
  darkMode?: boolean;
  /** Additional padding around the content */
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /** Max width of the content */
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl' | 'full';
  /** Additional classes for the inner content */
  innerClassName?: string;
  /** Center content both horizontally and vertically */
  center?: boolean;
}

export function PageLayout({
  children,
  className = "",
  card = false,
  darkMode = false,
  padding = 'md',
  maxWidth = '7xl',
  innerClassName = "",
  center = false,
}: PageLayoutProps) {
  const paddingClasses = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  const maxWidthClasses = {
    sm: 'max-w-screen-sm',
    md: 'max-w-screen-md',
    lg: 'max-w-screen-lg',
    xl: 'max-w-screen-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
    '4xl': 'max-w-4xl',
    '5xl': 'max-w-5xl',
    '6xl': 'max-w-6xl',
    '7xl': 'max-w-7xl',
    full: 'max-w-full',
  };

  const cardClasses = card 
    ? 'bg-[var(--color-card-bg)] rounded-xl shadow-sm border border-[var(--color-input-border)]' 
    : '';

  return (
    <div 
      className={`min-h-screen w-full ${darkMode ? 'dark' : ''} ${className}`}
      style={{
        '--color-input-border': darkMode ? 'var(--color-input-border, #232323)' : 'var(--color-input-border, #d1d5db)',
      } as React.CSSProperties}
    >
      <div className={`w-full mx-auto ${paddingClasses[padding]} ${center ? 'flex items-center justify-center min-h-[calc(100vh-4rem)]' : ''} ${maxWidthClasses[maxWidth] || ''} ${innerClassName}`}>
        {card ? (
          <div className={`w-full ${cardClasses}`}>
            {children}
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
