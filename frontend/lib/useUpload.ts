"use client";

import { useMemo } from "react";
import { useApi } from "./useApi";
import { assinadorComCache, uploadFoto, uploadFotoVistoria, type AssinaturaUpload } from "./cloudinary";

/** Envio de fotos já com a autorização do backend (usuário logado). */
export function useUpload() {
  const api = useApi();
  return useMemo(() => {
    // Uma autorização serve ao lote inteiro (ver assinadorComCache).
    const assinar = assinadorComCache((opcoes) =>
      api.post<AssinaturaUpload>("/api/uploads/assinatura", opcoes ?? {}),
    );
    return {
      uploadFoto: (file: File) => uploadFoto(file, assinar),
      uploadFotoVistoria: (file: File) => uploadFotoVistoria(file, assinar),
    };
  }, [api]);
}
