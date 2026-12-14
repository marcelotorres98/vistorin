# Vistorin

SaaS para engenheiros e arquitetos produzirem laudos técnicos de engenharia conforme as normas: NBR 13752:2024, IBAPE e CPC, art. 473. O laudo sai com fotos numeradas, mapa, classificação feita pelo profissional e PDF pronto para assinar. Produção: **https://vistorin.com.br**.

> 📘 **Documento completo da ferramenta:** [VISTORIN.md](VISTORIN.md). Inclui planos, os 8 modelos de laudo, arquitetura, endpoints, banco, emissão e layout, IA, guarda de dados, operação, decisões e pendências.
> 🚀 **Publicação e configuração dos serviços:** [DEPLOY.md](DEPLOY.md).

## Stack

- **Frontend:** Next.js 15.5 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui e Clerk. Publicado na Vercel.
- **Backend:** Express 4, TypeScript, Prisma 5, Puppeteer (PDF), docx (Word) e Stripe. Publicado no Render.
- **Banco:** PostgreSQL no Supabase. Os PDFs emitidos ficam no Supabase Storage.
- **Serviços:** OpenRouter (IA), Cloudinary (fotos), Google Maps (mapas e croqui).

## Estrutura

```
LaudoIA/                 monorepo (npm workspaces)
├── frontend/            Next.js → Vercel
├── backend/             Express + Prisma → Render
├── marketing/           peças de Instagram, YouTube e Google Ads
└── .github/workflows/   CI, manutenção diária e keep-alive
```

## Desenvolvimento

```bash
npm install                                          # na raiz: instala os dois workspaces
cp frontend/.env.local.example frontend/.env.local   # preencher
cp backend/.env.example backend/.env                 # preencher
npm run dev                                          # frontend :3000 + backend :3001
```

Testes:

```bash
cd backend && npm test
cd frontend && npm test
```

## Regras importantes

- **Migrações não rodam no deploy.** Rode `cd backend && npx prisma migrate deploy` **antes** do push que depende delas. Toda tabela nova precisa de `ENABLE ROW LEVEL SECURITY`.
- **Laudo emitido não muda.** Toda mudança de conteúdo do PDF exige subir a `LAYOUT_VERSION` em `backend/src/lib/emissao.ts`.
- **Dados novos de formulário** vão em `respostasTemplate`, não em coluna nova.
- **O push na `main` publica** o frontend e o backend.
