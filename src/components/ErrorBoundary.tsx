"use client";
import React from "react";

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" style={{ padding: "1rem", margin: "1rem", border: "1px solid var(--app-border-strong, #2a3352)", borderRadius: "0.75rem", background: "var(--app-surface, #12172a)", color: "var(--app-text, #f5f6fc)", boxShadow: "0 1.125rem 2.5rem -1.5rem rgba(2,4,12,0.55)" }}>
          <div>Something went wrong. The page hit an error, but the app is still running.</div>
          <button onClick={() => this.setState({ hasError: false })} style={{ marginTop: "0.75rem", padding: "0.5rem 1rem", borderRadius: "0.625rem", background: "linear-gradient(135deg, #6065f0, #7a5af8)", color: "#fff", border: "none", cursor: "pointer" }}>
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
export default ErrorBoundary;