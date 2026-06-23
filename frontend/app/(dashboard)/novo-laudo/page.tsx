import { SeletorTipo } from "@/components/laudo/SeletorTipo";

export default function NovoLaudoPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-semibold text-navy-900">Novo laudo</h1>
        <p className="text-ink-secondary">
          Selecione o tipo de laudo que deseja elaborar.
        </p>
      </div>
      <SeletorTipo />
    </div>
  );
}
