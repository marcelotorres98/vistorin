"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[dashboard] erro ao renderizar:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <h1 className="font-display text-xl font-semibold text-navy-900">
        Algo deu errado ao carregar esta página.
      </h1>
      <p className="mt-2 text-sm text-ink-secondary">
        {error?.message || "Erro desconhecido."}
        {error?.digest ? ` (ref: ${error.digest})` : ""}
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          onClick={reset}
          className="rounded-sm bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Tentar novamente
        </button>
        <Link
          href="/"
          className="rounded-sm border border-border px-4 py-2 text-sm font-medium text-navy-900 hover:bg-navy-50"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
