import type { Plano, TipoLaudo } from "@prisma/client";
import { LIMITES } from "../limites.js";
import { PERFIL } from "../modalidade.js";
import { NOME_LAUDO } from "../../services/textosFixos.js";
import { CAMPOS_POR_TIPO } from "../../services/camposTemplate.js";

/**
 * Base de conhecimento do chat de suporte — dúvidas de USO do Vistorin.
 *
 * Metade escrita à mão (o guia de uso, com os nomes reais de menus e botões) e
 * metade gerada do próprio código (limites dos planos, tipos de laudo e seus
 * campos), para não desatualizar quando o produto muda. Ao mudar um fluxo da
 * tela, atualize o GUIA abaixo.
 *
 * O texto é ESTÁVEL entre chamadas (vai na mensagem de sistema): é o que deixa
 * o cache do provedor cobrar ~10% nas repetições. Nada de data ou usuário aqui.
 */

const PRECOS: Record<Plano, string> = {
  GRATUITO: "R$ 0",
  PROFISSIONAL: "R$ 49/mês",
  PERITO: "R$ 99/mês",
};

const NOME_PLANO: Record<Plano, string> = {
  GRATUITO: "Gratuito",
  PROFISSIONAL: "Profissional",
  PERITO: "Perito",
};

const GUIA = `
# Navegação
Menu superior do app: "Meus laudos" (lista dos seus laudos), "Novo laudo", "Planos" e "Configurações".

# Criar um laudo
1. "Novo laudo" → escolha o tipo de laudo.
2. Etapa 1 — Dados gerais: solicitante (nome ou razão social, CPF/CNPJ), endereço do imóvel, complemento (bloco, apto, lote), data da vistoria, responsável técnico e CREA/CAU. Nos planos pagos, o endereço pode ser localizado no mapa ("Localizar").
3. Etapa 2 — Campos específicos do tipo de laudo, organizados em seções numeradas. Um índice à esquerda (no computador) mostra o que falta. Campos de marcar itens têm a opção "Outros" com campo de texto. Campos de lista (ex.: documentos considerados) têm uma caixa por item e "+ Adicionar item".
4. Etapa 3 — Itens do laudo (anomalias, constatações, ambientes, ocorrências ou registros, conforme o tipo): título, o que foi observado, local, sistema, extensão e fotos. Depois, a classificação (prioridade ou grau de risco, quando o tipo pede), a conclusão e o encerramento (ART/RRT, ressalvas).
5. "Salvar e gerar PDF" leva à prévia; na prévia, "Gerar PDF" emite o laudo.
O rascunho é salvo automaticamente enquanto você preenche (o aviso na barra de baixo mostra "Alterações salvas"). Também há o botão "Salvar rascunho".

# Fotos
Em cada item, "Adicionar fotos" (pode enviar várias). A data e a hora da foto são lidas do arquivo da câmera e saem na legenda do laudo; se o arquivo não tiver (print, foto reenviada por aplicativo de mensagem), dá para informar à mão. A localização (GPS) da foto não é guardada.
Legenda: escreva à mão em qualquer plano; "Gerar legenda" a partir do plano Profissional.

# Redação assistida (IA)
"Redigir com assistência" transforma a anotação de campo em texto técnico. Na inspeção predial e no laudo de patologias, também redige diagnóstico, recomendação e (no Perito) a hipótese/causa provável. Nas vistorias de constatação (cautelar, constatação, locação, entrega de obra, relatório), o texto descreve só o fato, sem causa nem reparo — é o que pede a NBR 13752.
Quando falta informação, a IA faz perguntas; no Perito, dá para responder e pedir "Reescrever com estas informações".
"Ou escrever o texto técnico à mão" abre os campos sem usar a IA.
"Redigir todas" redige de uma vez os itens ainda sem redação.
A IA nunca classifica prioridade, grau de risco ou origem: essa escolha é sempre do engenheiro.

# Preencher pela foto (plano Perito)
Numa ficha vazia, "Enviar foto e preencher a ficha" envia a foto e a IA preenche título, local, sistema, extensão, legenda e constatação (e, na inspeção predial e nas patologias, diagnóstico, hipótese de causa e recomendação). Numa ficha que já tem foto, o botão é "Preencher pela foto". Cada leitura usa 1 das análises de foto do mês. Só preenche o que está vazio.

# Croqui (vistoria cautelar)
Na etapa 2, logo abaixo do endereço da obra: "Montar croqui no mapa". Arraste o mapa, use − e + para o zoom e clique para posicionar V (imóvel vistoriado) e O (obra). O PDF sai com o mesmo enquadramento.

# Prévia e PDF
A prévia mostra avisos antes de emitir (item sem foto, ART em branco, conclusão vazia, classificação pendente). Algumas pendências de classificação bloqueiam a emissão até serem resolvidas.
Laudo emitido não muda: baixar de novo entrega o mesmo PDF. Para corrigir um laudo emitido, edite e use "Emitir revisão" na prévia — o número ganha "R2", "R3"…
No plano Gratuito o PDF sai com a marca d'água do Vistorin (o laudo continua válido).
Exportar em Word: "Exportar DOCX", na página do laudo (plano Perito).

# Meus laudos
Lista os laudos com status (Rascunho, Gerado). Em cada card: editar, baixar o PDF e excluir ("Excluir laudo?" pede confirmação). Excluir apaga também as fotos e o PDF guardado.

# Configurações
- Perfil profissional: nome, formação (ex.: Engenheiro Civil) e CREA/CAU — saem no laudo.
- Emitente do laudo: em nome próprio ou em nome da empresa (razão social, CNPJ, registro) — empresa a partir do Profissional.
- Logo e carimbo: aparecem no PDF em todos os planos.
- A cara do seu PDF (Profissional e Perito): cor da marca, telefone, e-mail, site e endereço no cabeçalho e no rodapé.
- Plano atual: uso do mês, assinar um plano e "Gerenciar assinatura" (portal do Stripe: trocar cartão, ver faturas, cancelar).

# Assinatura e pagamento
Assinar: "Planos" ou Configurações → "Assinar Profissional"/"Assinar Perito" (pagamento pelo Stripe, cartão). Cancelar, trocar o cartão e ver faturas: Configurações → "Gerenciar assinatura". O chat não altera assinatura nem faz reembolso: para isso, a equipe.

# Guarda dos dados
O PDF de cada laudo emitido fica guardado e pode ser baixado de novo. As fotos originais de um laudo emitido ficam guardadas por 6 meses após a emissão (para permitir revisões) e depois são apagadas; o PDF emitido continua com as fotos. Fotos de rascunhos ficam enquanto o rascunho existir.

# Contato da equipe
contato@vistorin.com.br
`;

function blocoPlanos(): string {
  const linha = (p: Plano) => {
    const l = LIMITES[p];
    const n = (v: number) => (Number.isFinite(v) ? String(v) : "ilimitado");
    return [
      `## ${NOME_PLANO[p]} (${PRECOS[p]})`,
      `- Laudos por mês: ${n(l.laudosPorMes)}`,
      `- Redações assistidas por laudo: ${n(l.enriquecimentosPorLaudo)}`,
      `- Diagnóstico e recomendação redigidos: ${l.iaDiagnostico ? "sim" : "não"}`,
      `- Conclusão redigida pela IA: ${l.iaConclusao ? "sim" : "não (escreve à mão)"}`,
      `- Legenda automática das fotos: ${l.iaLegenda ? "sim" : "não"}`,
      `- Reescrever respondendo às perguntas da IA: ${l.iaEsclarecimentos ? "sim" : "não"}`,
      `- Preencher pela foto: ${l.iaAnaliseImagem ? `sim, até ${n(l.analisesImagemPorMes)} por mês` : "não"}`,
      `- Mapa de localização no PDF: ${l.googleMaps ? "sim" : "não (o croqui da cautelar sai em todos os planos)"}`,
      `- Emitir em nome da empresa e cor/contatos no PDF: ${l.emissaoEmpresa ? "sim" : "não"}`,
      `- PDF com marca d'água do Vistorin: ${l.pdfComMarcaDagua ? "sim" : "não"}`,
      `- Exportação em DOCX: ${l.exportacaoDOCX ? "sim" : "não"}`,
    ].join("\n");
  };
  return (["GRATUITO", "PROFISSIONAL", "PERITO"] as Plano[]).map(linha).join("\n\n");
}

function blocoTipos(): string {
  return (Object.keys(PERFIL) as TipoLaudo[])
    .filter((t) => t !== "ENTREGA_IMOVEL") // legado, oculto na criação
    .map((t) => {
      const p = PERFIL[t];
      const campos = (CAMPOS_POR_TIPO[t] ?? []).map((c) => c.label).join("; ");
      const modo = p.analiseCausal
        ? "com análise (diagnóstico, causa e recomendação)"
        : "de constatação (descreve o fato, sem causa nem reparo)";
      return `## ${NOME_LAUDO[t]}\n- Itens do laudo se chamam: ${p.rotuloItemPlural}\n- Tipo ${modo}\n- Campos da etapa 2: ${campos}`;
    })
    .join("\n\n");
}

/** Base completa — montada uma vez. */
export const BASE_SUPORTE = `${GUIA}\n# Planos\n${blocoPlanos()}\n\n# Tipos de laudo\n${blocoTipos()}\n`;
