import React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  variant?: 'default' | 'minimize' | 'maximize' | 'close';
  size?: 'sm' | 'md' | 'lg';
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, className = "", loading = false, disabled, variant = 'default', size = 'md', ...props }, ref) => {
    const getVariantClasses = () => {
      switch (variant) {
        case 'minimize':
          return 'w-5 h-5 bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 rounded-sm flex items-center justify-center transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50';
        case 'maximize':
          return 'w-5 h-5 bg-yellow-200 hover:bg-yellow-300 dark:bg-yellow-600 dark:hover:bg-yellow-500 rounded-sm flex items-center justify-center transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50';
        case 'close':
          return 'w-5 h-5 bg-red-200 hover:bg-red-300 dark:bg-red-600 dark:hover:bg-red-500 rounded-sm flex items-center justify-center transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50';
        default:
          return 'w-full py-2 font-semibold shadow-sm transition-all duration-200 focus:outline-none border rounded-lg bg-[var(--color-button-bg)] text-[var(--color-button-text)] border-[var(--color-button-border)] hover:bg-[var(--color-button-hover-bg)]';
      }
    };

    const getSizeClasses = () => {
      if (variant === 'default') return '';
      
      switch (size) {
        case 'sm':
          return 'w-4 h-4';
        case 'md':
          return 'w-5 h-5';
        case 'lg':
          return 'w-6 h-6';
        default:
          return 'w-5 h-5';
      }
    };

    const getIconSize = () => {
      switch (size) {
        case 'sm':
          return 'w-2 h-2';
        case 'md':
          return 'w-3 h-3';
        case 'lg':
          return 'w-4 h-4';
        default:
          return 'w-3 h-3';
      }
    };

    const renderIcon = () => {
      if (variant === 'default') return null;
      
      const iconSize = getIconSize();
      
      switch (variant) {
        case 'minimize':
          return (
            <svg
              className={iconSize}
              fill="currentColor"
              viewBox="0 0 20 20"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fillRule="evenodd"
                d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                clipRule="evenodd"
              />
            </svg>
          );
        case 'maximize':
          return (
            <svg
              className={iconSize}
              fill="currentColor"
              viewBox="0 0 20 20"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fillRule="evenodd"
                d="M3 4a1 1 0 011-1h4a1 1 0 010 2H6.414l2.293 2.293a1 1 0 11-1.414 1.414L5 6.414V8a1 1 0 01-2 0V4zm9 1a1 1 0 010-2h4a1 1 0 011 1v4a1 1 0 01-2 0V6.414l-2.293 2.293a1 1 0 11-1.414-1.414L13.586 5H12z"
                clipRule="evenodd"
              />
            </svg>
          );
        case 'close':
          return (
            <svg
              className={iconSize}
              fill="currentColor"
              viewBox="0 0 20 20"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          );
        default:
          return null;
      }
    };

    const baseClasses = getVariantClasses();
    const sizeClasses = variant !== 'default' ? getSizeClasses() : '';
    const combinedClasses = variant === 'default' ? baseClasses : `${baseClasses} ${sizeClasses}`;

    return (
      <button
        ref={ref}
        className={
          [
            combinedClasses,
            (disabled || loading ? "opacity-60 cursor-not-allowed" : variant === 'default' ? "hover:shadow-md" : ""),
            className,
          ].join(" ")
        }
        style={{
          ...(variant === 'default' ? { borderRadius: "var(--radius-lg)" } : {}),
          ...props.style,
        }}
        disabled={disabled || loading}
        {...props}
      >
        {loading && variant === 'default' ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-5 w-5" style={{ color: "var(--color-button-text)" }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
            Loading...
          </span>
        ) : variant !== 'default' ? (
          renderIcon()
        ) : (
          children
        )}
      </button>
    );
  }
);
Button.displayName = "Button";

export { Button };

// Shared class for table row dark background
export const TABLE_ROW_DARK = "bg-[var(--color-login-input-border)]"; 