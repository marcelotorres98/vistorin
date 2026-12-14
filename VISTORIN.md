# Vistorin — documento geral da ferramenta

> Situação em **14/12/2026**. Produto em produção em **vistorin.com.br**.
> Este documento descreve o produto, os planos, os modelos de laudo, a arquitetura, a operação e as decisões tomadas até aqui. Não contém chaves nem dados de clientes.

---

## 1. O que é

O Vistorin é um SaaS para **engenheiros e arquitetos** brasileiros produzirem **laudos técnicos de engenharia** com estrutura conforme as normas (ABNT NBR 13752:2024, normas do IBAPE, CPC art. 473), fotos numeradas, mapa, classificação das ocorrências e PDF pronto para assinar.

**Posicionamento:** é uma *ferramenta* que organiza e padroniza o laudo, não uma "IA que faz o laudo". A IA ajuda a redigir e a ler fotos, mas **nunca classifica** prioridade, grau de risco ou origem: essa decisão é sempre do profissional, que assina e responde pelo documento.

- **Site:** https://vistorin.com.br
- **Suporte:** contato@vistorin.com.br (Zoho Mail) e o chat de ajuda dentro do app
- **Repositório:** GitHub, monorepo privado, branch `main`. O push na `main` publica o site.

### Números atuais (14/12/2026)

| Item | Quantidade |
|---|---|
| Contas | 15: 10 Gratuito, 1 Profissional e 4 Perito. Duas Perito são cortesia, sem Stripe |
| Assinaturas ativas no Stripe | 2. Uma delas, Perito, cancelou a renovação e vale até 07/01/2027 |
| Laudos | 23: 16 emitidos, 1 finalizado e 6 rascunhos |
| Artigos publicados no blog | 8 |
| Testes automatizados | 328 no backend e 11 no frontend, todos passando |
| Versão do layout do PDF | 19 |

---

## 2. Oferta (desde 12/2026 — especificação em `docs/nova-oferta.md`)

| | **Teste grátis** | **Laudo avulso** | **Perito** |
|---|---|---|---|
| Preço | R$ 0 (1 por conta) | R$ 89 por laudo; 3 por R$ 199 (cartão ou Pix) | R$ 129/mês ou R$ 1.188/ano |
| Laudos | 1, só com prévia (marca "PRÉVIA") | 1 por crédito | ilimitado |
| Recursos de IA e do PDF | os do Perito | os do Perito | todos |
| **Preencher pela foto** | até 10 no laudo | até 100 no laudo | até 300 por mês |
| Emitir o PDF | não (desbloqueia com crédito ou assinatura) | sim | sim |
| Revisões depois de emitir | — | 6 meses; endereço fixo | sem prazo |
| Exportação em Word (DOCX) | — | ✓ | ✓ |

- **O acesso é por laudo** (`backend/src/lib/acesso.ts`): `Laudo.liberacao` = ASSINATURA, TESTE ou AVULSO. Assinatura ativa cobre todos os laudos; teste e avulso dão os recursos do Perito àquele laudo.
- **Créditos** (`CreditoLaudo`, `backend/src/lib/creditos.ts`): usados na criação do laudo (ou no desbloqueio do teste), devolvidos se o laudo for excluído antes de emitir, válidos por 12 meses. Cortesia por script (`backend/scripts/creditos.ts`). Estorno total no Stripe revoga os não usados.
- **Fundadores:** quem assinava no lançamento (`Usuario.fundador`) paga R$ 99/mês para sempre, pelo preço antigo `STRIPE_PRICE_PERITO`.
- **Profissional (R$ 49/mês):** fora de venda; as assinaturas existentes continuam.
- **Antigo Gratuito:** o limite de 2 laudos por mês acabou. Laudos criados antes continuam emitindo com marca d'água (regra `LEGADO`); um crédito neles tira a marca.
- **Limites por plano:** `backend/src/lib/limites.ts`; preços e regras da oferta: `backend/src/lib/oferta.ts` (espelhados em `frontend/lib/planos.ts`).
- **Cobrança:** Stripe Checkout. Assinatura no cartão (mensal ou anual); avulso e pacote em pagamento único, cartão ou Pix (o Pix confirma pelo webhook `checkout.session.async_payment_succeeded`).
- **Portal do cliente:** cancelar, trocar o cartão e ver as faturas ficam em Configurações → "Gerenciar assinatura".
- **Cancelamento:** vale até o fim do período pago. Depois disso, o webhook rebaixa a conta e os laudos da assinatura ficam aguardando liberação (crédito ou nova assinatura); os PDFs emitidos seguem disponíveis.

---

## 3. Modelos de laudo (8 tipos)

| Tipo | Prefixo | Natureza | Itens chamados de |
|---|---|---|---|
| Inspeção Predial | IP | com análise (diagnóstico, causa e recomendação; prioridades 1/2/3) | Anomalias |
| Laudo de Patologias | LP | com análise; classificação por origem e natureza | Anomalias |
| Laudo de Constatação | LC | constatação: o fato, sem causa nem reparo | Constatações |
| Vistoria Cautelar (de vizinhança) | VC | constatação; IBAPE/SP 2025, croqui com V e O | Constatações |
| Vistoria de Locação | VL | constatação | Ambientes |
| Vistoria de Entrega e Recebimento de Obra | EO | constatação e conformidade; o perito não indica reparo | Ocorrências |
| Relatório Fotográfico | RF | constatação | Registros |
| **Laudo Pericial** | PE | perícia com nexo causal, capítulos, quesitos e anexos | Ocorrências |

- O tipo legado `ENTREGA_IMOVEL` está oculto. Foi dividido em Locação e Entrega de Obra.
- O perfil de cada tipo (com ou sem análise causal, grau de risco ou prioridade) está em `lib/modalidade.ts`, que existe no backend e no frontend.
- As ressalvas padrão por tipo ficam em `lib/limitacoes.ts`.

### Base normativa aplicada
- **ABNT NBR 13752:2024** (Perícias de engenharia na construção civil):
  - constatação (6.4.1);
  - cautelar (7.3.3.2);
  - causalidade (6.4.3 e 7.3.3.4, com classificação por origem e natureza em 7.3.3.4.5);
  - entrega de obra (7.3.3.6);
  - conteúdo mínimo do laudo pericial (7.3.3.4.8).
- **Norma de Inspeção Predial do IBAPE (30/06/2025):** patamares de prioridade 1/2/3, avaliação da manutenção e do uso, documentos solicitados e disponibilizados, sistemas não inspecionados e periodicidade.
- **Norma de Vistoria Cautelar de Vizinhança do IBAPE/SP (2025):** nível de vistoria, croqui, padrão construtivo, estado de conservação, uso e ocupação, autorização de acesso.
- **Demais referências:** CPC art. 473, Norma Básica para Perícias do IBAPE/SP (2015), Res. CONFEA 1.137/2023 (ART) e Res. CAU/BR 91/2014 (RRT).

### Laudo Pericial (publicado em 27/11/2026, layout v19)
- **Capítulos** editáveis, cada um com as opções "automático", "texto próprio" ou "ignorar":
  - objeto, objetivo e finalidade;
  - pressupostos e ressalvas;
  - vistorias;
  - documentos e histórico;
  - metodologia;
  - ocorrências;
  - nexo causal;
  - consequências e reparos (opcional);
  - quesitos;
  - conclusão.
- **Quesitos** por parte (juízo, autor, réu e outras), com resposta fundamentada.
- **Identificação pericial:** atuação (perito do juízo, em arbitragem ou contratado), processo, juízo e partes.
- **Importação de laudo do Word (.docx):** o texto é separado em capítulos. É a única importação de laudo pronto do produto.
- **Documentos em PDF como anexos**, com relação de anexos e termo de encerramento.
- **O DOCX segue a mesma estrutura do PDF.** Os helpers compartilhados ficam em `backend/src/lib/pericial.ts`.

---

## 4. Como o usuário usa

1. **Novo laudo** → escolhe o tipo.
2. **Etapa 1 — Dados gerais:**
   - solicitante e CPF/CNPJ, com máscara;
   - endereço com autocomplete e mapa (planos pagos), mais o complemento;
   - data da vistoria, responsável técnico e CREA/CAU.
3. **Etapa 2 — Campos específicos do tipo:** seções numeradas com índice lateral que mostra o que falta, opção "Outros" e campos de lista. Na cautelar fica o editor do croqui, onde o perito posiciona V e O no mapa.
4. **Etapa 3 — Itens do laudo:**
   - **conteúdo da ficha:** título, observação, local, sistema, extensão e fotos (várias por item);
   - **data das fotos:** a data e a hora saem na legenda, lidas do EXIF, e o GPS é descartado;
   - **"Redigir com assistência" e "Redigir todas":** transformam a anotação de campo em texto técnico;
   - **"Preencher pela foto" (Perito, avulso e teste):** a IA preenche a ficha a partir da foto e só preenche o que está vazio;
   - **classificação:** prioridade ou grau de risco, feita pelo profissional;
   - **fechamento:** conclusão (redigida pela IA no Perito, no avulso, no teste e no Profissional legado), encerramento com ART/RRT e ressalvas.
5. **Prévia:**
   - mostra avisos (item sem foto, ART em branco, conclusão vazia, classificação pendente);
   - bloqueia a emissão quando há inconsistência, como marcações `[a completar]` no texto ou uma conclusão que ficou desatualizada;
   - "Gerar PDF" **emite** o laudo.
6. **Laudo emitido não muda:**
   - baixar de novo entrega **os mesmos bytes**;
   - para corrigir, o usuário edita e usa **"Emitir revisão"**: o número ganha R2, R3 e assim por diante, e a versão anterior fica preservada.
7. O rascunho é **salvo automaticamente**.

**Configurações:**
- perfil (nome, formação e CREA/CAU);
- emitente: pessoa física ou empresa;
- logo e carimbo;
- "a cara do seu PDF": cor da marca e contatos no cabeçalho e no rodapé;
- plano, uso do mês e assinatura.

**Ajuda:**
- o botão "Ajuda" leva ao e-mail ou ao WhatsApp de suporte;
- o **chat de suporte com IA** responde só com base numa base de conhecimento fechada (`backend/src/lib/suporte/base.ts`);
- o chat tem limite por usuário e um teto diário de gasto (`SUPORTE_ORCAMENTO_DIA_USD`, padrão US$ 2) e não mexe em assinatura.

---

## 5. Arquitetura

```
LaudoIA/                 (monorepo, npm workspaces)
├── frontend/            Next.js 15.5 (App Router) · React 19 · Clerk 6 · Tailwind/shadcn  → Vercel
├── backend/             Express 4 · Prisma 5 · Puppeteer · docx 9 · Stripe 22             → Render (free)
├── marketing/           peças de Instagram/YouTube, Google Ads (fontes HTML + render)
└── .github/workflows/   ci.yml · keep-alive.yml · manutencao.yml
```

| Serviço | Uso |
|---|---|
| **Vercel** | Frontend (vistorin.com.br) e Vercel Analytics |
| **Render (free)** | API (vistorin.onrender.com). Dorme após 15 min sem uso; o UptimeRobot pinga `/keepalive` a cada 5 min |
| **Supabase** | PostgreSQL. Storage, no bucket privado `laudos-emitidos`, para os PDFs emitidos. A Data API fica desligada e todo o acesso passa pelo Prisma |
| **Clerk** | Login, com instância de produção em `clerk.vistorin.com.br` |
| **Cloudinary** | Fotos, com upload assinado pela API (`/api/uploads/assinatura`) |
| **OpenRouter** | Modelos de IA |
| **Google Maps** | Geocoding, Places (autocomplete) e Static Maps (mapa e croqui) |
| **Stripe** | Assinaturas, Checkout, portal do cliente e webhook |
| **Zoho Mail** | contato@vistorin.com.br. O DNS fica no Registro.br |

### Páginas do frontend
- **Públicas:**
  - `/` (landing) e `/planos`;
  - `/modelo-de-laudo` e `/modelo-de-laudo/[slug]` (8 páginas de modelo, uma por tipo);
  - `/exemplo` e `/exemplo/laudo-pericial` (laudos de exemplo com dados fictícios);
  - `/blog` e `/blog/[slug]`;
  - `/termos` e `/privacidade`;
  - `/sign-in` e `/sign-up`.
- **Logadas:**
  - `/dashboard` ("Meus laudos");
  - `/novo-laudo` e `/novo-laudo/[tipo]`;
  - `/laudo/[id]`, `/laudo/[id]/editar` e `/laudo/[id]/preview`;
  - `/configuracoes`.
- **SEO:** sitemap dinâmico, robots, og:image e JSON-LD. Há também rastreio de conversões para o Google Ads.

### Endpoints da API
| Grupo | Rotas |
|---|---|
| Saúde | `GET /health`, `GET /keepalive` (faz `SELECT 1`) |
| Usuário | `GET/PUT /api/usuarios/me` |
| Laudos | `POST/GET /api/laudos`, `GET/PUT/DELETE /api/laudos/:id`, `GET /api/laudos/:id/encerramento` |
| IA | `POST /api/ia/enriquecer`, `/legenda`, `/conclusao`, `/analisar-imagem` |
| Documento | `POST /api/pdf/gerar` (emissão, revisão e download), `POST /api/pdf/gerar-docx` |
| Mapas | `POST /api/mapas/buscar`, `/autocomplete`; `GET /api/mapas/imagem`, `/croqui` |
| Arquivos | `POST /api/uploads/assinatura`, `DELETE /api/anexos/:laudoId` |
| Stripe | `POST /api/stripe/create-checkout-session`, `GET /api/stripe/portal` e o webhook (corpo raw) |
| Blog | `GET /api/blog`, `GET /api/blog/:slug`, `POST /api/blog/gerar-lote` (protegido por chave) |
| Suporte | `POST /api/suporte/chat` |
| Manutenção | `POST /api/manutencao/executar` (protegido por chave) |

### Banco de dados (Prisma)
- **`Usuario`:**
  - perfil, formação e CREA/CAU;
  - logo, carimbo e empresa;
  - cor e contatos do PDF;
  - plano;
  - contadores do mês (`laudosMes`, `analisesImagemMes`, `mesReferencia`);
  - campos do Stripe e `planoValidoAte`.
- **`Laudo`:**
  - tipo, status (RASCUNHO, GERADO ou FINALIZADO), dados gerais, mapa e número;
  - `respostasTemplate`: campos da etapa 2. **Todo dado novo de formulário entra aqui**;
  - `observacoes`: os itens;
  - `conteudoGerado`: conclusão, capítulos e **emissão**;
  - `conclusaoSourceHash`.
- **`PostBlog`:** artigos do blog.
- **`PerguntaSuporte`:** perguntas do chat, sem vínculo com a conta, com pseudônimo, tokens e custo.
- **`EventoLaudo`:** registro de ações, desde 07/12/2026.
  - ações registradas: criado, excluido, emitido, revisado, pdf_baixado, docx_exportado, exportacao_bloqueada, fora_do_plano e falha_exportacao;
  - retenção de 12 meses;
  - consulta: `npx tsx scripts/eventos.ts <usuarioId> [dias]`.
- **Todas as tabelas têm RLS ligado.** Toda tabela nova precisa de `ENABLE ROW LEVEL SECURITY` na migração.

### Emissão e versões do layout
- Na emissão, o laudo é **congelado**:
  - snapshot dos dados, plano e perfil do emitente;
  - hash, número de revisão e `layoutVersion`.
- O PDF é guardado no Supabase Storage, e o download serve esses bytes.
- **Toda mudança de conteúdo do PDF exige uma nova `LAYOUT_VERSION`** (`backend/src/lib/emissao.ts`, hoje **20**). Laudos já emitidos nunca mudam.
- Histórico do layout:
  - v5: sumário;
  - v7: itens mínimos da NBR 13752;
  - v8: origem e natureza;
  - v9: data das fotos;
  - v10: cautelar IBAPE/SP 2025;
  - v11: inspeção IBAPE 2025;
  - v12: identidade de cada tipo;
  - v13: croqui manual;
  - v14: revisão dos sete modelos;
  - v15: identidade do escritório e entrega de obra;
  - v17: parágrafos e fotos mais leves;
  - v18: texto formatado e bloqueio de marcações;
  - v19: Laudo Pericial;
  - v20: cabeçalho em nome próprio como timbre profissional (nome, formação e registro).

### Inteligência artificial
| Uso | Modelo padrão |
|---|---|
| Redação, conclusão e leitura de foto nos planos pagos | `openai/gpt-6.1-terra` (US$ 1 / US$ 5 por 1M de tokens) |
| Gratuito e último recurso | `openai/gpt-6-luna` (US$ 0,10 / US$ 0,50) |

- O padrão fica em `backend/src/lib/modelosIA.ts`. As variáveis `AI_MODEL_*` no Render têm prioridade.
- **Custo medido:**
  - cerca de US$ 0,005 por item redigido;
  - cerca de US$ 0,08 por laudo de 8 itens, mais cerca de US$ 0,10 com fotos;
  - um usuário Perito no teto de 300 fotos custa cerca de US$ 2,30 por mês.
- **Regras da IA:**
  - não classifica;
  - nos tipos de constatação, descreve só o fato;
  - faz perguntas quando falta informação.
  - A versão do prompt é gravada em cada item.
- **Decisão do dono:** só migrar para modelos top de linha quando houver vendas.

---

## 6. Guarda de dados (LGPD)

- **PDF emitido:** guardado indefinidamente no Supabase Storage, em bucket privado.
- **Fotos originais de laudo emitido:** apagadas do Cloudinary **6 meses após a última emissão**.
  - Depois disso, revisão e DOCX ficam bloqueados, e o PDF continua com as fotos.
  - O prazo está nos Termos, na Privacidade e na tela de emissão.
- **Fotos órfãs** (removidas, de laudo excluído ou abandonadas): apagadas pela rotina diária, com carência de 3 dias.
- A exclusão real só acontece com `LIMPEZA_FOTOS_ATIVA=true` no Render, que **está ligada**.
- **Excluir um laudo** apaga as fotos e o PDF guardado.
- **Eventos:** retenção de 12 meses.

---

## 7. Operação

| Rotina | Onde | Quando |
|---|---|---|
| CI (tsc e testes do backend e do frontend) | GitHub Actions `ci.yml` | a cada push |
| Manutenção diária (limpeza de fotos e eventos, guarda de PDFs) | GitHub Actions `manutencao.yml` → `POST /api/manutencao/executar` | 03:00 (Brasília) |
| Evitar a pausa do Supabase | GitHub Actions `keep-alive.yml` → `/keepalive` | a cada 6 h |
| Evitar o cold start do Render | UptimeRobot → `/keepalive` | a cada 5 min |

**Deploy:**
- O push na `main` publica o frontend na Vercel e a API no Render.
- **As migrações do Prisma não rodam sozinhas.** É preciso rodar `npx prisma migrate deploy` antes do push que depende delas, e só com autorização do dono.

**Variáveis de ambiente (só os nomes):**
- **Backend (Render):**
  - banco e storage: `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET_LAUDOS`;
  - IA: `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` (só o blog), `AI_MODEL_*`, `AI_TIMEOUT_MS`;
  - serviços externos: `GOOGLE_MAPS_API_KEY`, `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `CLOUDINARY_URL`;
  - Stripe: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PROFISSIONAL`, `STRIPE_PRICE_PERITO`;
  - manutenção e blog: `MANUTENCAO_KEY`, `LIMPEZA_FOTOS_ATIVA`, `BLOG_ADMIN_KEY`;
  - suporte: `SUPORTE_SALT`, `SUPORTE_ORCAMENTO_DIA_USD`;
  - geral: `FRONTEND_URL`, `NODE_ENV`.
  - **Não definir** `PORT` nem `PUPPETEER_EXECUTABLE_PATH` no Render.
- **Frontend (Vercel):**
  - `NEXT_PUBLIC_API_URL`;
  - Clerk: `NEXT_PUBLIC_CLERK_*` e `CLERK_SECRET_KEY`;
  - `NEXT_PUBLIC_CLOUDINARY_*`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`;
  - suporte: `NEXT_PUBLIC_SUPORTE_EMAIL` ou `NEXT_PUBLIC_SUPORTE_WHATSAPP`, que tem prioridade.
- **Ambiente local:** o `.env` local usa chaves de **teste** do Stripe e do Clerk, mas aponta para o **mesmo Supabase de produção**.

**Desenvolvimento local:**
```bash
npm install          # na raiz, instala os dois workspaces
npm run dev          # frontend :3000 + backend :3001
cd backend && npm test
cd frontend && npm test
```
- No Windows, o PDF local precisa de `PUPPETEER_EXECUTABLE_PATH` no `.env`, apontando para o Chrome em `%USERPROFILE%\.cache\puppeteer`.
- Se o `tsx watch` travar a porta 3001, mate o processo e reinicie.

**Problemas conhecidos de produção (já resolvidos):**
- **Chaves de desenvolvimento do Clerk** não funcionam no domínio publicado.
- **Supabase free:** pausa depois de cerca de 1 semana sem uso. O keep-alive resolve; se acontecer, restaure no painel.
- **Logs do Supabase:** respostas da Data API desligada aparecem nos logs. É ruído, não é erro.
- **Sitemap:** `app/sitemap.ts` precisa de `revalidate`.

---

## 8. Marketing e conteúdo

- **Landing:** posicionamento "ferramenta, não IA", seção de responsabilidade do profissional e disclaimer.
- **8 páginas "Modelo de laudo"**, uma por tipo:
  - estrutura conforme a norma, ficha de exemplo e erros comuns;
  - dados em `frontend/lib/modelosLaudo.ts`.
- **Laudos de exemplo públicos:** um geral e um pericial.
- **Blog:**
  - 8 artigos publicados;
  - o gerador por IA usa uma lista fechada do que o produto faz (`FEATURES_REAIS`), para não prometer recurso que não existe;
  - a normalização de títulos está corrigida.
- **Pasta `marketing/`:** peças de Instagram (feed, stories, destaques, anúncio), banner e miniatura do YouTube, reels da marca e roteiro de Google Ads para Entrega de Obra.

---

## 9. Decisões do dono (vigentes)

- **Formato livre adiado (30/11/2026):** não haverá agora um tipo livre para importar um laudo pronto fora do Pericial. Se voltar ao tema, a proposta pronta é reaproveitar o motor do Pericial, só para os planos pagos.
- **Parecer Técnico de assistente (CPC 477 §1º) e tabela de custos do Pericial:** em **stand-by**.
- **Inspeção predial:** mantém o nível de inspeção e usa prioridade 1/2/3 no lugar do grau de risco. A causa aparece como "hipótese de causa" e a avaliação da manutenção é opcional, com aviso.
- **Dados novos de formulário** vão em `respostasTemplate`, nunca em coluna nova. Uma coluna nova alteraria o hash de laudos já emitidos.
- **Modelos de IA:** continuam Terra e Luna até haver vendas.
- **Contas especiais:** contas Perito de cortesia, a conta do dono e um cliente reembolsado mantido no Profissional até 22/12/2026. Nenhuma delas deve ser alterada sem o dono pedir.

---

## 10. Pendências

**Do dono (fora do código):**
- Configurar no Stripe os produtos e preços da nova oferta (passo a passo em `docs/stripe-nova-oferta.md`) e cadastrar as 4 variáveis no Render.
- Ativar **motivos de cancelamento** no portal do cliente do Stripe.
- Confirmar se uma conta Perito sem Stripe criada em 10/11/2026 é cortesia.
- Confirmar que o backend é o único serviço free no Render (limite de 750 h/mês).
- Itens antigos:
  - Sentry;
  - restrição das chaves do Google Maps;
  - limite de gasto no OpenRouter;
  - 2FA nas contas dos serviços;
  - Google Search Console com o sitemap.

**Do produto (ideias, sem decisão):**
- Opção "Responsável Técnico / Responsável Técnica" no perfil para a assinatura do PDF.
- Plano avulso ou trimestral para quem faz laudos esporádicos.
- Guarda de dados, etapa 3: fotos privadas com URL assinada.
- Limpeza de rascunhos abandonados. Depende de envio de e-mail, infraestrutura que ainda não existe.
- Laudo Pericial:
  - "Redigir conclusão" por IA;
  - tabelas no DOCX, que hoje saem como texto.
