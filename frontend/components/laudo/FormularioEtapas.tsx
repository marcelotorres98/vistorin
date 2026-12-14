"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import type { LaudoDB, ObservacaoItem, Plano, Template } from "@/types/laudo";
import { TIPO_PARA_ENUM } from "@/lib/templates";
import { perfilDe, type PerfilLaudo } from "@/lib/modalidade";
import { useApi } from "@/lib/useApi";
import { mensagemDoErro } from "@/lib/api";
import { avisarPerfilAtualizado, usePerfil } from "@/lib/usePerfil";
import type { AcessoLaudo, OfertaConta } from "@/types/oferta";
import { OpcoesCompra } from "@/components/shared/OpcoesCompra";
import { FOTOS_TESTE } from "@/lib/planos";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EtapaDados, type DadosGeraisForm, type MapaForm } from "./EtapaDados";
import { EtapaEspecifica, type SecaoExtra } from "./EtapaEspecifica";
import { EditorCapitulos, EditorQuesitos } from "./EditorCapitulos";
import { capitulosPadrao, lerCapitulos, lerQuesitos } from "@/lib/pericial";
import { EditorCroqui } from "./EditorCroqui";
import { EtapaObservacoes } from "./EtapaObservacoes";
import { IconeLaudo } from "./IconesLaudo";
import type { ValorCampo } from "./CampoDinamico";

const N_PASSOS = 3;

/** A terceira etapa leva o nome dos itens do tipo: "Anomalias", "Ambientes"… */
function rotulosPassos(perfilTipo: PerfilLaudo, pericial: boolean): string[] {
  return pericial
    ? ["Dados gerais", "Perícia e capítulos", "Ocorrências e anexos"]
    : ["Dados gerais", "Campos específicos", perfilTipo.rotuloItemPlural];
}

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
  oferta?: OfertaConta;
}

interface LaudoResposta {
  id: string;
  acesso?: AcessoLaudo;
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
  // `perfil` (abaixo) é o perfil do usuário; este é o do tipo de laudo.
  const pericial = template.tipo === "laudo-pericial";
  const passos = rotulosPassos(perfilDe(template.tipo), pericial);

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
  const [respostas, setRespostas] = useState<Record<string, ValorCampo>>(() => {
    const r = (laudoInicial?.respostasTemplate as Record<string, ValorCampo>) ?? {};
    // Laudo pericial: os capítulos já nascem na ordem da norma (lib/pericial.ts).
    if (template.tipo === "laudo-pericial" && !Array.isArray(r.capitulos)) {
      return { ...r, capitulos: capitulosPadrao() as unknown as ValorCampo };
    }
    return r;
  });
  const [laudoId, setLaudoId] = useState<string | null>(laudoInicial?.id ?? null);
  const [salvando, setSalvando] = useState(false);
  const [plano, setPlano] = useState<Plano>("GRATUITO");
  /** O que este laudo permite — do laudo aberto ou da resposta da criação. */
  const [acesso, setAcesso] = useState<AcessoLaudo | null>(laudoInicial?.acesso ?? null);
  /** Sem assinatura, com teste e crédito: qual usar neste laudo. */
  const [preferencia, setPreferencia] = useState<"TESTE" | "AVULSO">("AVULSO");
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

  // Pré-preenche dados profissionais e plano a partir do perfil. Com nova
  // tentativa: falha ao carregar não pode virar "plano Gratuito" em silêncio.
  const { perfil, falhou: perfilFalhou } = usePerfil<PerfilResposta>();
  // A camada de rede já repete GET sozinha: a demora em confirmar o plano
  // também conta, não só a falha final. 1,5 s evita piscar numa carga normal.
  const [perfilDemorando, setPerfilDemorando] = useState(false);
  useEffect(() => {
    if (perfil) return;
    const t = setTimeout(() => setPerfilDemorando(true), 1500);
    return () => clearTimeout(t);
  }, [perfil]);
  useEffect(() => {
    if (!perfil) return;
    // O plano que vale é o do LAUDO (teste e avulso dão os recursos do Perito);
    // antes de o laudo existir, o de como ele vai nascer.
    setPlano(acesso?.plano ?? perfil.oferta?.planoNovoLaudo ?? perfil.plano);
    setDados((d) => ({
      ...d,
      nomeEngenheiro: d.nomeEngenheiro || perfil.nome || "",
      crea: d.crea || perfil.crea || "",
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfil]);
  useEffect(() => {
    if (acesso) setPlano(acesso.plano);
  }, [acesso]);

  const oferta = perfil?.oferta;
  /** Como este laudo vai nascer (só antes de existir). */
  const escolhe = !laudoId && Boolean(oferta?.testeDisponivel) && (oferta?.creditos.disponiveis ?? 0) > 0;
  const nasceraComo = laudoId ? null : escolhe ? preferencia : oferta?.novoLaudo ?? null;
  const semLiberacao = !laudoId && Boolean(oferta) && oferta?.novoLaudo === null;

  /**
   * Salvamento automático de verdade.
   *
   * O rodapé dizia "Rascunho salvo automaticamente", mas nada era salvo até
   * um clique em "Salvar"/"Próximo" — editar anomalias e fechar a aba perdia
   * o trabalho. Agora: com o laudo já criado, qualquer mudança é gravada
   * 1,5 s depois da última digitação, e o rodapé mostra o estado real.
   */
  const [autosave, setAutosave] = useState<"ocioso" | "pendente" | "salvando" | "salvo" | "erro" | "invalido">(
    "ocioso",
  );
  const primeiraRenderizacao = useRef(true);

  /*
   * Nova tentativa automática. Antes, uma falha (servidor reiniciando no
   * deploy, sinal ruim em campo) deixava "Não foi possível salvar" na tela até
   * a próxima edição — e quem parasse de digitar ali perdia o que fez.
   * Agora tenta de novo sozinho, com espera crescente, e na hora em que a
   * conexão volta. Sempre com o estado MAIS RECENTE do formulário.
   */
  const ESPERAS_MS = [3_000, 10_000, 30_000, 60_000];
  const payloadAtual = useRef(() => ({}) as Record<string, unknown>);
  const laudoIdAtual = useRef(laudoId);
  const tentativa = useRef(0);
  const timerRetry = useRef<ReturnType<typeof setTimeout> | null>(null);
  laudoIdAtual.current = laudoId;

  function cancelarRetry() {
    if (timerRetry.current) clearTimeout(timerRetry.current);
    timerRetry.current = null;
  }

  async function salvarAgora() {
    const id = laudoIdAtual.current;
    if (!id) return;
    cancelarRetry();
    setAutosave("salvando");
    try {
      await api.put(`/api/laudos/${id}`, payloadAtual.current());
      tentativa.current = 0;
      setAutosave("salvo");
    } catch (err) {
      // Erro do próprio dado não melhora repetindo: avisa e para. Sessão
      // expirada (401), timeout (408) e limite (429) são passageiros e repetem.
      if (err instanceof Error && /^API (400|404|409|413|422)\b/.test(err.message)) {
        setAutosave("invalido");
        return;
      }
      const espera = ESPERAS_MS[Math.min(tentativa.current, ESPERAS_MS.length - 1)];
      tentativa.current++;
      setAutosave("erro");
      timerRetry.current = setTimeout(salvarAgora, espera);
    }
  }

  useEffect(() => {
    if (primeiraRenderizacao.current) {
      primeiraRenderizacao.current = false;
      return;
    }
    if (!laudoId) return; // o laudo só existe depois do primeiro "Próximo"
    // Edição nova: a espera recomeça curta.
    cancelarRetry();
    tentativa.current = 0;
    setAutosave("pendente");
    const t = setTimeout(salvarAgora, 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [observacoes, dados, respostas, mapa]);

  // Conexão voltou com algo pendente: tenta já, sem esperar o próximo ciclo.
  useEffect(() => {
    const aoVoltar = () => {
      if (timerRetry.current) salvarAgora();
    };
    window.addEventListener("online", aoVoltar);
    return () => {
      window.removeEventListener("online", aoVoltar);
      cancelarRetry();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fechar a aba com alteração não gravada pede confirmação.
  useEffect(() => {
    if (autosave === "ocioso" || autosave === "salvo") return;
    const avisar = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [autosave]);

  /**
   * Payload do salvamento automático. Campos obrigatórios vazios (o perito
   * apagou o cliente para redigitar) ficam de fora em vez de derrubar o
   * salvamento das anomalias inteiro.
   */
  payloadAtual.current = payloadParcial;
  function payloadParcial(): Record<string, unknown> {
    return {
      ...(dados.cliente.trim() ? { cliente: dados.cliente } : {}),
      ...(dados.endereco.trim() ? { endereco: dados.endereco } : {}),
      ...(dados.dataVistoria ? { dataVistoria: dados.dataVistoria } : {}),
      cpfCnpj: dados.cpfCnpj || undefined,
      // crea/nomeEngenheiro ficam de fora: no backend eles atualizam o PERFIL,
      // e isso não deve acontecer a cada tecla — só no salvar explícito.
      latitude: mapa.latitude,
      longitude: mapa.longitude,
      imagemMapa: mapa.imagemMapa,
      respostasTemplate: respostas,
      observacoes,
    };
  }

  /** Capítulos e quesitos do laudo pericial, na etapa 2. */
  function secoesPericial(): SecaoExtra[] {
    const capitulos = lerCapitulos(respostas as Record<string, unknown>);
    const quesitos = lerQuesitos(respostas as Record<string, unknown>);
    const semResposta = quesitos.filter((q) => q.quesito.trim() && !q.resposta.trim()).length;
    return [
      {
        id: "capitulos",
        titulo: "Capítulos do laudo",
        descricao:
          "Na ordem da NBR 13752:2024 (7.3.3.4.8), com a orientação de cada um. Renomeie, reordene, exclua ou acrescente. Capítulo em branco não sai no PDF.",
        detalhe: `${capitulos.filter((c) => c.texto.trim()).length} de ${capitulos.length} com texto`,
        conteudo: (
          <EditorCapitulos
            capitulos={capitulos}
            onChange={(c) => atualizarResposta("capitulos", c as unknown as ValorCampo)}
          />
        ),
      },
      {
        id: "quesitos",
        titulo: "Quesitos",
        descricao: "Transcreva cada quesito e responda. O laudo não é emitido com quesito sem resposta (CPC, art. 473, IV).",
        detalhe: quesitos.length ? (semResposta ? `${semResposta} sem resposta` : `${quesitos.length} respondidos`) : undefined,
        pendente: semResposta > 0,
        conteudo: (
          <EditorQuesitos quesitos={quesitos} onChange={(q) => atualizarResposta("quesitos", q as unknown as ValorCampo)} />
        ),
      },
    ];
  }

  function atualizarDado(campo: keyof DadosGeraisForm, valor: string) {
    setDados((d) => ({ ...d, [campo]: valor }));
  }

  function atualizarResposta(id: string, valor: ValorCampo) {
    setRespostas((r) => ({ ...r, [id]: valor }));
  }

  function validarDados(): boolean {
    if (!dados.cliente.trim()) return falha("Informe o solicitante.");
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
          ...(escolhe ? { liberacao: preferencia } : {}),
        });
        setLaudoId(laudo.id);
        if (laudo.acesso) setAcesso(laudo.acesso);
        // Teste usado ou crédito consumido: o selo do topo muda.
        if (laudo.acesso && laudo.acesso.fonte !== "ASSINATURA") avisarPerfilAtualizado();
        cancelarRetry();
        setAutosave("salvo");
        return laudo.id;
      }
      await api.put<LaudoResposta>(`/api/laudos/${laudoId}`, payloadBase);
      cancelarRetry();
      setAutosave("salvo");
      return laudoId;
    } catch (err) {
      toast.error(mensagemDoErro(err) ?? (err instanceof Error ? err.message : "Erro ao salvar rascunho."));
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
    toast.success(editando ? "Alterações salvas." : "Rascunho salvo.");
    setPasso((p) => Math.min(p + 1, N_PASSOS - 1));
  }

  /** Salto direto pelo indicador de etapas, validando o que fica para trás. */
  async function irPara(alvo: number) {
    if (alvo === passo || salvando) return;
    if (alvo < passo) {
      setPasso(alvo);
      return;
    }
    if (passo === 0 && !validarDados()) return;
    if (passo <= 1 && alvo >= 2 && !validarEspecificos()) return;
    setSalvando(true);
    const id = await persistir();
    setSalvando(false);
    if (id) setPasso(alvo);
  }

  // Ao trocar de etapa, volta ao topo: antes a página ficava rolada no fim
  // (na seção de encerramento) e a primeira anomalia ficava fora da tela.
  const passoAnterior = useRef(passo);
  useEffect(() => {
    if (passoAnterior.current === passo) return;
    passoAnterior.current = passo;
    window.scrollTo({ top: 0 });
  }, [passo]);

  // Link direto para uma etapa/anomalia (?etapa=3&anomalia=<id>) — usado pelo
  // "Classificar agora" da tela de PDF. Só para laudo que já existe.
  useEffect(() => {
    if (!laudoInicial) return;
    const q = new URLSearchParams(window.location.search);
    const etapa = Number(q.get("etapa"));
    if (etapa >= 1 && etapa <= N_PASSOS) setPasso(etapa - 1);
    const anomalia = q.get("anomalia");
    if (anomalia) {
      // Espera a etapa renderizar antes de rolar até a ficha.
      setTimeout(() => {
        document
          .getElementById(`anomalia-${anomalia}`)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 400);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function salvarRascunho() {
    if (passo === 0 && !validarDados()) return;
    setSalvando(true);
    const id = await persistir();
    setSalvando(false);
    if (id) toast.success(editando ? "Alterações salvas." : "Rascunho salvo.");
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
    <div className="vt-form space-y-6">
      {/* Cabeçalho do formulário: o tipo de laudo e, na edição, o número. */}
      <div className="flex items-center gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-aco-900">
          <IconeLaudo tipo={template.tipo} className="h-5 w-5 text-papel" />
        </span>
        <div className="min-w-0">
          <p className="kicker">
            {editando ? "Editando" : "Novo laudo"}
            {laudoInicial?.numeroLaudo && (
              <span className="font-tech ml-2 text-aco-700">{laudoInicial.numeroLaudo}</span>
            )}
          </p>
          <h1 className="mt-1.5 font-display text-[28px] font-semibold leading-none tracking-[-0.015em] text-tinta">
            {template.nome}
          </h1>
        </div>
      </div>

      {/* Plano não confirmado: diz isso em vez de mostrar o formulário do
          Gratuito a quem é assinante. A busca se repete sozinha. */}
      {!perfil && (perfilFalhou || perfilDemorando) && (
        <p role="status" className="border border-warning/40 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
          {perfilFalhou
            ? "Não conseguimos confirmar o seu plano agora — tentando de novo. Você pode continuar preenchendo; os recursos do seu plano aparecem assim que a conexão voltar."
            : "Carregando o seu plano… Os recursos dele aparecem em instantes."}
        </p>
      )}
      {/* Oferta de 12/2026: como este laudo nasce (teste ou crédito), ou o
          aviso de que é preciso comprar — antes de a pessoa preencher tudo. */}
      {semLiberacao && (
        <div className="space-y-3 border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p>
            Você já usou o laudo de teste. Para criar um novo laudo, compre um laudo avulso (cartão ou
            Pix) ou assine o Perito.
          </p>
          <OpcoesCompra oferta={oferta} />
        </div>
      )}
      {escolhe && (
        <fieldset className="space-y-2 border border-fio bg-white p-4 text-sm">
          <legend className="px-1 font-medium text-tinta">Como usar este laudo</legend>
          <label className="vt-opt-row">
            <input
              type="radio"
              name="liberacao"
              className="vt-radio"
              checked={preferencia === "AVULSO"}
              onChange={() => setPreferencia("AVULSO")}
            />
            Usar 1 crédito ({oferta?.creditos.disponiveis} disponíveis): laudo completo, para emitir
          </label>
          <label className="vt-opt-row">
            <input
              type="radio"
              name="liberacao"
              className="vt-radio"
              checked={preferencia === "TESTE"}
              onChange={() => setPreferencia("TESTE")}
            />
            Usar o teste grátis: só prévia; dá para desbloquear depois com um crédito
          </label>
        </fieldset>
      )}
      {!escolhe && nasceraComo === "TESTE" && (
        <p className="border-l-4 border-l-aco bg-aco-100 px-4 py-3 text-sm text-aco-900">
          Este é o seu laudo de teste: todos os recursos do Perito, inclusive preencher a ficha pela
          foto (até {FOTOS_TESTE} fotos). No fim, você baixa uma prévia do PDF. Para emitir, desbloqueie
          este mesmo laudo com um crédito avulso ou assine o Perito — sem refazer nada.
        </p>
      )}
      {!escolhe && nasceraComo === "AVULSO" && (
        <p className="border-l-4 border-l-aco bg-aco-100 px-4 py-3 text-sm text-aco-900">
          Este laudo vai usar 1 dos seus {oferta?.creditos.disponiveis} créditos quando você salvar a
          primeira etapa. Se excluir o laudo antes de emitir, o crédito volta para a conta.
        </p>
      )}
      <Passos
        passos={passos}
        passoAtual={passo}
        clicavel={(i) => i < passo || Boolean(laudoId)}
        onIr={irPara}
      />

      <div className="pt-1">
        {passo === 0 && (
          <EtapaDados
            dados={dados}
            onChange={atualizarDado}
            plano={plano}
            planoConfirmado={Boolean(perfil)}
            mapa={mapa}
            onMapaChange={setMapa}
            // Fica com as respostas do laudo: entra no registro da emissão
            // sem mudar o banco (backend: complementoDoEndereco).
            complemento={typeof respostas.complemento === "string" ? respostas.complemento : ""}
            onComplementoChange={(v) => atualizarResposta("complemento", v)}
            enderecoTravado={Boolean(acesso?.enderecoTravado)}
          />
        )}
        {passo === 1 && (
          <EtapaEspecifica
            tipo={template.tipo}
            campos={template.campos}
            respostas={respostas}
            onChange={atualizarResposta}
            secoesExtras={pericial ? secoesPericial() : undefined}
            // Cautelar: o croqui (V e O) logo depois do endereço da obra.
            depoisDoCampo={(id) =>
              template.tipo === "vistoria-cautelar" && id === "enderecoObra" ? (
                <EditorCroqui
                  valor={typeof respostas.croqui === "string" ? respostas.croqui : undefined}
                  onChange={(v) => atualizarResposta("croqui", v)}
                  enderecoImovel={dados.endereco}
                  coordsImovel={
                    mapa.latitude != null && mapa.longitude != null
                      ? { lat: mapa.latitude, lng: mapa.longitude }
                      : null
                  }
                  enderecoObra={typeof respostas.enderecoObra === "string" ? respostas.enderecoObra : ""}
                />
              ) : null
            }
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
            escopoFotos={acesso?.fotos.escopo ?? (nasceraComo === "TESTE" || nasceraComo === "AVULSO" ? "laudo" : "mes")}
          />
        )}
      </div>

      {/* Barra de ações presa ao rodapé da janela: num formulário longo, o
          "Próximo" e o estado do salvamento ficam sempre à vista. */}
      <div className="sticky bottom-0 z-20 -mx-5 border-t border-fio-forte bg-papel/95 px-5 py-3 backdrop-blur md:-mx-8 md:px-8 lg:mx-0 lg:px-0">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Button
            variant="outline"
            onClick={() => setPasso((p) => Math.max(p - 1, 0))}
            disabled={passo === 0 || salvando}
          >
            <ChevronLeft />
            Voltar
          </Button>

          {/* Estado REAL do salvamento — nunca afirmar o que não aconteceu. */}
          <span
            role="status"
            aria-live="polite"
            className={cn(
              "order-last flex w-full items-center justify-center gap-2 text-[13px] sm:order-none sm:w-auto",
              autosave === "erro" || autosave === "invalido" ? "font-medium text-danger" : "text-cinza-700",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "h-1.5 w-1.5 shrink-0",
                !laudoId
                  ? "bg-cinza-400"
                  : autosave === "erro" || autosave === "invalido"
                    ? "bg-estado-erro"
                    : autosave === "pendente" || autosave === "salvando"
                      ? "animate-pulse bg-estado-rascunho"
                      : "bg-estado-gerado",
              )}
            />
            {!laudoId
              ? "O rascunho é criado ao avançar"
              : autosave === "pendente" || autosave === "salvando"
                ? "Salvando…"
                : autosave === "erro"
                  ? "Sem conexão com o servidor — tentando salvar de novo automaticamente"
                  : autosave === "invalido"
                    ? "Não foi possível salvar — confira os dados e clique em “Salvar rascunho”"
                    : autosave === "salvo"
                      ? "Alterações salvas"
                      : "Salvamento automático ativo"}
          </span>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={salvarRascunho} disabled={salvando}>
              Salvar rascunho
            </Button>
            {passo < 2 && (
              <Button variant="accent" onClick={avancar} disabled={salvando}>
                {`Próximo: ${passos[passo + 1].toLowerCase()}`}
                <ChevronRight />
              </Button>
            )}
            {passo === 2 && (
              <Button variant="accent" onClick={finalizar} disabled={salvando}>
                {editando ? "Salvar alterações" : "Salvar e gerar PDF"}
                <ChevronRight />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Stepper em régua de três células — não bolinhas ligadas por linha.
 *
 * A célula ativa é um campo escuro com o numeral em quadrado contornado; as
 * concluídas trazem a marca de conferência em verde; as futuras ficam em papel.
 * No celular vira uma célula só ("Etapa 2 de 3") com barra de progresso: três
 * células de 44px não cabem em 375px sem virar sopa de letrinhas.
 */
/**
 * Indicador de etapas. Etapas já visitadas — ou todas, depois que o rascunho
 * existe — são clicáveis: antes era preciso clicar "Próximo" duas vezes para
 * voltar às anomalias.
 */
function Passos({
  passos,
  passoAtual,
  clicavel,
  onIr,
}: {
  passos: string[];
  passoAtual: number;
  clicavel: (i: number) => boolean;
  onIr: (i: number) => void;
}) {
  return (
    <>
      <ol className="hidden border border-fio sm:grid sm:grid-cols-3">
        {passos.map((label, i) => {
          const concluido = i < passoAtual;
          const ativo = i === passoAtual;
          return (
            <li
              key={label}
              aria-current={ativo ? "step" : undefined}
              className={cn(
                "border-fio [&:not(:first-child)]:border-l",
                ativo ? "bg-aco-900" : "bg-papel",
              )}
            >
              <button
                type="button"
                onClick={() => onIr(i)}
                disabled={ativo || !clicavel(i)}
                className={cn(
                  "flex w-full items-center gap-3 px-4 py-3.5 text-left",
                  !ativo && clicavel(i) && "hover:bg-superficie",
                  "disabled:cursor-default",
                )}
              >
              <span
                className={cn(
                  "flex h-[30px] w-[30px] shrink-0 items-center justify-center border font-display text-[14px] font-semibold",
                  concluido && "border-estado-gerado bg-estado-gerado text-papel",
                  ativo && "border-aco-300 text-papel",
                  !concluido && !ativo && "border-fio text-cinza-600",
                )}
              >
                {concluido ? <Check className="h-4 w-4" strokeWidth={2.5} /> : i + 1}
              </span>
              <span className="min-w-0">
                <span
                  className={cn(
                    "block font-display text-[11px] uppercase leading-none tracking-[0.16em]",
                    concluido ? "text-estado-gerado" : ativo ? "text-aco-300" : "text-cinza-600",
                  )}
                >
                  {concluido ? "Concluída" : `Etapa ${i + 1} de ${passos.length}`}
                </span>
                <span
                  className={cn(
                    "mt-1 block truncate font-display text-[19px] font-semibold leading-[1.2]",
                    ativo ? "text-papel" : "text-tinta",
                  )}
                >
                  {label}
                </span>
              </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="border border-fio bg-aco-900 px-4 py-3.5 sm:hidden">
        <p className="font-display text-[11px] uppercase leading-none tracking-[0.16em] text-aco-300">
          Etapa {passoAtual + 1} de {passos.length}
        </p>
        <p className="mt-1.5 font-display text-[19px] font-semibold leading-none text-papel">
          {passos[passoAtual]}
        </p>
        <div className="mt-3 h-1 bg-papel/20">
          <div
            className="h-full bg-aco"
            style={{ width: `${((passoAtual + 1) / passos.length) * 100}%` }}
          />
        </div>
      </div>
    </>
  );
}
