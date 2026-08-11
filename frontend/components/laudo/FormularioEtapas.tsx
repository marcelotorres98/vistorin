"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check } from "lucide-react";
import type { LaudoDB, ObservacaoItem, Plano, Template } from "@/types/laudo";
import { TIPO_PARA_ENUM } from "@/lib/templates";
import { useApi } from "@/lib/useApi";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EtapaDados, type DadosGeraisForm, type MapaForm } from "./EtapaDados";
import { EtapaEspecifica } from "./EtapaEspecifica";
import { EtapaObservacoes } from "./EtapaObservacoes";
import { IconeLaudo } from "./IconesLaudo";
import type { ValorCampo } from "./CampoDinamico";

const PASSOS = ["Dados gerais", "Campos específicos", "Observações"];

function novoId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `obs-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const dadosVazios: DadosGeraisForm = {
  cliente: "",
  cpfCnpj: "",
  endereco: "",
  dataVistoria: "",
  nomeEngenheiro: "",
  crea: "",
};

interface PerfilResposta {
  nome?: string | null;
  crea?: string | null;
  plano: Plano;
}

interface LaudoResposta {
  id: string;
}

export function FormularioEtapas({
  template,
  laudoInicial,
}: {
  template: Template;
  laudoInicial?: LaudoDB;
}) {
  const api = useApi();
  const router = useRouter();
  const editando = Boolean(laudoInicial);

  const [passo, setPasso] = useState(0);
  const [dados, setDados] = useState<DadosGeraisForm>(() =>
    laudoInicial
      ? {
          cliente: laudoInicial.cliente ?? "",
          cpfCnpj: laudoInicial.cpfCnpj ?? "",
          endereco: laudoInicial.endereco ?? "",
          dataVistoria: laudoInicial.dataVistoria?.slice(0, 10) ?? "",
          nomeEngenheiro: "",
          crea: "",
        }
      : dadosVazios,
  );
  const [respostas, setRespostas] = useState<Record<string, ValorCampo>>(
    () => (laudoInicial?.respostasTemplate as Record<string, ValorCampo>) ?? {},
  );
  const [laudoId, setLaudoId] = useState<string | null>(laudoInicial?.id ?? null);
  const [salvando, setSalvando] = useState(false);
  const [plano, setPlano] = useState<Plano>("GRATUITO");
  const [mapa, setMapa] = useState<MapaForm>(() =>
    laudoInicial
      ? {
          latitude: laudoInicial.latitude ?? undefined,
          longitude: laudoInicial.longitude ?? undefined,
          imagemMapa: laudoInicial.imagemMapa ?? undefined,
        }
      : {},
  );
  const [observacoes, setObservacoes] = useState<ObservacaoItem[]>(() =>
    laudoInicial?.observacoes?.length ? laudoInicial.observacoes : [{ id: novoId(), texto: "" }],
  );

  // Pré-preenche dados profissionais e plano a partir do perfil
  useEffect(() => {
    api
      .get<PerfilResposta>("/api/usuarios/me")
      .then((perfil) => {
        setPlano(perfil.plano);
        setDados((d) => ({
          ...d,
          nomeEngenheiro: d.nomeEngenheiro || perfil.nome || "",
          crea: d.crea || perfil.crea || "",
        }));
      })
      .catch(() => {
        /* perfil será preenchido manualmente */
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function atualizarDado(campo: keyof DadosGeraisForm, valor: string) {
    setDados((d) => ({ ...d, [campo]: valor }));
  }

  function atualizarResposta(id: string, valor: ValorCampo) {
    setRespostas((r) => ({ ...r, [id]: valor }));
  }

  function validarDados(): boolean {
    if (!dados.cliente.trim()) return falha("Informe o cliente.");
    if (!dados.endereco.trim()) return falha("Informe o endereço.");
    if (!dados.dataVistoria) return falha("Informe a data da vistoria.");
    return true;
  }

  function validarEspecificos(): boolean {
    for (const campo of template.campos) {
      const v = respostas[campo.id];
      const vazio = Array.isArray(v) ? v.length === 0 : !v || !String(v).trim();

      if (campo.obrigatorio && vazio) {
        return falha(`Preencha o campo obrigatório: ${campo.label}.`);
      }

      // Faixa numérica — impede que idade/ano e afins sigam para o PDF.
      if (campo.tipo === "numero" && !vazio) {
        const n = Number(String(v).trim());
        if (!Number.isFinite(n)) return falha(`${campo.label}: informe um número.`);
        if (campo.min != null && n < campo.min) {
          return falha(`${campo.label}: valor mínimo é ${campo.min}.`);
        }
        if (campo.max != null && n > campo.max) {
          return falha(`${campo.label}: valor máximo é ${campo.max}.`);
        }
      }
    }
    return true;
  }

  function falha(msg: string): false {
    toast.error(msg);
    return false;
  }

  // Cria (ou atualiza) o rascunho no banco. Retorna o id ou null.
  async function persistir(): Promise<string | null> {
    const payloadBase = {
      cliente: dados.cliente,
      cpfCnpj: dados.cpfCnpj || undefined,
      endereco: dados.endereco,
      dataVistoria: dados.dataVistoria,
      crea: dados.crea || undefined,
      nomeEngenheiro: dados.nomeEngenheiro || undefined,
      latitude: mapa.latitude,
      longitude: mapa.longitude,
      imagemMapa: mapa.imagemMapa,
      respostasTemplate: respostas,
      observacoes,
    };

    try {
      if (!laudoId) {
        const laudo = await api.post<LaudoResposta>("/api/laudos", {
          ...payloadBase,
          tipo: TIPO_PARA_ENUM[template.tipo],
        });
        setLaudoId(laudo.id);
        return laudo.id;
      }
      await api.put<LaudoResposta>(`/api/laudos/${laudoId}`, payloadBase);
      return laudoId;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar rascunho.");
      return null;
    }
  }

  async function avancar() {
    if (passo === 0 && !validarDados()) return;
    if (passo === 1 && !validarEspecificos()) return;
    setSalvando(true);
    const id = await persistir();
    setSalvando(false);
    if (!id) return;
    toast.success("Rascunho salvo.");
    setPasso((p) => Math.min(p + 1, PASSOS.length - 1));
  }

  async function salvarRascunho() {
    if (passo === 0 && !validarDados()) return;
    setSalvando(true);
    const id = await persistir();
    setSalvando(false);
    if (id) toast.success("Rascunho salvo.");
  }

  async function finalizar() {
    setSalvando(true);
    const id = await persistir();
    setSalvando(false);
    if (!id) return;
    toast.success(editando ? "Alterações salvas." : "Laudo salvo.");
    router.push(editando ? `/laudo/${id}` : `/laudo/${id}/preview`);
  }

  return (
    <div className="space-y-6">
      <Passos passoAtual={passo} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconeLaudo tipo={template.tipo} className="h-5 w-5 text-accent" />
            {template.nome}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {passo === 0 && (
            <EtapaDados
              dados={dados}
              onChange={atualizarDado}
              plano={plano}
              mapa={mapa}
              onMapaChange={setMapa}
            />
          )}
          {passo === 1 && (
            <EtapaEspecifica
              campos={template.campos}
              respostas={respostas}
              onChange={atualizarResposta}
            />
          )}
          {passo === 2 && (
            <EtapaObservacoes
              observacoes={observacoes}
              plano={plano}
              template={template}
              laudoId={laudoId}
              conclusaoInicial={laudoInicial?.conteudoGerado?.conclusao ?? ""}
              onChange={setObservacoes}
            />
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => setPasso((p) => Math.max(p - 1, 0))}
          disabled={passo === 0 || salvando}
        >
          Voltar
        </Button>

        <div className="flex gap-2">
          <Button variant="ghost" onClick={salvarRascunho} disabled={salvando}>
            Salvar rascunho
          </Button>
          {passo < 2 && (
            <Button variant="accent" onClick={avancar} disabled={salvando}>
              Próximo
            </Button>
          )}
          {passo === 2 && (
            <Button variant="accent" onClick={finalizar} disabled={salvando}>
              {editando ? "Salvar alterações" : "Salvar e gerar PDF"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Passos({ passoAtual }: { passoAtual: number }) {
  return (
    <ol className="flex items-center">
      {PASSOS.map((label, i) => {
        const concluido = i < passoAtual;
        const ativo = i === passoAtual;
        return (
          <li key={label} className="flex flex-1 items-center last:flex-none">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-tech text-sm font-medium",
                  concluido && "border-success bg-success text-white",
                  ativo && "border-accent bg-accent text-white",
                  !concluido && !ativo && "border-border text-ink-muted",
                )}
              >
                {concluido ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <span
                className={cn(
                  "hidden text-sm sm:inline",
                  ativo ? "font-medium text-navy-900" : "text-ink-secondary",
                )}
              >
                {label}
              </span>
            </div>
            {i < PASSOS.length - 1 && (
              <div
                className={cn(
                  "mx-3 h-px flex-1",
                  i < passoAtual ? "bg-success" : "bg-border",
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
