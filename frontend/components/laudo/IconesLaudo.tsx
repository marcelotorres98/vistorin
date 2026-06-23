import type { TipoLaudo } from "@/types/laudo";

interface Props {
  tipo: TipoLaudo;
  className?: string;
}

// Ícones técnicos — stroke 1.5, sem fill, currentColor.
const PATHS: Record<TipoLaudo, React.ReactNode> = {
  "laudo-constatacao": (
    <>
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7" />
      <path d="M14 3v4a1 1 0 0 0 1 1h4" />
      <circle cx="15.5" cy="14.5" r="3" />
      <path d="m20 19-2.2-2.2" />
    </>
  ),
  "vistoria-cautelar": (
    <>
      <rect x="3" y="13" width="18" height="8" rx="1" />
      <path d="M3 17h18" />
      <path d="M12 2.5 7.5 10.5h9z" />
      <path d="M12 5.5v2.5" />
      <path d="M12 9.4v.1" />
    </>
  ),
  "inspecao-predial": (
    <>
      <path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16" />
      <path d="M3 21h13" />
      <path d="M7 8h2M7 12h2M11 8h1M11 12h1" />
      <path d="m16 16 2 2 4-4" />
    </>
  ),
  "entrega-imovel": (
    <>
      <path d="M3 11 12 4l5 3.9" />
      <path d="M5 10v10h6" />
      <circle cx="17" cy="15" r="3" />
      <path d="m19.1 17.1 2.4 2.4-1.2 1.2" />
      <path d="m20.3 18.3-1 1" />
    </>
  ),
  "relatorio-fotografico": (
    <>
      <path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  "laudo-patologias": (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m20 20-4.7-4.7" />
      <path d="M8 9.5c1 .6 1.4 1.8 2.4 1.2s1.2-1.8 2.6-1" />
    </>
  ),
};

export function IconeLaudo({ tipo, className }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {PATHS[tipo]}
    </svg>
  );
}
