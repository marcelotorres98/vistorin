# Stripe — configuração da nova oferta

Passo a passo para o dono executar no painel do Stripe, em modo **live**. Nenhum destes passos é feito pelo código.

## 1. Produto "Vistorin — Laudo avulso"
- **Onde:** Catálogo de produtos → Adicionar produto.
- **Preço:** R$ 89,00, **pagamento único**.
- **Descrição:**
  > 1 laudo completo, sem assinatura. Todos os modelos, inclusive o Laudo Pericial; redação assistida; preenchimento da ficha pela foto (até 100 no laudo); PDF sem marca d'água; exportação em Word (DOCX) e revisões por 6 meses após a emissão. Crédito válido por 12 meses.
- **Variável no Render:** `STRIPE_PRICE_AVULSO`.

## 2. Produto "Vistorin — Pacote de 3 laudos"
- **Preço:** R$ 199,00, **pagamento único**.
- **Descrição:**
  > 3 créditos de laudo avulso (R$ 66,33 por laudo). Cada crédito vale 1 laudo completo, com todos os recursos do laudo avulso. Créditos válidos por 12 meses.
- **Variável no Render:** `STRIPE_PRICE_PACOTE3`.

## 3. Produto Perito (já existe)
- **Novos preços:**

  | Preço | Recorrência | Variável no Render |
  |---|---|---|
  | R$ 129,00 | mensal | `STRIPE_PRICE_PERITO_MENSAL` |
  | R$ 1.188,00 | anual | `STRIPE_PRICE_PERITO_ANUAL` |

- **Não arquivar o preço de R$ 99.** Ele continua em `STRIPE_PRICE_PERITO` e passa a ser o **preço dos fundadores**.
- **Nova descrição:**
  > Laudos ilimitados em todos os modelos, inclusive o Laudo Pericial. Redação assistida, preenchimento da ficha pela foto (até 300 por mês), PDF com a identidade do seu escritório, exportação em Word (DOCX) e revisões.

## 4. Produto Profissional
Não mexer. Ainda há uma assinatura ativa nele, mapeada por `STRIPE_PRICE_PROFISSIONAL`.

## 5. Portal do cliente
Em Configurações → Faturamento → Portal do cliente:
- **Desativar a troca de plano.** Isso protege o preço dos fundadores e impede trocas para preços que o sistema não reconhece.
- **Ativar os motivos de cancelamento.**
- Manter o cancelamento no fim do período.

## 6. Webhook
Em Desenvolvedores → Webhooks → endpoint `…/api/stripe/webhook`, adicionar os eventos:
- `checkout.session.async_payment_succeeded` (Pix confirmado);
- `checkout.session.async_payment_failed`;
- `charge.refunded`.

Os eventos que já existem continuam.

## 7. Variáveis no Render
Podem ser cadastradas antes ou depois da publicação do código (o código antigo as ignora):
- `STRIPE_PRICE_AVULSO`
- `STRIPE_PRICE_PACOTE3`
- `STRIPE_PRICE_PERITO_MENSAL`
- `STRIPE_PRICE_PERITO_ANUAL`

**Sem essas variáveis, o site esconde a opção correspondente e nada quebra.**
