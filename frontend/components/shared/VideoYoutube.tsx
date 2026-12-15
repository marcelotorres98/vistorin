"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * Vídeo do YouTube com "fachada": até o clique, a página mostra só a capa
 * (imagem local, ~70 KB) e um botão. O player do YouTube (~1 MB de scripts,
 * cookies de terceiros) só carrega quando o visitante pede — a landing não fica
 * mais lenta nem chama o Google antes da hora.
 */
export function VideoYoutube({
  id,
  titulo,
  capa,
}: {
  id: string;
  titulo: string;
  capa: string;
}) {
  const [tocando, setTocando] = useState(false);

  return (
    <div className="relative aspect-video w-full overflow-hidden border border-papel/20 bg-aco-900 shadow-[0_24px_60px_-20px_rgba(0,0,0,.55)] rounded-lg">
      {tocando ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`}
          title={titulo}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setTocando(true)}
          aria-label={`Assistir ao vídeo: ${titulo}`}
          className="group absolute inset-0 h-full w-full"
        >
          <Image
            src={capa}
            alt=""
            fill
            sizes="(min-width: 1024px) 960px, 100vw"
            className="object-cover"
          />
          <span
            aria-hidden
            className="absolute left-1/2 top-1/2 flex h-[72px] w-[104px] -translate-x-1/2 -translate-y-1/2 items-center justify-center bg-aco-900/90 ring-1 ring-papel/40 transition group-hover:bg-aco group-focus-visible:bg-aco"
          >
            <svg viewBox="0 0 24 24" className="ml-1 h-9 w-9 fill-papel">
              <path d="M7 4.5v15l13-7.5-13-7.5Z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
