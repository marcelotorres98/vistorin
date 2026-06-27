"use client";

import { useEffect } from "react";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app] erro não tratado:", error);
  }, [error]);

  return (
    <div style={{ maxWidth: 520, margin: "64px auto", padding: "0 16px", textAlign: "center", fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 20, fontWeight: 600, color: "#1B2A4A" }}>
        Ocorreu um erro inesperado.
      </h1>
      <p style={{ marginTop: 8, fontSize: 14, color: "#475569" }}>
        {error?.message || "Erro desconhecido."}
        {error?.digest ? ` (ref: ${error.digest})` : ""}
      </p>
      <button
        onClick={reset}
        style={{ marginTop: 24, background: "#2563EB", color: "#fff", border: "none", borderRadius: 4, padding: "8px 16px", fontSize: 14, cursor: "pointer" }}
      >
        Tentar novamente
      </button>
    </div>
  );
}
