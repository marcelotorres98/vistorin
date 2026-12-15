"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/lib/useApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Campo, Secao } from "./form/primitivos";
import { AutoTextarea } from "@/components/ui/auto-textarea";

/**
 * Seções de encerramento do laudo: ART/RRT, constatações documentais e
 * Ressalvas e Condições Limitantes.
 *
 * Todas já iam para o PDF a partir de padrões — o perito é quem assina e
 * precisa poder ajustar cada uma. Em especial as Limitações: texto genérico
 * fixo não protege ninguém, é o oposto do propósito da seção.
 */

interface ConstatacaoDTO {
  id: string;
  texto: string;
  norma?: string;
  natureza: "ausencia" | "parcial" | "nao_apurado";
  removida: boolean;
}

interface EncerramentoDTO {
  constatacoes: ConstatacaoDTO[];
  limitacoesPadrao: string[];
  limitacoes: string;
  artRrt: string;
}

interface Props {
  laudoId: string | null;
}

export function EncerramentoLaudo({ laudoId }: Props) {
  const api = useApi();
  const [dados, setDados] = useState<EncerramentoDTO | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [artRrt, setArtRrt] = useState("");
  const [limitacoes, setLimitacoes] = useState("");
  const [removidas, setRemovidas] = useState<string[]>([]);
  const [tocado, setTocado] = useState(false);

  useEffect(() => {
    if (!laudoId) {
      setCarregando(false);
      return;
    }
    api
      .get<EncerramentoDTO>(`/api/laudos/${laudoId}/encerramento`)
      .then((d) => {
        setDados(d);
        setArtRrt(d.artRrt);
        setLimitacoes(d.limitacoes);
        setRemovidas(d.constatacoes.filter((c) => c.removida).map((c) => c.id));
      })
      .catch(() => toast.error("Não foi possível carregar as seções de encerramento."))
      .finally(() => setCarregando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [laudoId]);

  // Salva com debounce, como a conclusão.
  useEffect(() => {
    if (!tocado || !laudoId) return;
    const t = setTimeout(() => {
      api
        .put(`/api/laudos/${laudoId}`, {
          // null remove a chave no merge do backend; undefined sumiria no JSON
          // e o campo nunca seria limpo.
          conteudoGerado: {
            artRrt: artRrt.trim() || null,
            limitacoes: limitacoes.trim() || null,
            constatacoesRemovidas: removidas,
          },
        })
        .catch(() => toast.error("Não foi possível salvar as seções de encerramento."));
    }, 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artRrt, limitacoes, removidas]);

  function alternarConstatacao(id: string) {
    setTocado(true);
    setRemovidas((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]));
  }

  function usarPadraoComoBase() {
    if (!dados) return;
    setTocado(true);
    setLimitacoes(dados.limitacoesPadrao.join("\n"));
  }

  // O backend guarda as ressalvas como texto, uma por linha. A tela edita cada
  // uma em separado e reserializa — o formato persistido não muda.
  const itens = limitacoes.trim() ? limitacoes.split("\n") : [];
  const gravarItens = (novos: string[]) => {
    setTocado(true);
    setLimitacoes(novos.join("\n"));
  };
  const alterarItem = (i: number, valor: string) =>
    gravarItens(itens.map((x, j) => (j === i ? valor.replace(/\n/g, " ") : x)));
  const removerItem = (i: number) => gravarItens(itens.filter((_, j) => j !== i));
  const adicionarItem = () => gravarItens([...itens, ""]);

  if (!laudoId) {
    return (
      <div className="border border-dashed border-tinta/30 bg-white/60 p-5 text-[14px] text-cinza-700 rounded-lg">
        Salve o rascunho para editar as seções de encerramento do laudo.
      </div>
    );
  }

  if (carregando) {
    return (
      <div className="flex items-center gap-2 border border-fio bg-white p-5 text-[14px] text-cinza-700 rounded-lg">
        <Loader2 className="h-4 w-4 animate-spin" />
        Carregando seções de encerramento…
      </div>
    );
  }

  return (
    <>
      {/* --- ART / RRT --- */}
      <Secao titulo="ART / RRT" descricao="Identifica a responsabilidade técnica pelo serviço. Aparece na identificação e na assinatura do laudo.">
        <Campo rotulo="Número da ART ou do RRT" htmlFor="artRrt" className="max-w-md">
          <Input
            id="artRrt"
            value={artRrt}
            placeholder="Ex.: ART 0123456789012"
            onChange={(e) => {
              setTocado(true);
              setArtRrt(e.target.value);
            }}
          />
        </Campo>
      </Secao>

      {/* --- Constatações documentais --- */}
      {dados && dados.constatacoes.length > 0 && (
        <Secao
          titulo="Constatações documentais"
          descricao="Geradas a partir das respostas da etapa 2. Remova as que não se aplicam — elas saem do laudo, e você pode restaurá-las."
        >
          <ul className="space-y-2">
            {dados.constatacoes.map((c) => {
              const fora = removidas.includes(c.id);
              return (
                <li
                  key={c.id}
                  className={cn(
                    "flex items-start justify-between gap-3 border p-3.5 text-[14.5px] transition rounded-md",
                    fora ? "border-dashed border-fio bg-papel/40 opacity-60" : "border-fio bg-white",
                  )}
                >
                  <div className="min-w-0">
                    <p className={fora ? "line-through" : undefined}>{c.texto}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {c.natureza === "nao_apurado" && (
                        <span className="border border-dashed border-fio px-2 py-0.5 text-[12px] italic text-cinza-700 rounded-md">
                          Não apurado
                        </span>
                      )}
                      {c.norma && (
                        <span className="border border-fio bg-papel px-2 py-0.5 text-[12px] font-semibold text-aco-800 rounded-md">
                          {c.norma}
                        </span>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0"
                    onClick={() => alternarConstatacao(c.id)}
                    title={fora ? "Restaurar no laudo" : "Remover do laudo"}
                  >
                    {fora ? <RotateCcw /> : <Trash2 />}
                    {fora ? "Restaurar" : "Remover"}
                  </Button>
                </li>
              );
            })}
          </ul>
        </Secao>
      )}

      {/* --- Ressalvas e condições limitantes --- */}
      <Secao
        titulo="Ressalvas e condições limitantes"
        descricao={
          limitacoes.trim()
            ? "Seu texto substitui o padrão por completo. Cada caixa é uma ressalva do laudo."
            : "Sem texto próprio, o laudo usa o padrão abaixo. Acrescente o que for específico desta vistoria — é o que de fato protege quem assina."
        }
      >
        {!limitacoes.trim() && dados && (
          <div className="mb-4 border border-fio bg-papel/60 p-4 rounded-lg">
            <p className="vt-rotulo mb-2.5">Texto padrão que irá para o laudo</p>
            <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-snug text-cinza-800">
              {dados.limitacoesPadrao.map((i, n) => (
                <li key={n}>{i}</li>
              ))}
            </ul>
            <Button variant="outline" size="sm" className="mt-4 bg-white" onClick={usarPadraoComoBase}>
              Editar a partir do padrão
            </Button>
          </div>
        )}

        {/* Uma caixa por ressalva, não um bloco de texto cru: cada linha vira
            um item do laudo. */}
        {itens.length > 0 && (
          <ul className="mb-3 space-y-2">
            {itens.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-3 w-5 shrink-0 text-right font-display text-[12px] font-semibold tabular-nums text-cinza-600">
                  {i + 1}
                </span>
                <AutoTextarea
                  rows={2}
                  value={item}
                  alturaMaxima={200}
                  placeholder="Descreva a ressalva"
                  onChange={(e) => alterarItem(i, e.target.value)}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="mt-1 shrink-0 text-cinza-600 hover:bg-estado-erro/10 hover:text-estado-erro"
                  onClick={() => removerItem(i)}
                  title="Remover ressalva"
                  aria-label={`Remover ressalva ${i + 1}`}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={adicionarItem}>
            <Plus />
            Adicionar ressalva
          </Button>
          {limitacoes.trim() && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setTocado(true);
                setLimitacoes("");
              }}
            >
              <RotateCcw />
              Voltar ao texto padrão
            </Button>
          )}
        </div>
      </Secao>
    </>
  );
}
