"use client";

import { useAuth } from "@clerk/nextjs";
import { useCallback, useMemo } from "react";
import { api } from "./api";

/**
 * Hook que injeta automaticamente o JWT do Clerk nas chamadas ao backend.
 */
export function useApi() {
  const { getToken } = useAuth();

  const token = useCallback(async () => (await getToken()) ?? undefined, [getToken]);

  return useMemo(
    () => ({
      get: async <T>(path: string) => api.get<T>(path, await token()),
      post: async <T>(path: string, body: unknown) => api.post<T>(path, body, await token()),
      postRepetivel: async <T>(path: string, body: unknown) =>
        api.postRepetivel<T>(path, body, await token()),
      put: async <T>(path: string, body: unknown) => api.put<T>(path, body, await token()),
      del: async <T>(path: string) => api.delete<T>(path, await token()),
      postArquivo: async <T>(path: string, arquivo: Blob, nome: string) =>
        api.postArquivo<T>(path, arquivo, nome, await token()),
      getBlob: async (path: string) => api.getBlob(path, await token()),
      postBlob: async (path: string, body: unknown) => api.postBlob(path, body, await token()),
    }),
    [token],
  );
}
