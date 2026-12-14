# Especificação — Nova oferta do Vistorin (teste, avulso e Perito)

> **Status:** rascunho para aprovação do dono, 14/12/2026. Nada foi implementado.
> As decisões em aberto estão na seção 10. Cada uma traz uma recomendação.

---

## 1. Objetivo

Ajustar a forma de cobrar ao modo como o engenheiro realmente compra:

- **Quem faz laudos de vez em quando** compra **por laudo**, sem assinatura. Isso evita o caso de quem paga um mês, faz um laudo e cancela.
- **Quem vai avaliar a ferramenta** testa **um laudo completo**, com todos os recursos, e só paga quando for entregar o documento.
- **Quem faz laudos todo mês** assina o **Perito**, mensal ou anual.

**Evidências:**
- **Os pagantes até agora:** dos 3, todos escolheram o Perito e nenhum ficou. Um usou a assinatura como compra avulsa: pagou, fez um laudo e cancelou a renovação.
- **O mercado:** todos os concorrentes têm plano anual (cerca de 20% de desconto) e teste grátis. Laudo PRO e Vistorize aceitam Pix. O Laudo PRO vende laudo avulso e o Laudo Técnico BR cobra na hora de emitir.

---

## 2. A oferta

| | **Teste** | **Laudo avulso** | **Perito mensal** | **Perito anual** |
|---|---|---|---|---|
| Preço | grátis | **R$ 89** por laudo · **3 por R$ 199** | **R$ 129/mês** | **R$ 1.188/ano** (equivale a R$ 99/mês) |
| Quantidade | 1 laudo por conta, uma vez só | 1 crédito = 1 laudo | ilimitado | ilimitado |
| Todos os 8 tipos, incluindo o Pericial | ✓ | ✓ | ✓ | ✓ |
| Redação assistida, diagnóstico, conclusão, legenda, esclarecimentos | ✓ | ✓ | ✓ | ✓ |
| Preencher pela foto | até 10 no laudo | até 100 no laudo | 300 por mês | 300 por mês |
| Mapa, emitente empresa, cor e contatos no PDF | ✓ | ✓ | ✓ | ✓ |
| PDF final | **só prévia, com marca "PRÉVIA"** | ✓ limpo | ✓ limpo | ✓ limpo |
| DOCX | — | ✓ | ✓ | ✓ |
| Revisões (R2, R3…) | — | por 6 meses, com endereço e tipo travados | ✓ | ✓ |
| Pagamento | — | cartão ou Pix | cartão | cartão (Pix à vista na fase 2) |

- **O plano Profissional (R$ 49) sai de venda.** O valor `PROFISSIONAL` continua no banco para contas antigas, mas não aparece mais em nenhuma tela de compra.
- **O Gratuito deixa de dar 2 laudos por mês.** A conta sem assinatura passa a ter o teste e os créditos avulsos que comprar.

---

## 3. Conceito central: o acesso é por laudo

Hoje todo limite é lido de `LIMITES[usuario.plano]`. Isso aparece em `middleware/plano.ts`, `routes/ia.ts`, `routes/pdf.ts`, `routes/anexos.ts` e `lib/pericial.ts`. Na nova oferta, **o que o usuário pode fazer depende do laudo**:

```
acessoDoLaudo(usuario, laudo) →
  assinatura Perito válida            → recursos do PERITO (cota de fotos por mês)
  laudo.liberacao = AVULSO            → recursos do PERITO (cota de fotos no laudo: 100)
  laudo.liberacao = TESTE             → recursos do PERITO, exceto DOCX e emissão (cota: 10)
  nenhum dos anteriores               → "aguardando liberação": edita, mas sem IA, prévia nem emissão
```

- Uma função só, `acessoDoLaudo`, substitui as leituras diretas de `LIMITES[plano]` nas ações ligadas a um laudo: IA, anexos, prévia, emissão e DOCX.
- O plano do usuário continua valendo para o que não é de um laudo: o chat de suporte e a tela de configurações.
- **Plano efetivo** (`planoEfetivo(usuario)`): PERITO quando há assinatura ativa no Stripe ou quando o anual pago por Pix ainda vale. Quando nenhuma das duas vale, o plano efetivo é GRATUITO. As **contas de cortesia** (PERITO sem Stripe) continuam PERITO, como hoje.

---

## 4. Fluxos do usuário

### 4.1 Conta nova: o teste
1. Ao criar a conta, ela tem **1 teste disponível**.
2. O primeiro laudo criado sem assinatura vira o **laudo de teste** (`liberacao = TESTE`).
3. O usuário preenche com todos os recursos. A leitura de foto é limitada a 10 nesse laudo.
4. Na prévia, **"Gerar prévia"** baixa um PDF completo com a marca d'água **"PRÉVIA — VISTORIN"** em diagonal em todas as páginas e uma faixa no rodapé: "Prévia sem validade — desbloqueie para emitir".
   - A prévia **não é uma emissão**: nada é congelado, nada é guardado e o laudo continua RASCUNHO.
5. O botão principal muda para **"Desbloquear e emitir — R$ 89"**, com a alternativa "ou assine o Perito". Depois do pagamento:
   - o laudo de teste vira AVULSO, consumindo o crédito comprado;
   - a emissão acontece na hora;
   - o PDF limpo é baixado.

### 4.2 Sem assinatura: o segundo laudo em diante
- Em "Novo laudo", quem não tem assinatura vê os créditos que possui e as opções "Comprar 1 laudo (R$ 89)", "Pacote de 3 (R$ 199)" e "Assinar Perito".
- Com crédito disponível, **criar o laudo usa o crédito** (`liberacao = AVULSO`).
- **O crédito volta** se o laudo for excluído **antes da primeira emissão**. Depois de emitido, o crédito está gasto.

### 4.3 Laudo avulso emitido: revisões
- O usuário pode emitir revisões **por 6 meses após a primeira emissão**. É o mesmo prazo de guarda das fotos.
- **Endereço e tipo ficam travados** depois da primeira emissão. Isso impede que um crédito seja reaproveitado para outro imóvel. O nome do solicitante e o resto continuam editáveis.
- Depois de 6 meses, o PDF emitido continua disponível para sempre, como hoje.

### 4.4 Quem assina
- Funciona como o Perito de hoje.
- Laudos criados durante a assinatura têm `liberacao = ASSINATURA`.
- **Se a assinatura acabar:**
  - os laudos já emitidos continuam disponíveis para download;
  - rascunhos e revisões ficam "aguardando liberação" até o usuário usar um crédito ou assinar de novo.

### 4.5 Usuário que mistura assinatura e créditos
- Créditos comprados não se perdem ao assinar. Ficam guardados para depois que a assinatura acabar, dentro da validade.
- Enquanto a assinatura valer, os laudos novos usam a assinatura, não o crédito.

---

## 5. Banco de dados (uma migração)

- **Nova tabela `CreditoLaudo`** (com RLS):
  - `id`, `usuarioId`, `criadoEm`;
  - `origem` (`STRIPE` ou `CORTESIA`), `stripeSessionId` e `stripePaymentIntentId` (para idempotência e estorno);
  - `valorCentavos`;
  - `validoAte`: compra + 12 meses;
  - `laudoId?` e `usadoEm?`: preenchidos ao usar;
  - `revogadoEm?`: estorno.
- **`Laudo`:**
  - `liberacao` (enum `ASSINATURA | TESTE | AVULSO`, opcional; nulo nos laudos antigos, que seguem a regra do plano);
  - `primeiraEmissaoEm?`.
  - Ficam fora de `DadosEmissao` e, portanto, **não alteram o hash** de laudos já emitidos.
- **`Usuario`:**
  - `testeUsadoEm?`;
  - `prepagoAte?`: Perito anual pago por Pix, na fase 2.
- **Emissão:** `emissao.plano` grava `PERITO` nos laudos avulsos. O documento sai e continua igual ao de um assinante.

---

## 6. Stripe

| Produto | Preço | Modo do Checkout |
|---|---|---|
| Laudo avulso | R$ 89, pagamento único | `payment` (cartão e Pix) |
| Pacote de 3 laudos | R$ 199, pagamento único | `payment` (cartão e Pix) |
| Perito mensal | R$ 129/mês | `subscription` |
| Perito anual | R$ 1.188/ano | `subscription` |
| Perito anual (Pix), fase 2 | R$ 1.188, pagamento único | `payment` → `prepagoAte` + 12 meses |

**Webhook:**
- `checkout.session.completed` em modo `payment` cria os créditos. É idempotente pelo `stripeSessionId`.
- **Pix é assíncrono:** os créditos só são criados quando o pagamento for confirmado (`payment_status = paid` ou `checkout.session.async_payment_succeeded`).
- `charge.refunded` revoga os créditos **não usados** daquela compra. Se algum já foi usado, só registra o estorno; você decide caso a caso.

**Assinantes atuais:** continuam no preço de **R$ 99**. O Stripe mantém o preço antigo nas assinaturas existentes e os preços novos valem só para quem assinar daqui em diante.

**A cargo do dono no painel do Stripe:**
- criar os produtos e preços;
- ativar o Pix;
- corrigir as descrições dos produtos;
- ativar os motivos de cancelamento.

---

## 7. Telas e textos que mudam

- **Planos** (`/planos`, `TabelaPlanos`) e a seção de preços da landing: três colunas (Teste, Avulso, Perito), com seletor mensal ou anual.
- **Novo laudo:** créditos disponíveis e compra.
- **Prévia:**
  - botão "Gerar prévia" no laudo de teste;
  - "Desbloquear e emitir" quando o laudo não está liberado;
  - aviso de endereço e tipo travados no avulso emitido.
- **Dashboard ("Meus laudos"):**
  - selo em cada laudo: "Teste", "Avulso" ou "Aguardando liberação";
  - o banner de limite muda.
- **Configurações:** créditos (disponíveis, usados e validade) e as compras.
- **Termos de uso:**
  - créditos (validade de 12 meses, devolução ao excluir antes de emitir);
  - revisões do avulso (6 meses);
  - reembolso: arrependimento em 7 dias para crédito não usado (CDC, art. 49);
  - Pix.
- **Base do chat de suporte** (`lib/suporte/base.ts`): lê `LIMITES` e os preços. Precisa ser atualizada.
- **Gerador do blog:** a lista `FEATURES_REAIS` não pode citar planos ou preços antigos.
- **Páginas de modelo de laudo:** o botão principal passa a ser **"Testar este modelo grátis"**.
- **`VISTORIN.md`** e o rastreio de conversões: eventos "compra avulsa" e "assinatura".

---

## 8. Registro de ações (`EventoLaudo`)

Ações novas:
- `previa_gerada`;
- `teste_iniciado`;
- `credito_usado`;
- `credito_devolvido`;
- `desbloqueado` (teste → avulso);
- `aguardando_liberacao` (tentou usar um recurso sem acesso).

Com elas dá para medir **quantos testes viram compra**, o número que vai dizer se a oferta funciona.

---

## 9. Etapas de entrega

| Etapa | Conteúdo | Depende de |
|---|---|---|
| **1. Núcleo** | `acessoDoLaudo` e `planoEfetivo` · migração · teste com prévia · avulso no cartão · Perito mensal e anual nos preços novos · planos, termos e suporte | produtos criados no Stripe |
| **2. Pix** | Pix no avulso e no pacote · Perito anual por Pix (pré-pago) | Pix ativado no Stripe |
| **3. Escritório** | multiusuário (até 5) · plano Escritório | decisão futura |

- **Testes da etapa 1:** a matriz de acesso cobre cada tipo de laudo × cada tipo de liberação × cada ação. Também ficam cobertos:
  - a idempotência do webhook;
  - a devolução de crédito;
  - a trava de endereço;
  - a regra de que nenhum laudo já emitido muda.
- **Implantação:** a migração vai para o banco antes do push, com a sua autorização, como sempre. Os preços novos só aparecem no site depois que os produtos existirem no Stripe.

---

## 10. Decisões em aberto (recomendação em negrito)

1. **Valores:** avulso R$ 89, pacote de 3 por R$ 199, Perito R$ 129 por mês ou R$ 1.188 por ano. → **Manter.**
2. **Recursos no teste:** leitura de fotos limitada a 10; Pericial liberado; sem DOCX; prévia baixável com marca d'água. → **Sim aos quatro.** O custo de IA de um teste fica abaixo de US$ 0,30.
3. **Quando o crédito é usado:** na criação do laudo, devolvido se o laudo for excluído antes de emitir. → **Sim.** A alternativa é usar o crédito só na emissão, o que liberaria IA em rascunhos ilimitados sem pagamento.
4. **Revisões do avulso:** 6 meses, com endereço e tipo travados. → **Sim.**
5. **Validade do crédito:** 12 meses a partir da compra. → **Sim.**
6. **Contas gratuitas atuais:** são 10 contas: 7 já criaram laudo, 6 já emitiram e 3 usaram o produto nos últimos 30 dias. → **Todas recebem o teste no lançamento.** O "2 por mês" acaba nesse dia, e um aviso no painel explica a mudança. Os laudos já emitidos continuam disponíveis.
7. **Assinantes atuais a R$ 99:** → **Decidido (14/12/2026): fundadores mantêm R$ 99/mês para sempre**, inclusive se cancelarem e assinarem de novo. A migração marca `Usuario.fundador` em quem tem assinatura no Stripe; o checkout mensal deles usa o preço antigo (`STRIPE_PRICE_PERITO`), que não pode ser arquivado.
8. **Pix:** → **Decidido: ativo no Stripe; entra já, no avulso e no pacote.** Pix no plano anual fica para depois.
9. **Créditos de cortesia:** criados à mão por script, para parceiros, cursos e compensações. → **Sim.** Serve para as parcerias com professores sem criar um plano especial.
10. **Política de reembolso do avulso:** crédito não usado tem reembolso em até 7 dias. Crédito usado tem reembolso só a seu critério. → **Sim. Você confirma o texto dos Termos antes da publicação.**
