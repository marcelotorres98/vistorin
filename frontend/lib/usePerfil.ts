"use client";

import { useEffect, useRef, useState } from "react";
import { useApi } from "@/lib/useApi";

/**
 * Perfil do usuário (/api/usuarios/me) com nova tentativa automática.
 *
 * Antes cada tela fazia um GET único e, se ele falhasse (servidor reiniciando
 * no deploy, acordando do cold start), assumia o plano Gratuito em silêncio:
 * um assinante Perito via o mapa bloqueado e selos de upgrade até recarregar.
 * Agora a falha é visível (`falhou`) e a busca se repete até dar certo.
 */
const ESPERAS_MS = [2_000, 5_000, 10_000, 20_000, 30_000];

/**
 * Créditos e assinatura mudam no meio da sessão (compra, uso de crédito). Quem
 * muda avisa por aqui, e todo usePerfil aberto — o selo do topo inclusive —
 * busca de novo.
 */
const EVENTO_PERFIL = "vistorin:perfil-atualizado";
export function avisarPerfilAtualizado() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENTO_PERFIL));
}

export function usePerfil<T>(): { perfil: T | null; falhou: boolean } {
  const api = useApi();
  const [perfil, setPerfil] = useState<T | null>(null);
  const [falhou, setFalhou] = useState(false);
  const tentativa = useRef(0);

  useEffect(() => {
    let ativo = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const buscar = () => {
      api
        .get<T>("/api/usuarios/me")
        .then((p) => {
          if (!ativo) return;
          setPerfil(p);
          setFalhou(false);
        })
        .catch(() => {
          if (!ativo) return;
          setFalhou(true);
          const espera = ESPERAS_MS[Math.min(tentativa.current, ESPERAS_MS.length - 1)];
          tentativa.current++;
          timer = setTimeout(buscar, espera);
        });
    };
    buscar();

    // Conexão voltou: tenta já.
    const aoVoltar = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
        buscar();
      }
    };
    window.addEventListener("online", aoVoltar);
    window.addEventListener(EVENTO_PERFIL, buscar);
    return () => {
      ativo = false;
      if (timer) clearTimeout(timer);
      window.removeEventListener("online", aoVoltar);
      window.removeEventListener(EVENTO_PERFIL, buscar);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { perfil, falhou };
}
