# Vistorin

Plataforma SaaS para engenheiros gerarem laudos técnicos profissionais de forma rápida e estruturada.

## Stack

- **Frontend:** Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Clerk
- **Backend:** Node.js + Express + TypeScript + Prisma
- **Banco:** PostgreSQL (Supabase)
- **IA:** OpenRouter (`google/gemini-flash-1.5` por padrão)
- **PDF:** Puppeteer · **Mapas:** Google Maps · **Fotos:** Cloudinary
- **Deploy:** Frontend → Vercel · Backend → Render

## Estrutura

Monorepo com npm workspaces:

```
vistorin/
├── frontend/   # Next.js (Vercel)
└── backend/    # Express + Prisma (Render)
```

## Desenvolvimento

```bash
# Instalar dependências (raiz instala os dois workspaces)
npm install

# Configurar variáveis de ambiente
cp frontend/.env.local.example frontend/.env.local
cp backend/.env.example backend/.env

# Rodar frontend + backend juntos
npm run dev
```

- Frontend: http://localhost:3000
- Backend: http://localhost:3001

## Migrations (Prisma)

```bash
cd backend
npx prisma migrate dev --name init
npx prisma generate
```
