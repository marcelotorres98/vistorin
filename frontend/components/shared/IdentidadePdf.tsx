"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { cloudinaryLoader } from "@/lib/imagemCloudinary";
import { toast } from "sonner";
import { Check } from "lucide-react";
import type { Plano } from "@/types/laudo";
import { useApi } from "@/lib/useApi";
import { mensagemDoErro } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SeloPlano, temPlano } from "@/components/shared/PlanoGate";

/**
 * Identidade do PDF (Perito, laudo avulso e teste): cor da marca e contatos no
 * cabeçalho e no rodapé. Espelha backend/src/lib/identidade.ts — a mesma
 * regra de contraste decide se a cor é aceita.
 */
export const COR_PADRAO = "#1B2A4A";

const PALETA: { nome: string; cor: string }[] = [
  { nome: "Azul-marinho (padrão)", cor: COR_PADRAO },
  { nome: "Grafite", cor: "#2B2B2D" },
  { nome: "Azul", cor: "#1E4E8C" },
  { nome: "Petróleo", cor: "#134E5E" },
  { nome: "Verde-escuro", cor: "#1F4D3A" },
  { nome: "Vinho", cor: "#6B1E2E" },
  { nome: "Terracota", cor: "#8A3B1F" },
  { nome: "Roxo", cor: "#4B2E83" },
];

function contrasteComBranco(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}
const corValida = (c: string) => /^#[0-9a-fA-F]{6}$/.test(c) && contrasteComBranco(c) >= 4.5;

export interface DadosIdentidadePdf {
  nome?: string | null;
  formacao?: string | null;
  crea?: string | null;
  logoUrl?: string | null;
  empresaNome?: string | null;
  emitirComoEmpresa?: boolean | null;
  corMarca?: string | null;
  contatoTelefone?: string | null;
  contatoEmail?: string | null;
  contatoSite?: string | null;
  contatoEndereco?: string | null;
}

export function IdentidadePdf({ plano, perfil }: { plano: Plano; perfil: DadosIdentidadePdf | null }) {
  const api = useApi();
  const liberado = temPlano(plano, "PROFISSIONAL");
  const [cor, setCor] = useState(COR_PADRAO);
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [site, setSite] = useState("");
  const [endereco, setEndereco] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!perfil) return;
    setCor(perfil.corMarca && corValida(perfil.corMarca) ? perfil.corMarca.toUpperCase() : COR_PADRAO);
    setTelefone(perfil.contatoTelefone ?? "");
    setEmail(perfil.contatoEmail ?? "");
    setSite(perfil.contatoSite ?? "");
    setEndereco(perfil.contatoEndereco ?? "");
    // Só na carga do perfil: trocar a logo depois não pode apagar o que a
    // pessoa está editando aqui.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(perfil)]);

  const valida = corValida(cor);
  const empresa = Boolean(perfil?.emitirComoEmpresa && perfil.empresaNome?.trim());
  const nome = (empresa && perfil?.empresaNome?.trim()) || perfil?.nome?.trim() || "Seu nome ou o da empresa";
  // Em nome próprio, o cabeçalho é timbre: formação e registro sob o nome
  // (backend/src/services/pdf.ts, layout v20).
  const crea = perfil?.crea?.trim();
  const timbre = empresa
    ? null
    : [perfil?.formacao?.trim(), crea ? (/^(crea|cau)\b/i.test(crea) ? crea : `CREA/CAU ${crea}`) : null]
        .filter(Boolean)
        .join(" · ") || null;
  const contatos = [telefone, email, site].map((x) => x.trim()).filter(Boolean);

  async function salvar() {
    if (!valida) {
      toast.error("Escolha uma cor mais escura: o texto branco das faixas precisa continuar legível.");
      return;
    }
    setSalvando(true);
    try {
      await api.put("/api/usuarios/me", {
        corMarca: cor === COR_PADRAO ? null : cor,
        contatoTelefone: telefone.trim(),
        contatoEmail: email.trim(),
        contatoSite: site.trim(),
        contatoEndereco: endereco.trim(),
      });
      toast.success("Identidade salva. Os próximos laudos já saem assim.");
    } catch (err) {
      toast.error(mensagemDoErro(err) ?? "Não foi possível salvar a identidade.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-6">
      {!liberado && (
        <div className="flex flex-wrap items-center gap-2 border border-fio bg-superficie px-4 py-3 text-sm text-cinza-700 rounded-md">
          <SeloPlano planoNecessario="PROFISSIONAL" texto="Cor e contatos no PDF · Perito ou avulso" />
          Você pode preencher agora: aparece no PDF dos laudos avulsos e do Perito.
        </div>
      )}

      {/* Cor da marca */}
      <div className="space-y-3">
        <Label>Cor da marca</Label>
        <div className="flex flex-wrap gap-2.5">
          {PALETA.map((p) => (
            <button
              key={p.cor}
              type="button"
              title={p.nome}
              aria-label={p.nome}
              aria-pressed={cor.toUpperCase() === p.cor.toUpperCase()}
              onClick={() => setCor(p.cor)}
              className={cn(
                "flex h-10 w-10 items-center justify-center border-2 transition-transform hover:scale-105",
                cor.toUpperCase() === p.cor.toUpperCase() ? "border-tinta" : "border-transparent",
              )}
              style={{ background: p.cor }}
            >
              {cor.toUpperCase() === p.cor.toUpperCase() && <Check className="h-4 w-4 text-white" strokeWidth={3} />}
            </button>
          ))}
          <label className="flex h-10 items-center gap-2 border border-fio bg-white px-2.5 text-sm text-cinza-700 rounded-md">
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(cor) ? cor : COR_PADRAO}
              onChange={(e) => setCor(e.target.value.toUpperCase())}
              className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
              aria-label="Cor personalizada"
            />
            Outra cor
          </label>
        </div>
        {!valida && (
          <p className="text-[13px] font-medium text-estado-erro">
            Cor clara demais: o texto branco das faixas de título ficaria ilegível. Escolha um tom mais escuro.
          </p>
        )}
        <p className="text-xs text-cinza-600">
          Usada nas faixas de título das fichas, nos cabeçalhos das tabelas e no fio do cabeçalho. As
          cores de prioridade e de grau de risco não mudam.
        </p>
      </div>

      {/* Contatos */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contatoTelefone">Telefone</Label>
          <Input id="contatoTelefone" value={telefone} maxLength={40} placeholder="(61) 99999-0000" onChange={(e) => setTelefone(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contatoEmail">E-mail de contato</Label>
          <Input id="contatoEmail" value={email} maxLength={120} placeholder="contato@seuescritorio.com.br" onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contatoSite">Site</Label>
          <Input id="contatoSite" value={site} maxLength={120} placeholder="seuescritorio.com.br" onChange={(e) => setSite(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contatoEndereco">Endereço do escritório</Label>
          <Input id="contatoEndereco" value={endereco} maxLength={200} placeholder="Rua, número — cidade/UF" onChange={(e) => setEndereco(e.target.value)} />
        </div>
      </div>

      {/* Prévia do cabeçalho e de uma ficha */}
      <div className="space-y-2">
        <Label>Prévia</Label>
        <div className="border border-fio bg-white p-4 rounded-lg" style={{ fontFamily: "Helvetica, Arial, sans-serif" }}>
          <div className="flex items-start justify-between gap-4 pb-3" style={{ borderBottom: `3px solid ${valida ? cor : COR_PADRAO}` }}>
            <div className="flex min-w-0 items-center gap-3">
              {perfil?.logoUrl && (
                <Image src={perfil.logoUrl} loader={cloudinaryLoader} alt="Logo" width={96} height={40} className="h-10 w-auto max-w-[96px] object-contain" />
              )}
              <div className="min-w-0">
                <p className="truncate text-[14px] font-bold" style={{ color: valida ? cor : COR_PADRAO }}>
                  {nome}
                </p>
                {timbre && (
                  <p className="truncate text-[11px]" style={{ color: COR_PADRAO }}>
                    {timbre}
                  </p>
                )}
                {contatos.length > 0 && <p className="truncate text-[10.5px] text-slate-600">{contatos.join(" · ")}</p>}
                {endereco.trim() && <p className="truncate text-[10.5px] text-slate-600">{endereco}</p>}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[12px] font-bold" style={{ color: valida ? cor : COR_PADRAO }}>
                LAUDO Nº IP-2026-001
              </p>
              <p className="text-[10.5px] text-slate-600">Inspeção Predial</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between px-3 py-2 text-white" style={{ background: valida ? cor : COR_PADRAO }}>
            <span className="text-[12px] font-bold">Anomalia 01 — Fissura na fachada</span>
            <span className="bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">PRIORIDADE 2</span>
          </div>
        </div>
        <p className="text-xs text-cinza-600">
          O nome é o da empresa (quando o laudo sai em nome dela) ou o seu — em nome próprio, com a
          sua formação e o registro embaixo, como papel timbrado. O rodapé de todas as
          páginas leva o nome e o primeiro contato.
        </p>
      </div>

      <Button variant="accent" onClick={salvar} disabled={salvando || !perfil}>
        Salvar identidade
      </Button>
    </div>
  );
}
