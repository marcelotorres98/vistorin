"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import Image from "next/image";
import type { Plano } from "@/types/laudo";
import { useApi } from "@/lib/useApi";
import { formatarCpfCnpj } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CampoEndereco } from "./CampoEndereco";

export interface DadosGeraisForm {
  cliente: string;
  cpfCnpj: string;
  endereco: string;
  dataVistoria: string;
  nomeEngenheiro: string;
  crea: string;
}

export interface MapaForm {
  latitude?: number;
  longitude?: number;
  imagemMapa?: string;
}

interface Props {
  dados: DadosGeraisForm;
  onChange: (campo: keyof DadosGeraisForm, valor: string) => void;
  plano: Plano;
  /** Falso enquanto o perfil não chegou: não oferecer upgrade a quem já assina. */
  planoConfirmado?: boolean;
  mapa: MapaForm;
  onMapaChange: (mapa: MapaForm) => void;
  /** Bloco, apartamento, lote… — o que o endereço do mapa não traz. */
  complemento: string;
  onComplementoChange: (valor: string) => void;
}

function caminhoImagemMapa(lat: number, lng: number) {
  return `/api/mapas/imagem?lat=${lat}&lng=${lng}&zoom=17&size=600x300`;
}

export function EtapaDados({
  dados,
  onChange,
  plano,
  planoConfirmado = true,
  mapa,
  onMapaChange,
  complemento,
  onComplementoChange,
}: Props) {
  const api = useApi();
  const [buscando, setBuscando] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const blobRef = useRef<string | null>(null);
  const temMapa = plano !== "GRATUITO";

  // Carrega a imagem do mapa (autenticada) sempre que houver coordenadas
  useEffect(() => {
    if (!temMapa || !mapa.imagemMapa) return;
    let cancelado = false;
    api
      .getBlob(mapa.imagemMapa)
      .then((blob) => {
        if (cancelado) return;
        const url = URL.createObjectURL(blob);
        if (blobRef.current) URL.revokeObjectURL(blobRef.current);
        blobRef.current = url;
        setPreviewUrl(url);
      })
      .catch(() => {
        /* silencioso: mantém badge de coordenadas */
      });
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapa.imagemMapa, temMapa]);

  useEffect(() => {
    return () => {
      if (blobRef.current) URL.revokeObjectURL(blobRef.current);
    };
  }, []);

  async function buscarNoMapa(enderecoArg?: string) {
    const endereco = (enderecoArg ?? dados.endereco).trim();
    if (!endereco) {
      toast.error("Digite o endereço primeiro.");
      return;
    }
    setBuscando(true);
    try {
      const r = await api.post<{
        enderecoFormatado: string;
        latitude: number;
        longitude: number;
      }>("/api/mapas/buscar", { endereco });

      // O endereço digitado é mantido: o formatado do Google costuma perder
      // bloco e apartamento ("SQS 308 Bloco A apto 304" → "SQS 308 - Asa Sul"),
      // e é ele que vai para o laudo assinado. Do Google só vêm as coordenadas.
      onMapaChange({
        latitude: r.latitude,
        longitude: r.longitude,
        imagemMapa: caminhoImagemMapa(r.latitude, r.longitude),
      });
      toast.success(`Localizado no mapa: ${r.enderecoFormatado}`);
    } catch (err) {
      const texto = err instanceof Error ? err.message : "";
      // 404 = o Google não achou o endereço; 503 = o serviço de mapa está fora.
      // Antes a indisponibilidade aparecia como "endereço não encontrado".
      const msg = texto.includes("404")
        ? "Endereço não encontrado no mapa. Confira bairro e cidade."
        : texto.includes("503")
          ? "O mapa está indisponível no momento. O laudo segue sem o mapa — tente localizar mais tarde."
          : "Falha ao consultar o mapa.";
      toast.error(msg);
    } finally {
      setBuscando(false);
    }
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Campo label="Cliente / Solicitante" obrigatorio>
        <Input
          value={dados.cliente}
          placeholder="Nome do solicitante"
          onChange={(e) => onChange("cliente", e.target.value)}
        />
      </Campo>

      <Campo label="CPF / CNPJ">
        <Input
          value={dados.cpfCnpj}
          placeholder="000.000.000-00"
          inputMode="numeric"
          onChange={(e) => onChange("cpfCnpj", formatarCpfCnpj(e.target.value))}
        />
      </Campo>

      <div className="sm:col-span-2">
        <Campo label="Endereço do imóvel" obrigatorio>
          {temMapa ? (
            <CampoEndereco
              value={dados.endereco}
              onChange={(v) => onChange("endereco", v)}
              onSelecionar={(end) => buscarNoMapa(end)}
              buscando={buscando}
            />
          ) : (
            <div className="flex gap-2">
              <Input
                value={dados.endereco}
                placeholder="Rua, número, bairro, cidade — UF"
                onChange={(e) => onChange("endereco", e.target.value)}
              />
              {planoConfirmado && (
                <Badge variant="outline" className="shrink-0 self-center whitespace-nowrap">
                  📍 Mapa no plano Profissional
                </Badge>
              )}
            </div>
          )}
        </Campo>
      </div>

      {/* Logo abaixo do endereço: bloco, apto, lote — o que o Google não traz
          e o endereço do mapa costuma perder. Não entra na busca do mapa. */}
      <div className="sm:col-span-2">
        <Campo label="Complemento">
          <Input
            value={complemento}
            placeholder="Ex.: Bloco B, apto 302 · Casa 12 · Lote 4, fundos"
            onChange={(e) => onComplementoChange(e.target.value)}
          />
        </Campo>

          {temMapa && mapa.latitude != null && (
            <div className="mt-3 space-y-2">
              {previewUrl && (
                <div className="relative h-[200px] w-full overflow-hidden rounded-md border border-fio">
                  <Image
                    src={previewUrl}
                    alt="Mapa do endereço"
                    fill
                    sizes="(max-width: 768px) 100vw, 600px"
                    className="object-cover"
                    unoptimized
                  />
                </div>
              )}
              <Badge variant="success">
                📍 Coordenadas salvas ({mapa.latitude.toFixed(5)}, {mapa.longitude?.toFixed(5)})
              </Badge>
            </div>
          )}
      </div>

      <Campo label="Data da vistoria" obrigatorio>
        <Input
          type="date"
          value={dados.dataVistoria}
          onChange={(e) => onChange("dataVistoria", e.target.value)}
        />
      </Campo>

      <Campo label="Engenheiro / Responsável técnico">
        <Input
          value={dados.nomeEngenheiro}
          placeholder="Seu nome"
          onChange={(e) => onChange("nomeEngenheiro", e.target.value)}
        />
      </Campo>

      <Campo label="CREA / CAU">
        <Input
          value={dados.crea}
          placeholder="Ex: CREA-SP 1234567"
          onChange={(e) => onChange("crea", e.target.value)}
        />
      </Campo>
    </div>
  );
}

function Campo({
  label,
  obrigatorio,
  children,
}: {
  label: string;
  obrigatorio?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>
        {label}
        {obrigatorio && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
      {children}
    </div>
  );
}
