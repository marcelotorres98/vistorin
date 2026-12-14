"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import Image from "next/image";
import type { Plano } from "@/types/laudo";
import { useApi } from "@/lib/useApi";
import { formatarCpfCnpj } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { MapPin } from "lucide-react";
import { LayoutEtapa, type ItemIndice } from "./form/LayoutEtapa";
import { Campo, Secao } from "./form/primitivos";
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
  /** Laudo avulso já emitido: o crédito é deste imóvel, o endereço não muda. */
  enderecoTravado?: boolean;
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
  enderecoTravado = false,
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

  const feito = (v: string) => v.trim() !== "";
  const indice: ItemIndice[] = [
    { id: "secao-solicitante", titulo: "Solicitante", estado: feito(dados.cliente) ? "completo" : "pendente" },
    { id: "secao-imovel", titulo: "Imóvel", estado: feito(dados.endereco) ? "completo" : "pendente" },
    { id: "secao-vistoria", titulo: "Vistoria e responsável", estado: feito(dados.dataVistoria) ? "completo" : "pendente" },
  ];

  return (
    <LayoutEtapa indice={indice}>
      <Secao
        id="secao-solicitante"
        numero="01"
        titulo="Solicitante"
        descricao="Quem contratou o laudo. Sai na identificação do documento."
        progresso={{ feitos: feito(dados.cliente) ? 1 : 0, total: 1 }}
      >
        <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
          <Campo rotulo="Nome ou razão social" htmlFor="dado-cliente" obrigatorio>
            <Input
              id="dado-cliente"
              value={dados.cliente}
              placeholder="Nome do solicitante"
              onChange={(e) => onChange("cliente", e.target.value)}
            />
          </Campo>
          <Campo rotulo="CPF / CNPJ" htmlFor="dado-cpf">
            <Input
              id="dado-cpf"
              value={dados.cpfCnpj}
              placeholder="000.000.000-00"
              inputMode="numeric"
              onChange={(e) => onChange("cpfCnpj", formatarCpfCnpj(e.target.value))}
            />
          </Campo>
        </div>
      </Secao>

      <Secao
        id="secao-imovel"
        numero="02"
        titulo="Imóvel"
        descricao="O objeto da vistoria. O endereço localiza o imóvel no mapa; o complemento vai junto na identificação."
        progresso={{ feitos: feito(dados.endereco) ? 1 : 0, total: 1 }}
      >
        <div className="space-y-6">
          <Campo
            rotulo="Endereço do imóvel"
            htmlFor="dado-endereco"
            obrigatorio
            ajuda={
              enderecoTravado
                ? "Este laudo avulso já foi emitido: o crédito vale para este imóvel, e o endereço não pode mais ser alterado. Para outro imóvel, crie um novo laudo."
                : temMapa
                  ? "Escolha uma sugestão ou clique em Localizar para marcar o imóvel no mapa."
                  : undefined
            }
          >
            {enderecoTravado ? (
              <Input id="dado-endereco" value={dados.endereco} readOnly aria-readonly className="bg-superficie" />
            ) : temMapa ? (
              <CampoEndereco
                value={dados.endereco}
                onChange={(v) => onChange("endereco", v)}
                onSelecionar={(end) => buscarNoMapa(end)}
                buscando={buscando}
              />
            ) : (
              <Input
                id="dado-endereco"
                value={dados.endereco}
                placeholder="Rua, número, bairro, cidade — UF"
                onChange={(e) => onChange("endereco", e.target.value)}
              />
            )}
          </Campo>

          {/* Bloco, apto, lote — o que o Google não traz e o endereço do mapa
              costuma perder. Não entra na busca do mapa. */}
          <Campo rotulo="Complemento" htmlFor="dado-complemento" opcional>
            <Input
              id="dado-complemento"
              value={complemento}
              placeholder="Ex.: Bloco B, apto 302 · Casa 12 · Lote 4, fundos"
              onChange={(e) => onComplementoChange(e.target.value)}
            />
          </Campo>

          {temMapa && mapa.latitude != null && (
            <figure className="border border-fio">
              {previewUrl && (
                <div className="relative h-[220px] w-full overflow-hidden">
                  <Image
                    src={previewUrl}
                    alt="Mapa do endereço"
                    fill
                    sizes="(max-width: 768px) 100vw, 700px"
                    className="object-cover"
                    unoptimized
                  />
                </div>
              )}
              <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-fio bg-papel/60 px-3 py-2 text-[13px] text-cinza-700">
                <span className="flex items-center gap-1.5 font-medium text-estado-gerado">
                  <MapPin className="h-3.5 w-3.5" />
                  Imóvel localizado
                </span>
                <span className="font-tech text-[12px] text-cinza-600">
                  {mapa.latitude.toFixed(5)}, {mapa.longitude?.toFixed(5)}
                </span>
              </figcaption>
            </figure>
          )}

          {!temMapa && planoConfirmado && (
            <p className="vt-ajuda flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              O mapa de localização no laudo faz parte do Perito e do laudo avulso.
            </p>
          )}
        </div>
      </Secao>

      <Secao
        id="secao-vistoria"
        numero="03"
        titulo="Vistoria e responsável"
        progresso={{ feitos: feito(dados.dataVistoria) ? 1 : 0, total: 1 }}
      >
        <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
          <Campo rotulo="Data da vistoria" htmlFor="dado-data" obrigatorio>
            <Input
              id="dado-data"
              type="date"
              value={dados.dataVistoria}
              onChange={(e) => onChange("dataVistoria", e.target.value)}
            />
          </Campo>
          <div className="hidden sm:block" />
          <Campo
            rotulo="Responsável técnico"
            htmlFor="dado-engenheiro"
            ajuda="Fica no seu perfil ao salvar e vale para os próximos laudos."
          >
            <Input
              id="dado-engenheiro"
              value={dados.nomeEngenheiro}
              placeholder="Seu nome"
              onChange={(e) => onChange("nomeEngenheiro", e.target.value)}
            />
          </Campo>
          <Campo rotulo="CREA / CAU" htmlFor="dado-crea">
            <Input
              id="dado-crea"
              value={dados.crea}
              placeholder="Ex.: CREA-SP 1234567"
              onChange={(e) => onChange("crea", e.target.value)}
            />
          </Campo>
        </div>
      </Secao>
    </LayoutEtapa>
  );
}
