import { SeletorTipo } from "@/components/laudo/SeletorTipo";

export default function NovoLaudoPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-[32px] font-semibold tracking-[-0.02em] text-tinta">Novo laudo</h1>
        <p className="text-cinza-700">
          Selecione o tipo de laudo que deseja elaborar.
        </p>
      </div>
      <SeletorTipo />
    </div>
  );
}
