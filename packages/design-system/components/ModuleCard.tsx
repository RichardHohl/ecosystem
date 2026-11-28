'use client';
import React, { useState } from "react";

interface ModuleCardProps {
  /** The title of the module */
  title: string;
  /** Optional description shown below the title */
  description?: string;
  /** Callback when the close button is clicked */
  onHide?: () => void;
  /** Optional class name for the card container */
  className?: string;
  /** Optional class name for the content area */
  contentClassName?: string;
  /** Whether the card can be minimized */
  minimizable?: boolean;
  /** Whether the card is initially minimized */
  defaultMinimized?: boolean;
  /** The content of the card */
  children: React.ReactNode;
}

export function ModuleCard({
  title,
  description,
  onHide,
  className = '',
  contentClassName = '',
  minimizable = true,
  defaultMinimized = false,
  children,
}: ModuleCardProps) {
  const [minimized, setMinimized] = useState(defaultMinimized);
  
  return (
    <div className={`module-card bg-[var(--color-card-bg)] rounded-lg shadow-sm border border-[var(--color-input-border)] overflow-hidden ${className}`}>
      {/* Header */}
      <div className="px-4 py-3 sm:px-6 border-b border-[var(--color-input-border)] flex justify-between items-center">
        <div className="min-w-0">
          <h3 className="text-base font-medium text-[var(--color-text-primary)] truncate">
            {title}
          </h3>
          {description && (
            <p className="mt-1 text-sm text-[var(--color-text-secondary)] line-clamp-1">
              {description}
            </p>
          )}
        </div>
        
        {/* Action Buttons */}
        <div className="flex items-center space-x-2 ml-4 flex-shrink-0">
          {minimizable && (
            <button
              type="button"
              onClick={() => setMinimized(!minimized)}
              className="p-1 rounded-md text-[var(--color-text-secondary)] hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-accent)]"
              aria-label={minimized ? 'Expand' : 'Minimize'}
              style={{
                '--tw-ring-offset-color': 'var(--color-background)'
              } as React.CSSProperties}
            >
              {minimized ? (
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              ) : (
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                </svg>
              )}
            </button>
          )}
          
          {onHide && (
            <button
              type="button"
              onClick={onHide}
              className="p-1 rounded-md text-[var(--color-text-secondary)] hover:text-red-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              aria-label="Close"
              style={{
                '--tw-ring-offset-color': 'var(--color-background)'
              } as React.CSSProperties}
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>
      
      {/* Content */}
      {!minimized && (
        <div className={`p-3 sm:p-6 w-full overflow-x-auto ${contentClassName}`}>
          <div className="min-w-0">
            {children}
          </div>
        </div>
      )}
    </div>
  );
}