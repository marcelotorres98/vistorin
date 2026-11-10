const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export interface PostResumo {
  slug: string;
  titulo: string;
  descricao: string;
  categoria: string;
  tempoLeituraMin: number;
  criadoEm: string;
}

export interface Post extends PostResumo {
  conteudoMarkdown: string;
  palavraChave: string;
  atualizadoEm: string;
}

// Rótulos amigáveis das categorias usadas na geração dos artigos.
export const CATEGORIAS: Record<string, string> = {
  "vistoria-cautelar": "Vistoria Cautelar",
  "inspecao-predial": "Inspeção Predial",
  "laudo-constatacao": "Laudo de Constatação",
  // Categoria legada: os artigos antigos de entrega tratam de entrega de obra.
  "entrega-imovel": "Entrega de Obra",
  "vistoria-locacao": "Vistoria de Locação",
  "entrega-obra": "Entrega de Obra",
  "relatorio-fotografico": "Relatório Fotográfico",
  patologias: "Patologias",
  geral: "Geral",
};

export function rotuloCategoria(cat: string): string {
  return CATEGORIAS[cat] ?? cat;
}

export function formatarData(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

// Revalida a cada 10 min: o blog muda pouco e evita bater no backend
// (que pode estar em cold start) a cada visita.
const REVALIDATE = 600;

export async function listarPosts(): Promise<PostResumo[]> {
  try {
    const res = await fetch(`${API_URL}/api/blog`, { next: { revalidate: REVALIDATE } });
    if (!res.ok) return [];
    return (await res.json()) as PostResumo[];
  } catch (err) {
    console.error("[blog] falha ao listar posts:", err);
    return [];
  }
}

export async function buscarPost(slug: string): Promise<Post | null> {
  try {
    const res = await fetch(`${API_URL}/api/blog/${encodeURIComponent(slug)}`, {
      next: { revalidate: REVALIDATE },
    });
    if (!res.ok) return null;
    return (await res.json()) as Post;
  } catch (err) {
    console.error("[blog] falha ao buscar post:", err);
    return null;
  }
}
