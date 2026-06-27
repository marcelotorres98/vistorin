"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[global-error] erro de raiz:", error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0 }}>
        <div style={{ maxWidth: 560, margin: "64px auto", padding: "0 16px", textAlign: "center" }}>
          <h1 style={{ fontSize: 20, fontWeight: 600, color: "#1B2A4A" }}>
            Erro ao carregar a aplicação.
          </h1>
          <p style={{ marginTop: 8, fontSize: 14, color: "#475569", wordBreak: "break-word" }}>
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
      </body>
    </html>
  );
}
