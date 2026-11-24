import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getTemplate } from "@/lib/templates";
import type { TipoLaudo } from "@/types/laudo";
import { FormularioEtapas } from "@/components/laudo/FormularioEtapas";

export default async function NovoLaudoTipoPage({
  params,
}: {
  params: Promise<{ tipo: string }>;
}) {
  const { tipo } = await params;
  const template = getTemplate(tipo as TipoLaudo);
  if (!template) notFound();

  return (
    <div className="mx-auto max-w-[1060px] space-y-6">
      <Link
        href="/novo-laudo"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-navy"
      >
        <ChevronLeft className="h-4 w-4" />
        Trocar tipo de laudo
      </Link>
      <FormularioEtapas template={template} />
    </div>
  );
}
