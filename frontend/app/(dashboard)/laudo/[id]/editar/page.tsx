"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import type { LaudoDB } from "@/types/laudo";
import { ENUM_PARA_TIPO, getTemplate } from "@/lib/templates";
import { useApi } from "@/lib/useApi";
import { FormularioEtapas } from "@/components/laudo/FormularioEtapas";

export default function EditarLaudoPage() {
  const { id } = useParams<{ id: string }>();
  const api = useApi();
  const [laudo, setLaudo] = useState<LaudoDB | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<LaudoDB>(`/api/laudos/${id}`)
      .then(setLaudo)
      .catch(() => setErro("Laudo não encontrado."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (erro) return <p className="text-ink-secondary">{erro}</p>;
  if (!laudo) return <p className="text-ink-secondary">Carregando…</p>;

  const template = getTemplate(ENUM_PARA_TIPO[laudo.tipo]);
  if (!template) return <p className="text-ink-secondary">Tipo de laudo desconhecido.</p>;

  return (
    <div className="mx-auto max-w-[1060px] space-y-6">
      <Link
        href={`/laudo/${id}`}
        className="inline-flex items-center gap-1 text-sm text-ink-secondary hover:text-navy-900"
      >
        <ChevronLeft className="h-4 w-4" />
        Voltar ao laudo
      </Link>
      <FormularioEtapas template={template} laudoInicial={laudo} />
    </div>
  );
}
