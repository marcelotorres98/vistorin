import { brl, FOTOS_TESTE, PRECOS, REVISAO_AVULSO_MESES, VALIDADE_CREDITO_MESES } from "./planos";

/**
 * Dúvidas sobre a oferta (teste, avulso, Perito) — as mesmas em /planos e na
 * landing. Cada resposta precisa bater com backend/src/lib/acesso.ts e
 * lib/oferta.ts.
 */
export const FAQ_OFERTA: { p: string; r: string }[] = [
  {
    p: "O que é o teste grátis?",
    r: `Um laudo completo, de qualquer tipo, com todos os recursos do Perito — inclusive preencher a ficha pela foto (até ${FOTOS_TESTE} fotos). Você baixa uma prévia do PDF com a marca PRÉVIA. Para emitir, desbloqueie o mesmo laudo com um crédito avulso ou assine o Perito, sem refazer nada. É um teste por conta, sem cartão.`,
  },
  {
    p: "Como funciona o laudo avulso?",
    r: `Cada crédito (${brl(PRECOS.avulso)}, ou 3 por ${brl(PRECOS.pacote3)}) libera um laudo completo, com todos os recursos do Perito. O crédito é usado quando você cria o laudo — ou desbloqueia o laudo de teste — e volta para a conta se você excluir o laudo antes de emitir. Créditos não usados valem ${VALIDADE_CREDITO_MESES} meses. Depois de emitido, o laudo pode ser revisado por ${REVISAO_AVULSO_MESES} meses; o endereço do imóvel fica fixo.`,
  },
  {
    p: "Posso pagar com Pix?",
    r: "Sim, no laudo avulso e no pacote de 3. A assinatura do Perito é no cartão de crédito.",
  },
  {
    p: "Posso cancelar a assinatura quando quiser?",
    r: "Sim, sem multa. Cancele pelo portal de assinatura em Configurações; o acesso continua até o fim do período já pago.",
  },
  {
    p: "Os laudos ficam salvos se eu cancelar?",
    r: "Sim. Seus laudos continuam na conta e os PDFs emitidos seguem disponíveis para download. Para emitir laudos novos, use um crédito avulso ou assine de novo.",
  },
  {
    p: "E se eu me arrepender da compra?",
    r: "Crédito não usado pode ser reembolsado em até 7 dias da compra (art. 49 do Código de Defesa do Consumidor). Fale com a gente em contato@vistorin.com.br.",
  },
  {
    p: "O laudo gerado tem validade jurídica?",
    r: "Sim. O laudo é um documento técnico assinado pelo profissional habilitado. O Vistorin estrutura o documento — a responsabilidade técnica e a assinatura são do engenheiro ou arquiteto que o emite.",
  },
  {
    p: "Preciso de ART para usar o Vistorin?",
    r: "A ART é obrigação do profissional, independente da ferramenta utilizada. O Vistorin não emite ART, mas o documento gerado é compatível com a emissão de ART (CREA) ou RRT (CAU).",
  },
];
