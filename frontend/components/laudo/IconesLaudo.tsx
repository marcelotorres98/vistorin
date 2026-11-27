import type { TipoLaudo } from "@/types/laudo";

interface Props {
  tipo: TipoLaudo;
  className?: string;
}

/**
 * Ícones sob medida dos tipos de laudo, extraídos da referência de design.
 *
 * Traço 1.4 e `stroke-linejoin: miter` — o canto vivo é o que os liga ao resto
 * do sistema; arredondar as junções desmancharia a linguagem de prancha
 * técnica. `currentColor` no traço, então o selo controla a cor.
 *
 * Exceção deliberada: a fissura do Laudo de Patologias é a única linha que não
 * herda a cor. Fica sempre em aço, com traço 2, porque é ela que nomeia o tipo.
 */
const PATHS: Record<TipoLaudo, React.ReactNode> = {
  // Documento com lupa
  "laudo-constatacao": (
    <>
      <path d="M5 2.5h9l5 5V21.5H5V2.5Z" />
      <path d="M14 2.5V8h5" />
      <circle cx="11" cy="14" r="3.2" />
      <path d="M13.4 16.4L16 19" />
    </>
  ),
  // Escudo com edificação dentro
  "vistoria-cautelar": (
    <>
      <path d="M12 2.2l8 2.8v7c0 5-3.4 8.4-8 9.8-4.6-1.4-8-4.8-8-9.8v-7l8-2.8Z" />
      <path d="M7.5 15.5V10L12 7l4.5 3v5.5h-9Z" />
    </>
  ),
  // Edifício com janelas e linha de solo
  "inspecao-predial": (
    <>
      <path d="M4 21V4h11v17" />
      <path d="M15 9h5v12" />
      <path d="M7 7.5h2M11 7.5h1M7 11h2M11 11h1M7 14.5h2M11 14.5h1M17.5 12.5h1M17.5 16h1" />
      <path d="M2.5 21h19" />
    </>
  ),
  // Casa com chave
  "entrega-imovel": (
    <>
      <path d="M2.6 11L12 2.8 21.4 11" />
      <path d="M5 12.6V21.2h14V12.6" />
      <path d="M9.6 15.4a2.3 2.3 0 1 0 2.6 2.6h4.2v-2.6h-1.6v1.3h-1.3v-1.3H9.6Z" />
    </>
  ),
  // Chave
  "vistoria-locacao": (
    <>
      <circle cx="8" cy="12" r="4.2" />
      <path d="M12.2 12h9.3M18.5 12v3.2M21.5 12v2.2" />
    </>
  ),
  // Edifício com marca de conferência
  "entrega-obra": (
    <>
      <path d="M4 21V4h10v17" />
      <path d="M7 7.5h1.5M10.5 7.5H12M7 11h1.5M10.5 11H12" />
      <path d="M14.5 15.5l2.5 2.5 4.5-5.5" />
      <path d="M2.5 21h19" />
    </>
  ),
  // Câmera
  "relatorio-fotografico": (
    <>
      <path d="M2.5 7h5l1.5-2.5h6L16.5 7h5v13.5h-19V7Z" />
      <circle cx="12" cy="13.5" r="4" />
    </>
  ),
  // Alvenaria com fissura
  "laudo-patologias": (
    <>
      <path d="M3 3.5h18v17H3v-17Z" />
      <path d="M3 9h18M3 15h18M9 3.5V9M15 9v6M9 15v5.5" />
      <path
        d="M12.6 3.5l-1.8 4 2.6 1.6-2.2 4.2 2.4 1.4-2 5.8"
        stroke="#5980a6"
        strokeWidth={2}
      />
    </>
  ),
  // Balança: perícia (laudo pericial).
  "laudo-pericial": (
    <>
      <path d="M12 3.5v16M7.5 20.5h9M4.5 6.5h15" />
      <path d="M6.5 6.5 3.5 13a3 3 0 0 0 6 0l-3-6.5ZM17.5 6.5l-3 6.5a3 3 0 0 0 6 0l-3-6.5Z" />
      <path d="M12 3.5v3" stroke="#5980a6" strokeWidth={2} />
    </>
  ),
};

export function IconeLaudo({ tipo, className }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinejoin="miter"
      className={className}
      aria-hidden
    >
      {PATHS[tipo]}
    </svg>
  );
}
