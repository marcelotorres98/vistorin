"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { cloudinaryLoader } from "@/lib/imagemCloudinary";
import { toast } from "sonner";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import type { Plano } from "@/types/laudo";
import { useApi } from "@/lib/useApi";
import { evento, PRECO_PLANO } from "@/lib/analytics";
import { useUpload } from "@/lib/useUpload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SeloPlano, temPlano } from "@/components/shared/PlanoGate";
import { PlanoBadge } from "@/components/shared/PlanoBadge";
import { IdentidadePdf } from "@/components/shared/IdentidadePdf";

interface Limites {
  laudosPorMes: number | null;
}

interface Perfil {
  nome?: string | null;
  email: string;
  crea?: string | null;
  formacao?: string | null;
  empresaNome?: string | null;
  empresaCnpj?: string | null;
  empresaRegistro?: string | null;
  emitirComoEmpresa?: boolean | null;
  corMarca?: string | null;
  contatoTelefone?: string | null;
  contatoEmail?: string | null;
  contatoSite?: string | null;
  contatoEndereco?: string | null;
  plano: Plano;
  logoUrl?: string | null;
  carimboUrl?: string | null;
  laudosMes: number;
  mesReferencia?: string | null;
  planoValidoAte?: string | null;
  stripeCustomerId?: string | null;
  limites: Limites;
}

export default function ConfiguracoesPage() {
  const api = useApi();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [nome, setNome] = useState("");
  const [crea, setCrea] = useState("");
  const [formacao, setFormacao] = useState("");
  const [empresaNome, setEmpresaNome] = useState("");
  const [empresaCnpj, setEmpresaCnpj] = useState("");
  const [empresaRegistro, setEmpresaRegistro] = useState("");
  const [emitirComoEmpresa, setEmitirComoEmpresa] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [redirecionando, setRedirecionando] = useState(false);

  useEffect(() => {
    api
      .get<Perfil>("/api/usuarios/me")
      .then((p) => {
        setPerfil(p);
        setNome(p.nome ?? "");
        setCrea(p.crea ?? "");
        setFormacao(p.formacao ?? "");
        setEmpresaNome(p.empresaNome ?? "");
        setEmpresaCnpj(p.empresaCnpj ?? "");
        setEmpresaRegistro(p.empresaRegistro ?? "");
        setEmitirComoEmpresa(Boolean(p.emitirComoEmpresa));
      })
      .catch(() => toast.error("Não foi possível carregar o perfil."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function salvarPerfil() {
    setSalvando(true);
    try {
      await api.put("/api/usuarios/me", { nome, crea, formacao: formacao.trim() });
      toast.success("Perfil atualizado.");
    } catch {
      toast.error("Erro ao salvar perfil.");
    } finally {
      setSalvando(false);
    }
  }

  async function salvarEmitente() {
    setSalvando(true);
    try {
      await api.put("/api/usuarios/me", {
        empresaNome,
        empresaCnpj,
        empresaRegistro,
        emitirComoEmpresa,
      });
      setPerfil((p) => (p ? { ...p, empresaNome, empresaCnpj, empresaRegistro, emitirComoEmpresa } : p));
      toast.success(
        emitirComoEmpresa
          ? "Os próximos laudos sairão em nome da empresa."
          : "Os próximos laudos sairão em seu nome.",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar o emitente.");
    } finally {
      setSalvando(false);
    }
  }

  async function definirImagem(campo: "logoUrl" | "carimboUrl", url: string | null) {
    try {
      await api.put("/api/usuarios/me", { [campo]: url });
      setPerfil((p) => (p ? { ...p, [campo]: url } : p));
      toast.success(url ? "Imagem atualizada." : "Imagem removida.");
    } catch {
      toast.error("Erro ao salvar imagem.");
    }
  }

  async function assinar(plano: "PROFISSIONAL" | "PERITO") {
    setRedirecionando(true);
    try {
      const { url } = await api.post<{ url: string }>("/api/stripe/create-checkout-session", { plano });
      evento("begin_checkout", { currency: "BRL", value: PRECO_PLANO[plano], items: [{ item_name: plano }] });
      window.location.href = url;
    } catch {
      toast.error("Não foi possível iniciar o checkout. Verifique a configuração do Stripe.");
      setRedirecionando(false);
    }
  }

  async function gerenciarAssinatura() {
    setRedirecionando(true);
    try {
      const { url } = await api.get<{ url: string }>("/api/stripe/portal");
      window.location.href = url;
    } catch {
      toast.error("Não foi possível abrir o portal de assinatura.");
      setRedirecionando(false);
    }
  }

  const mesAtual = new Date().toISOString().slice(0, 7);
  const usados = perfil?.mesReferencia === mesAtual ? perfil.laudosMes : 0;
  const limite = perfil?.limites?.laudosPorMes;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-display text-[32px] font-semibold tracking-[-0.02em] text-tinta">Configurações</h1>

      {/* Perfil profissional */}
      <Card>
        <CardHeader>
          <CardTitle>Perfil profissional</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Nome completo</Label>
            <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Seu nome" />
          </div>
          {/* A NBR 13752:2024 pede, no laudo, nome, graduação e registro de
              quem assina. Sai na identificação e abaixo da assinatura. */}
          <div className="space-y-2">
            <Label htmlFor="formacao">Formação</Label>
            <Input
              id="formacao"
              list="formacoes"
              value={formacao}
              onChange={(e) => setFormacao(e.target.value)}
              placeholder="Ex.: Engenheiro Civil"
              maxLength={120}
            />
            <datalist id="formacoes">
              <option value="Engenheiro Civil" />
              <option value="Engenheira Civil" />
              <option value="Arquiteto e Urbanista" />
              <option value="Arquiteta e Urbanista" />
            </datalist>
            <p className="text-xs text-cinza-700">
              Sai no laudo junto ao seu nome e registro, como pede a ABNT NBR 13752.
            </p>
          </div>
          <div className="space-y-2">
            <Label>CREA / CAU</Label>
            <Input
              value={crea}
              onChange={(e) => setCrea(e.target.value)}
              placeholder="Ex: CREA-SP 1234567"
              className="font-tech"
            />
          </div>
          <div className="space-y-2">
            <Label>E-mail</Label>
            <Input value={perfil?.email ?? ""} disabled />
          </div>
          <Button variant="accent" onClick={salvarPerfil} disabled={salvando || !perfil}>
            Salvar alterações
          </Button>
        </CardContent>
      </Card>

      {/* Emitente — pessoa física ou jurídica (Profissional+) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center justify-between gap-2">
            Emitente do laudo
            {!temPlano(perfil?.plano ?? "GRATUITO", "PROFISSIONAL") && (
              <SeloPlano planoNecessario="PROFISSIONAL" texto="Emitir pela empresa · plano Profissional" />
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm text-cinza-700">
            O laudo pode sair em nome próprio ou em nome da sua empresa. Em qualquer caso a
            assinatura continua sendo sua — a responsabilidade técnica é do profissional
            habilitado, não da pessoa jurídica.
          </p>

          <fieldset className="space-y-1">
            <legend className="sr-only">Em nome de quem o laudo é emitido</legend>
            <label className="vt-opt-row">
              <input
                type="radio"
                name="emitente"
                className="vt-radio"
                checked={!emitirComoEmpresa}
                onChange={() => setEmitirComoEmpresa(false)}
              />
              Em nome próprio — {perfil?.nome || "seu nome"}
            </label>
            <label className="vt-opt-row">
              <input
                type="radio"
                name="emitente"
                className="vt-radio"
                checked={emitirComoEmpresa}
                disabled={!temPlano(perfil?.plano ?? "GRATUITO", "PROFISSIONAL")}
                onChange={() => setEmitirComoEmpresa(true)}
              />
              Em nome da empresa
            </label>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="empresaNome">Razão social</Label>
              <Input
                id="empresaNome"
                value={empresaNome}
                placeholder="Ex.: Torres Engenharia Ltda"
                onChange={(e) => setEmpresaNome(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="empresaCnpj">CNPJ</Label>
              <Input
                id="empresaCnpj"
                value={empresaCnpj}
                placeholder="00.000.000/0001-00"
                onChange={(e) => setEmpresaCnpj(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="empresaRegistro">Registro da empresa no CREA/CAU</Label>
              <Input
                id="empresaRegistro"
                value={empresaRegistro}
                placeholder="Ex.: CREA-DF 9788"
                onChange={(e) => setEmpresaRegistro(e.target.value)}
              />
            </div>
          </div>

          <Button variant="accent" onClick={salvarEmitente} disabled={salvando}>
            Salvar emitente
          </Button>
        </CardContent>
      </Card>

      {/* Identidade do laudo: logo e carimbo (todos os planos) */}
      <Card>
        <CardHeader>
          <CardTitle>Logo e carimbo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <ImagemUpload
            titulo="Logo para o PDF"
            ajuda="PNG ou JPG, até 2MB. Aparece no cabeçalho de todos os seus laudos."
            url={perfil?.logoUrl ?? null}
            onUpload={(u) => definirImagem("logoUrl", u)}
            onRemover={() => definirImagem("logoUrl", null)}
          />
          <ImagemUpload
            titulo="Assinatura / Carimbo (opcional)"
            ajuda="Aparece na página de assinatura do laudo."
            url={perfil?.carimboUrl ?? null}
            onUpload={(u) => definirImagem("carimboUrl", u)}
            onRemover={() => definirImagem("carimboUrl", null)}
          />
        </CardContent>
      </Card>

      {/* Cara do PDF: cor da marca e contatos (Profissional+) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center justify-between gap-2">
            A cara do seu PDF
            {!temPlano(perfil?.plano ?? "GRATUITO", "PROFISSIONAL") && (
              <SeloPlano planoNecessario="PROFISSIONAL" texto="Plano Profissional" />
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-5 text-sm text-cinza-700">
            O laudo sai com a identidade do seu escritório: a cor da sua marca, o seu nome ou o da
            empresa e os seus contatos no cabeçalho e no rodapé de todas as páginas.
          </p>
          <IdentidadePdf plano={perfil?.plano ?? "GRATUITO"} perfil={perfil} />
        </CardContent>
      </Card>

      {/* Plano atual */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Plano atual
            {perfil && <PlanoBadge plano={perfil.plano} />}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Enquanto o perfil carrega, nada de "0 de ∞" nem de botões de
              assinar piscando para quem já assina. */}
          {!perfil ? (
            <p className="text-sm text-cinza-600">Carregando…</p>
          ) : (
          <>
          <p className="text-sm text-cinza-700">
            Uso do mês:{" "}
            <span className="font-tech text-tinta">
              {limite == null ? `${usados} laudos (ilimitado)` : `${usados} de ${limite} laudos`}
            </span>
          </p>

          {/* Quem cancelou volta ao Gratuito mas continua com stripeCustomerId:
              antes via só "Gerenciar assinatura" e não tinha como assinar de novo. */}
          {perfil.plano === "GRATUITO" && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="accent" onClick={() => assinar("PROFISSIONAL")} disabled={redirecionando}>
                Assinar Profissional — R$49/mês
              </Button>
              <Button variant="outline" onClick={() => assinar("PERITO")} disabled={redirecionando}>
                Assinar Perito — R$99/mês
              </Button>
            </div>
          )}
          {perfil.stripeCustomerId && (
            <div className="space-y-3">
              {perfil.plano !== "GRATUITO" && perfil.planoValidoAte && (
                <p className="text-sm text-cinza-700">
                  Próxima cobrança:{" "}
                  <span className="font-tech text-tinta">
                    {new Date(perfil.planoValidoAte).toLocaleDateString("pt-BR")}
                  </span>
                </p>
              )}
              <Button variant="outline" onClick={gerenciarAssinatura} disabled={redirecionando}>
                {perfil.plano === "GRATUITO" ? "Faturas e pagamentos anteriores" : "Gerenciar assinatura"}
              </Button>
            </div>
          )}
          </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ImagemUpload({
  titulo,
  ajuda,
  url,
  onUpload,
  onRemover,
}: {
  titulo: string;
  ajuda: string;
  url: string | null;
  onUpload: (url: string) => void;
  onRemover: () => void;
}) {
  const { uploadFoto } = useUpload();
  const fileRef = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);

  async function selecionar(file: File) {
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Arquivo acima de 2MB.");
      return;
    }
    setEnviando(true);
    try {
      const u = await uploadFoto(file);
      onUpload(u);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha no upload.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-2">
      <Label>{titulo}</Label>
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-32 items-center justify-center overflow-hidden rounded-sm border border-dashed border-fio-strong bg-superficie">
          {url ? (
            <Image src={url} loader={cloudinaryLoader} alt={titulo} width={128} height={80} className="h-full w-full object-contain" />
          ) : (
            <ImagePlus className="h-6 w-6 text-cinza-600" />
          )}
        </div>
        <div className="flex flex-col gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) selecionar(f);
              e.target.value = "";
            }}
          />
          <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={enviando}>
            {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            {url ? "Alterar" : "Enviar imagem"}
          </Button>
          {url && (
            <Button variant="ghost" size="sm" onClick={onRemover} className="text-cinza-700">
              <Trash2 className="h-4 w-4" />
              Remover
            </Button>
          )}
        </div>
      </div>
      <p className="text-xs text-cinza-600">{ajuda}</p>
    </div>
  );
}
