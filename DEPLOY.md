# Deploy — Vistorin

Frontend → **Vercel** · Backend → **Render** · Banco → **Supabase** (já em produção).

## 0. Pré-requisitos no Stripe (modo teste ou live)

1. Crie 2 produtos recorrentes mensais no Stripe Dashboard:
   - **Vistorin Profissional** — R$49/mês → copie o `price_...`
   - **Vistorin Perito** — R$99/mês → copie o `price_...`
   - (Já temos: `STRIPE_PRICE_PROFISSIONAL=price_1TlcZCBCDNrmUPJFBiINzhNr`, `STRIPE_PRICE_PERITO=price_1TlcaYBCDNrmUPJFvxBrNXtU`)
2. Em **Developers → API keys**, copie `STRIPE_SECRET_KEY` (`sk_test_`/`sk_live_`) e a publishable (`pk_...`).
3. O `STRIPE_WEBHOOK_SECRET` (`whsec_...`) você obtém **após** criar o endpoint do webhook (passo 2 abaixo).

## 1. Backend — Render

1. New → **Web Service** → conecte o repositório GitHub.
2. Configurações:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install && npx prisma generate && npm run build`
   - **Start Command:** `npm start`
   - **Node Version:** 24 (mínimo 22.12, exigido pelo puppeteer 25), fixada pela variável `NODE_VERSION=24` (abaixo), que tem prioridade sobre o `backend/.node-version`. Com Node abaixo de 22.12 o `npm run build` falha de propósito e o deploy anterior continua no ar.
3. Variáveis de ambiente (Environment):
   ```
   DATABASE_URL=postgresql://...:6543/postgres?pgbouncer=true
   DIRECT_URL=postgresql://...:5432/postgres
   CLERK_SECRET_KEY=sk_live_...
   CLERK_PUBLISHABLE_KEY=pk_live_...
   OPENROUTER_API_KEY=sk-or-...
   OPENROUTER_MODEL=google/gemini-2.5-flash
   GOOGLE_MAPS_API_KEY=AIza...
   CLOUDINARY_URL=cloudinary://API_KEY:API_SECRET@dkwwwgcdm
   SUPABASE_URL=https://<projeto>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=...      # service_role (ou sb_secret_...)
   MANUTENCAO_KEY=...                 # texto aleatório; igual ao secret do GitHub
   LIMPEZA_FOTOS_ATIVA=true           # só depois de conferir uma simulação (seção 6)
   STRIPE_SECRET_KEY=sk_live_...
   STRIPE_WEBHOOK_SECRET=whsec_...   # preencher após o passo 2
   STRIPE_PRICE_PROFISSIONAL=price_...
   STRIPE_PRICE_PERITO=price_...
   FRONTEND_URL=https://vistorin.com.br
   PORT=3001
   NODE_ENV=production
   NODE_VERSION=24                    # versão do Node no Render (puppeteer 25 exige >= 22.12)
   ```
   > `NODE_ENV=production` faz o `postinstall` baixar o Chrome do Puppeteer (Linux). Se o Puppeteer não localizar o binário, defina também `PUPPETEER_EXECUTABLE_PATH` apontando para o `chrome` instalado (veja os logs do build para o caminho exato em `~/.cache/puppeteer/chrome/linux-*/chrome-linux64/chrome`).

## 2. Webhook do Stripe

Após o backend subir (produção: `https://vistorin.onrender.com`):
- Stripe → Developers → **Webhooks** → Add endpoint
- URL: `https://vistorin.onrender.com/api/stripe/webhook`
- Eventos: `checkout.session.completed`, `customer.subscription.deleted`, `invoice.payment_failed`
- Copie o **Signing secret** (`whsec_...`) para `STRIPE_WEBHOOK_SECRET` no Render e redeploy.

## 3. Frontend — Vercel

1. New Project → conecte o repositório.
2. **Root Directory:** `frontend` (framework Next.js detectado automaticamente).
3. Variáveis de ambiente:
   ```
   NEXT_PUBLIC_API_URL=https://vistorin.onrender.com
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...
   CLERK_SECRET_KEY=sk_live_...
   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=dkwwwgcdm
   NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=laudoia-uploads
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
   NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
   NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
   NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
   NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard
   ```
4. Deploy.

## 4. Domínio + Clerk produção

- **Vercel → Settings → Domains** → adicionar `vistorin.com.br`; no Registro.br apontar os nameservers conforme instruções do Vercel.
- **Clerk:** criar instância de **produção**, nome do app "Vistorin", adicionar `vistorin.com.br` como domínio autorizado, copiar `pk_live_`/`sk_live_` para Vercel e Render.

## 5. Checklist pós-deploy

- [ ] `https://vistorin.com.br` abre a landing
- [ ] Sign-up / login em produção
- [ ] Criar laudo (3 etapas) + autocomplete + IA + foto
- [ ] Gerar PDF baixa
- [ ] Stripe checkout (cartão teste `4242 4242 4242 4242`)
- [ ] Webhook atualiza o plano após pagamento
- [ ] Portal do Stripe abre em Configurações
- [ ] Exportar DOCX (plano Perito)

## 6. Guarda de PDFs e fotos (rotina diária)

O PDF de cada laudo emitido é guardado no Supabase Storage (bucket privado
`laudos-emitidos`, criado sozinho na primeira gravação). As fotos originais são
apagadas do Cloudinary 6 meses após a emissão, e fotos que nenhum laudo usa
mais são apagadas pela rotina diária (`.github/workflows/manutencao.yml`).

1. Render: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CLOUDINARY_URL` e
   `MANUTENCAO_KEY` (sem `LIMPEZA_FOTOS_ATIVA` por enquanto).
2. GitHub → Settings → Secrets and variables → Actions → secret
   `MANUTENCAO_KEY` com o mesmo valor.
3. Actions → **manutencao** → Run workflow (simular marcado). Conferir no log:
   `pdfs.guardados`, `orfas.orfas` e `prazoDeGuarda.imagens`.
4. Números coerentes → `LIMPEZA_FOTOS_ATIVA=true` no Render. A partir daí a
   execução das 03:00 apaga de verdade.

Sem as variáveis do Supabase, o app funciona como antes (renderiza o PDF a
cada download) e a rotina não apaga nenhuma foto pelo prazo.
