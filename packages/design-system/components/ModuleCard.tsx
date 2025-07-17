'use client';
import React, { useState } from "react";
export function ModuleCard({
  title,
  description,
  onHide,
  children,
}: {
  title: string;
  description?: string;
  onHide?: () => void;
  children: React.ReactNode;
}) {
  const [minimized, setMinimized] = useState(false);
  return (
    <section
      className="module-card"
      style={{
        width: "100%",
        maxWidth: 700,
        margin: "2rem auto",
        padding: 0,
        borderRadius: 16,
        background: "var(--color-card-bg)",
        overflow: "hidden",
      }}>
      <header
        style={{
          background: "var(--color-header-bg, #f5f6fa)",
          padding: "1.25rem 2rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div>
          <span style={{
            display: "inline-block",
            fontSize: "1.25rem",
            fontWeight: 700,
            color: "var(--color-header-text)",
            letterSpacing: 0.5,
            marginBottom: description ? 4 : 0,
            padding: "2px 12px",
            borderRadius: 8,
            background: "rgba(4,70,170,0.08)",
          }}>{title}</span>
          {description && (
            <p style={{ margin: 0, color: "var(---color-header-text)", fontSize: "1rem" }}>{description}</p>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center" }}>
          <button
            onClick={() => setMinimized((m) => !m)}
            aria-label={minimized ? "Expand" : "Minimize"}
            style={{
              width: 22,
              height: 22,
              borderRadius: "50%",
              background: "#ffbd2e",
              border: "1.5px solidrgb(4, 70, 170)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.2rem",
              fontWeight: 700,
              color: "#a15c00",
              marginLeft: "1rem",
              cursor: "pointer",
              padding: 0,
              boxSizing: "border-box"
            }}
          >
            <span style={{ position: "relative", top: -2 }}>–</span>
          </button>
          {onHide && (
            <button
              onClick={onHide}
              aria-label="Close"
              style={{
                background: "none",
                border: "none",
                fontSize: "1.5rem",
                cursor: "pointer",
                color: "var(--color-header-text)",
                marginLeft: "1rem"
              }}
            >
              ×
            </button>
          )}
        </div>
      </header>
      {!minimized && <div style={{ padding: "2rem" }}>{children}</div>}
    </section>
  );
} 