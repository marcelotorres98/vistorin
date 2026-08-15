import { cn } from "@/lib/utils";

/**
 * Marca Vistorin — monograma V com a silhueta de um edifício na abertura e o
 * traço de conferência em aço.
 *
 * Regras do manual: o check é SEMPRE aço (#5980a6), nas duas versões; nunca
 * arredondar as pontas dos traços; abaixo de 24px de largura as janelas somem,
 * e aí se usa `semJanelas`.
 */
export function MarcaVistorin({
  tom = "escuro",
  largura = 34,
  className,
  semJanelas,
}: {
  /** `claro` = sobre campo escuro; `escuro` = sobre papel. */
  tom?: "claro" | "escuro";
  largura?: number;
  className?: string;
  semJanelas?: boolean;
}) {
  const tinta = tom === "claro" ? "#f2f2f3" : "#1d2d3d";
  const esconderJanelas = semJanelas ?? largura < 24;

  return (
    <svg
      viewBox="0 0 34 30"
      width={largura}
      height={(largura * 30) / 34}
      fill="none"
      role="img"
      aria-label="Vistorin"
      className={className}
    >
      <path d="M11.5 2h5v12h-5V2Z" fill="none" stroke={tinta} strokeWidth="1.2" strokeOpacity=".75" />
      {!esconderJanelas && (
        <path
          d="M12.8 4.4h2.4M12.8 6.6h2.4M12.8 8.8h2.4M12.8 11h2.4"
          stroke={tinta}
          strokeWidth="1"
          strokeOpacity=".45"
        />
      )}
      <path d="M0 2h6.8l6.7 18L20.2 2H27L16.9 28h-6.8L0 2Z" fill={tinta} />
      <path
        d="M9.4 13.4l4.2 5.4L22.4 4.6"
        stroke="#5980a6"
        strokeWidth="3.4"
        strokeLinecap="square"
        strokeLinejoin="miter"
        fill="none"
      />
    </svg>
  );
}

/** Marca + "VISTORIN" + "LAUDOS E INSPEÇÕES". */
export function LockupVistorin({
  tom = "escuro",
  className,
  comSubtitulo = true,
}: {
  tom?: "claro" | "escuro";
  className?: string;
  comSubtitulo?: boolean;
}) {
  const claro = tom === "claro";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <MarcaVistorin tom={tom} largura={34} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[21px] font-semibold leading-none tracking-[0.08em]",
            claro ? "text-papel" : "text-aco-900",
          )}
        >
          VISTORIN
        </span>
        {comSubtitulo && (
          <span
            className={cn(
              "mt-[3px] font-display text-[9.5px] leading-none tracking-[0.2em]",
              claro ? "text-aco-300" : "text-aco-700",
            )}
          >
            LAUDOS E INSPEÇÕES
          </span>
        )}
      </span>
    </span>
  );
}
