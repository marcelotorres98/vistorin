"use client";

import { useMemo } from "react";
import { useApi } from "./useApi";
import { uploadFoto, uploadFotoVistoria, type AssinaturaUpload } from "./cloudinary";

/** Envio de fotos já com a autorização do backend (usuário logado). */
export function useUpload() {
  const api = useApi();
  return useMemo(() => {
    const assinar = () => api.post<AssinaturaUpload>("/api/uploads/assinatura", {});
    return {
      uploadFoto: (file: File) => uploadFoto(file, assinar),
      uploadFotoVistoria: (file: File) => uploadFotoVistoria(file, assinar),
    };
  }, [api]);
}
