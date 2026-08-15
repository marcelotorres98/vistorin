"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/lib/useApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AutoTextarea } from "@/components/ui/auto-textarea";

/**
 * Seções de encerramento do laudo: ART/RRT, constatações documentais e
 * Limitações e Ressalvas.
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
      <div className="rounded-md border border-border bg-navy-50 p-5 text-sm text-ink-secondary">
        Salve o rascunho para editar as seções de encerramento do laudo.
      </div>
    );
  }

  if (carregando) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-border bg-navy-50 p-5 text-sm text-ink-secondary">
        <Loader2 className="h-4 w-4 animate-spin" />
        Carregando seções de encerramento…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* --- ART / RRT --- */}
      <div className="rounded-md border border-border bg-navy-50 p-5">
        <Label htmlFor="artRrt" className="font-display font-semibold text-navy-900">
          ART / RRT
        </Label>
        <p className="mb-2 text-sm text-ink-secondary">
          Número da Anotação ou Registro de Responsabilidade Técnica deste laudo. Aparece no bloco
          de assinatura.
        </p>
        <Input
          id="artRrt"
          value={artRrt}
          placeholder="Ex.: ART 0123456789012"
          onChange={(e) => {
            setTocado(true);
            setArtRrt(e.target.value);
          }}
        />
      </div>

      {/* --- Constatações documentais --- */}
      {dados && dados.constatacoes.length > 0 && (
        <div className="rounded-md border border-border bg-navy-50 p-5">
          <h3 className="font-display font-semibold text-navy-900">Constatações documentais</h3>
          <p className="mb-3 text-sm text-ink-secondary">
            Geradas a partir das respostas da Etapa 2. Remova as que não se aplicam — elas saem do
            laudo, e você pode restaurá-las.
          </p>
          <ul className="space-y-2">
            {dados.constatacoes.map((c) => {
              const fora = removidas.includes(c.id);
              return (
                <li
                  key={c.id}
                  className={`rounded-md border p-3 text-sm transition ${
                    fora ? "border-dashed border-border bg-white/40 opacity-55" : "border-border bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className={fora ? "line-through" : ""}>{c.texto}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {c.natureza === "nao_apurado" && (
                          <span className="rounded-full border border-dashed border-border px-2 py-0.5 text-[11px] italic text-ink-secondary">
                            Não apurado
                          </span>
                        )}
                        {c.norma && (
                          <span className="rounded-full border border-border bg-navy-50 px-2 py-0.5 text-[11px] text-navy-900">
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
                      {fora ? <RotateCcw className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                      {fora ? "Restaurar" : "Remover"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* --- Limitações e ressalvas --- */}
      <div className="rounded-md border border-border bg-navy-50 p-5">
        <h3 className="font-display font-semibold text-navy-900">Limitações e ressalvas</h3>
        <p className="mb-3 text-sm text-ink-secondary">
          {limitacoes.trim()
            ? "Seu texto substitui o padrão por completo. Uma ressalva por linha."
            : "Sem texto próprio, o laudo usa o padrão abaixo. Acrescente o que for específico desta vistoria — é o que de fato protege quem assina."}
        </p>

        {!limitacoes.trim() && dados && (
          <div className="mb-3 rounded-md border border-border bg-white p-3">
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-secondary">
              Texto padrão que irá para o laudo
            </p>
            <ul className="list-disc space-y-1 pl-4 text-sm text-ink-secondary">
              {dados.limitacoesPadrao.map((i, n) => (
                <li key={n}>{i}</li>
              ))}
            </ul>
            <Button variant="outline" size="sm" className="mt-3" onClick={usarPadraoComoBase}>
              Editar a partir do padrão
            </Button>
          </div>
        )}

        {/* Uma caixa por ressalva, não um bloco de texto cru: cada linha vira
            um item do laudo, e a tela mostra isso em vez de pedir que o perito
            adivinhe onde quebrar. */}
        {itens.length > 0 && (
          <ul className="mb-2 space-y-2">
            {itens.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-2.5 w-5 shrink-0 text-right text-xs tabular-nums text-ink-secondary">
                  {i + 1}.
                </span>
                <AutoTextarea
                  value={item}
                  alturaMaxima={200}
                  placeholder="Descreva a ressalva"
                  onChange={(e) => alterarItem(i, e.target.value)}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-1 shrink-0 text-muted-foreground hover:text-destructive"
                  onClick={() => removerItem(i)}
                  title="Remover ressalva"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={adicionarItem}>
            <Plus className="h-4 w-4" />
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
              <RotateCcw className="h-4 w-4" />
              Voltar ao texto padrão
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
