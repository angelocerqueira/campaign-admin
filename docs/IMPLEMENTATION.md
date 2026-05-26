# Matilha · Gestão de Campanhas · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar plataforma admin de campanhas promocionais (listagem + detalhe/edição com upload de PDFs) em 4-6h, seguindo o princípio "solução enxuta, estável e bem explicada vence solução grande e frágil."

**Architecture:** Monorepo pnpm com 3 pacotes — `backend` (Express + Prisma + Postgres via Docker), `frontend` (Vite + React + Tailwind + shadcn/ui), `shared` (Zod schemas compartilhados como single source of truth). Validação dupla, error format único, soft-delete preparado.

**Tech Stack:** Node 20+, pnpm 9, TypeScript, Express 4, Prisma 5, PostgreSQL 16, Zod, Multer, Pino, express-rate-limit, Vite, React 18, React Router 6, TanStack Query 5, Tailwind 3, shadcn/ui, Lucide React, Vitest, Supertest.

---

## 0. Pré-execução · contexto e decisões finas

### 0.1 · Referências obrigatórias

| Doc | O quê | Onde |
|---|---|---|
| Brief original | Requisitos do teste | `docs/teste-tecnico.pdf` |
| PRD | What · escopo · contratos API · regras de negócio | `docs/PRD.md` |
| Design | How visual · tokens · componentes · mapeamento shadcn | `docs/design.md` |
| Protótipo HTML | Pixel reference das telas | `docs/prototipo-design.html` |

**Antes de cada Task,** abra a seção referenciada do PRD/design pra ter os critérios de aceite à mão.

### 0.2 · Decisões finas (resolvidas)

| Pergunta | Decisão |
|---|---|
| Mono ou multi-repo? | **Monorepo pnpm workspaces** · 3 packages (`backend`, `frontend`, `shared`) |
| Single source of truth de schemas? | **`shared/schemas.ts`** importado por BE e FE (Zod) |
| Error response format? | **Custom enxuto** — `{ error: { code, message, details? } }` (RFC 7807 é overkill) |
| Storage local PDFs? | **`backend/uploads/<uuid>.pdf`** · servido via `express.static` em rota `/files/<uuid>.pdf` |
| Filename do PDF salvo? | **UUID gerado server-side** (`crypto.randomUUID()`) · nome do cliente ignorado |
| Soft delete query? | **Filter `WHERE deletedAt IS NULL` em todas as queries de leitura** |
| Migration approach? | **`prisma migrate dev --name init`** · 1 migration inicial · seed via `prisma/seed.ts` |
| Seed volume? | **10 campanhas** (3 ACTIVE, 3 DRAFT, 2 PAUSED, 2 ARCHIVED · variadas com/sem PDFs) |
| Rate limit em dev? | **Memory store** (`express-rate-limit` default) · Redis preparado mas opcional |
| Logger destination? | **stdout JSON** (Pino default) · pretty em dev via `pino-pretty` quando `NODE_ENV !== 'production'` |
| Request ID? | **`pino-http` gera `req.id`** automaticamente · response header `X-Request-Id` |
| CORS? | **Liberado pra `http://localhost:5173` em dev** · configurável via env |
| Server port? | **Backend 3001, Frontend 5173** (default Vite) · `VITE_API_URL=http://localhost:3001` |
| Path alias FE? | **`@/` aponta pra `frontend/src/`** (padrão shadcn/ui) |

### 0.3 · Adaptação ao TDD strict

O skill recomenda TDD bite-sized (write test → fail → impl → pass → commit por função). Para teste técnico de **4-6h timebox**, aplicar TDD strict adiciona ~40% de overhead que não cabe.

**Adaptação consciente:**
- Implementação de routes/services primeiro
- Smoke tests **ao final de cada bloco BE** cobrindo o happy path + 2-3 edge cases críticos por endpoint
- Cobertura alvo: 5-7 testes Supertest + 2 testes Zod (validações)
- Sem coverage threshold

> Em produto real ou escopo maior, faria TDD strict. Aqui é trade-off documentado · não esquecimento.

### 0.4 · Critério de "pronto"

Ao final, qualquer dev clona o repo e roda:

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```

E tem:
- API em `http://localhost:3001` respondendo todos os 5 endpoints
- Frontend em `http://localhost:5173` com listagem + detalhe funcionais
- 10 campanhas seeded com PDFs de exemplo
- Validações ativas em FE e BE
- Rate limit ativo (verifiable via 429 em rajada)
- Logs estruturados visíveis no stdout
- `pnpm test` rodando suite com tudo verde

---

## 1. Estrutura de arquivos

```
matilha-teste/
├── docs/
│   ├── PRD.md                          (existente)
│   ├── design.md                       (existente)
│   ├── IMPLEMENTATION.md               (este arquivo)
│   ├── prototipo-design.html           (existente)
│   └── teste-tecnico.pdf               (existente)
│
├── docker-compose.yml                  (CREATE Task 1)
├── .env.example                        (CREATE Task 1)
├── .gitignore                          (CREATE Task 1)
├── pnpm-workspace.yaml                 (CREATE Task 1)
├── package.json                        (CREATE Task 1 · root scripts)
├── README.md                           (CREATE Task 10)
│
├── shared/
│   ├── package.json                    (CREATE Task 1)
│   ├── tsconfig.json                   (CREATE Task 1)
│   └── src/
│       ├── index.ts                    (CREATE Task 2 · re-exports)
│       ├── schemas/
│       │   └── campaign.ts             (CREATE Task 2 · Zod schemas)
│       └── types/
│           └── errors.ts               (CREATE Task 2 · error codes)
│
├── backend/
│   ├── package.json                    (CREATE Task 1)
│   ├── tsconfig.json                   (CREATE Task 1)
│   ├── prisma/
│   │   ├── schema.prisma               (CREATE Task 2)
│   │   ├── seed.ts                     (CREATE Task 2)
│   │   └── migrations/                 (AUTO via prisma migrate)
│   ├── uploads/                        (gitignored · runtime)
│   ├── tests/
│   │   ├── helpers.ts                  (CREATE Task 6)
│   │   └── campaigns.test.ts           (CREATE Task 6)
│   └── src/
│       ├── server.ts                   (CREATE Task 3)
│       ├── env.ts                      (CREATE Task 3 · env validation)
│       ├── lib/
│       │   ├── prisma.ts               (CREATE Task 3)
│       │   ├── logger.ts               (CREATE Task 3)
│       │   └── errors.ts               (CREATE Task 3 · AppError class)
│       ├── middlewares/
│       │   ├── error-handler.ts        (CREATE Task 3)
│       │   ├── rate-limit.ts           (CREATE Task 3)
│       │   └── upload.ts               (CREATE Task 5 · Multer)
│       ├── routes/
│       │   └── campaigns.ts            (CREATE Tasks 4-5)
│       └── services/
│           ├── campaign.service.ts     (CREATE Tasks 4-5)
│           └── file.service.ts         (CREATE Task 5 · PDF validation/storage)
│
└── frontend/
    ├── package.json                    (CREATE Task 7)
    ├── tsconfig.json                   (CREATE Task 7)
    ├── tsconfig.node.json              (CREATE Task 7)
    ├── vite.config.ts                  (CREATE Task 7)
    ├── tailwind.config.ts              (CREATE Task 7)
    ├── postcss.config.js               (CREATE Task 7)
    ├── components.json                 (CREATE Task 7 · shadcn)
    ├── index.html                      (CREATE Task 7)
    └── src/
        ├── main.tsx                    (CREATE Task 7)
        ├── App.tsx                     (CREATE Task 7 · router)
        ├── index.css                   (CREATE Task 7 · tailwind + tokens)
        ├── lib/
        │   ├── api.ts                  (CREATE Task 7 · fetch client)
        │   ├── query-client.ts         (CREATE Task 7)
        │   ├── utils.ts                (shadcn CLI cria)
        │   └── format.ts               (CREATE Task 8 · date relative)
        ├── components/
        │   ├── ui/                     (shadcn CLI cria · button, input, etc)
        │   ├── AppShell.tsx            (CREATE Task 8 · sidebar + topbar)
        │   ├── StatusBadge.tsx         (CREATE Task 8)
        │   ├── CampaignTable.tsx       (CREATE Task 8)
        │   ├── CampaignFilters.tsx     (CREATE Task 8)
        │   ├── Pagination.tsx          (CREATE Task 8)
        │   ├── DescriptionEditor.tsx   (CREATE Task 9)
        │   ├── PdfUploadCard.tsx       (CREATE Task 9)
        │   └── states/
        │       ├── EmptyState.tsx      (CREATE Task 8)
        │       ├── ErrorState.tsx      (CREATE Task 8)
        │       └── LoadingState.tsx    (CREATE Task 8)
        ├── hooks/
        │   ├── useCampaigns.ts         (CREATE Task 8 · listagem)
        │   ├── useCampaign.ts          (CREATE Task 9 · detalhe)
        │   ├── useUpdateCampaign.ts    (CREATE Task 9)
        │   └── useUploadFile.ts        (CREATE Task 9)
        └── pages/
            ├── CampaignsListPage.tsx   (CREATE Task 8)
            ├── CampaignDetailPage.tsx  (CREATE Task 9)
            └── NotFoundPage.tsx        (CREATE Task 9)
```

**Total a criar:** ~50 arquivos · ~8 deletados/sobrescritos pela CLI do shadcn.

---

## 2. Task 1 · Bootstrap do monorepo + Docker (40 min)

**Goal:** Repo inicializado com workspaces, Docker Compose subindo Postgres, .env documentado, scripts npm de orquestração.

**Files:**
- Create: `docker-compose.yml`
- Create: `.env.example`
- Create: `.gitignore`
- Create: `pnpm-workspace.yaml`
- Create: `package.json` (root)
- Create: `shared/package.json`
- Create: `shared/tsconfig.json`
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`
- Create: `backend/.env.example` (referência ao .env raiz)

### Steps

- [ ] **1.1 · Inicializar git e criar `.gitignore`**

```bash
cd /Users/angelocerqueira/companyOS/matilha-teste
git init
```

`.gitignore`:
```
node_modules/
dist/
build/
.env
.env.local
*.log
.DS_Store
backend/uploads/
!backend/uploads/.gitkeep
coverage/
.vscode/
.idea/
```

- [ ] **1.2 · Criar `docker-compose.yml`**

```yaml
services:
  db:
    image: postgres:16-alpine
    container_name: matilha-db
    environment:
      POSTGRES_USER: matilha
      POSTGRES_PASSWORD: matilha_dev
      POSTGRES_DB: matilha
    ports:
      - "5432:5432"
    volumes:
      - matilha-pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U matilha -d matilha"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  matilha-pgdata:
```

- [ ] **1.3 · Criar `.env.example` (raiz)**

```bash
# Database
DATABASE_URL="postgresql://matilha:matilha_dev@localhost:5432/matilha?schema=public"

# Backend
API_PORT=3001
NODE_ENV=development
LOG_LEVEL=info
CORS_ORIGIN=http://localhost:5173

# Upload limits
MAX_UPLOAD_BYTES=10485760    # 10 MB

# Auth (opcional)
REQUIRE_AUTH=false

# Rate limit (req/min)
RATE_LIMIT_READ=120
RATE_LIMIT_WRITE=30
RATE_LIMIT_UPLOAD=10

# Frontend
VITE_API_URL=http://localhost:3001
```

- [ ] **1.4 · Criar `pnpm-workspace.yaml`**

```yaml
packages:
  - 'backend'
  - 'frontend'
  - 'shared'
```

- [ ] **1.5 · Criar `package.json` raiz**

```json
{
  "name": "matilha-teste",
  "private": true,
  "version": "1.0.0",
  "engines": {
    "node": ">=20",
    "pnpm": ">=9"
  },
  "scripts": {
    "dev": "concurrently -k -n api,web -c blue,green \"pnpm --filter backend dev\" \"pnpm --filter frontend dev\"",
    "build": "pnpm --filter backend build && pnpm --filter frontend build",
    "test": "pnpm --filter backend test",
    "db:up": "docker compose up -d",
    "db:down": "docker compose down",
    "db:migrate": "pnpm --filter backend prisma migrate dev",
    "db:seed": "pnpm --filter backend prisma db seed",
    "db:reset": "pnpm --filter backend prisma migrate reset --force",
    "setup": "pnpm install && pnpm db:up && sleep 4 && pnpm db:migrate && pnpm db:seed"
  },
  "devDependencies": {
    "concurrently": "^9.0.0"
  }
}
```

- [ ] **1.6 · Criar `shared/package.json`**

```json
{
  "name": "shared",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": {
    ".": "./src/index.ts",
    "./schemas/*": "./src/schemas/*.ts",
    "./types/*": "./src/types/*.ts"
  },
  "dependencies": {
    "zod": "^3.23.0"
  }
}
```

- [ ] **1.7 · Criar `shared/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "declaration": true,
    "isolatedModules": true
  },
  "include": ["src/**/*"]
}
```

- [ ] **1.8 · Criar `backend/package.json`**

```json
{
  "name": "backend",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "test": "vitest run",
    "test:watch": "vitest",
    "prisma": "prisma"
  },
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  },
  "dependencies": {
    "@prisma/client": "^5.20.0",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.21.0",
    "express-rate-limit": "^7.4.0",
    "helmet": "^8.0.0",
    "multer": "^1.4.5-lts.1",
    "pino": "^9.4.0",
    "pino-http": "^10.3.0",
    "pino-pretty": "^11.2.2",
    "shared": "workspace:*",
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/multer": "^1.4.12",
    "@types/node": "^22.7.0",
    "@types/supertest": "^6.0.2",
    "prisma": "^5.20.0",
    "supertest": "^7.0.0",
    "tsx": "^4.19.0",
    "typescript": "^5.6.0",
    "vitest": "^2.1.0"
  }
}
```

- [ ] **1.9 · Criar `backend/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "resolveJsonModule": true,
    "allowSyntheticDefaultImports": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*", "prisma/seed.ts", "tests/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **1.10 · Subir Postgres e validar**

```bash
cp .env.example .env
docker compose up -d
docker compose ps
```

Expected: container `matilha-db` rodando, status `healthy`.

- [ ] **1.11 · Instalar deps e validar workspaces**

```bash
pnpm install
```

Expected: instalação completa sem erro · `shared` aparece como link em `backend/node_modules/shared`.

- [ ] **1.12 · Commit**

```bash
git add .
git commit -m "chore: bootstrap monorepo with docker compose + pnpm workspaces"
```

---

## 3. Task 2 · Shared schemas + Prisma schema + seed (35 min)

**Goal:** Modelo de dados implementado, migration aplicada, seed funcional, schemas Zod compartilhados disponíveis.

**Files:**
- Create: `shared/src/index.ts`
- Create: `shared/src/schemas/campaign.ts`
- Create: `shared/src/types/errors.ts`
- Create: `backend/prisma/schema.prisma`
- Create: `backend/prisma/seed.ts`
- Create: `backend/uploads/.gitkeep`

### Steps

- [ ] **2.1 · Criar `shared/src/schemas/campaign.ts`**

```typescript
import { z } from 'zod';

export const CampaignStatusSchema = z.enum(['DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED']);
export type CampaignStatus = z.infer<typeof CampaignStatusSchema>;

export const CampaignSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(3).max(160),
  slug: z.string().regex(/^[a-z0-9-]+$/, 'slug deve conter apenas letras minúsculas, números e hífens').min(3).max(80),
  status: CampaignStatusSchema,
  regulationDescription: z.string().min(1).max(3000),
  regulationFileUrl: z.string().nullable(),
  instructionFileUrl: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Campaign = z.infer<typeof CampaignSchema>;

export const CampaignSummarySchema = CampaignSchema.pick({
  id: true,
  name: true,
  slug: true,
  status: true,
  updatedAt: true,
}).extend({
  hasRegulation: z.boolean(),
  hasInstructions: z.boolean(),
});
export type CampaignSummary = z.infer<typeof CampaignSummarySchema>;

export const UpdateCampaignBodySchema = z.object({
  name: z.string().min(3).max(160).optional(),
  status: CampaignStatusSchema.optional(),
  regulationDescription: z.string().min(1).max(3000).optional(),
}).strict();
export type UpdateCampaignBody = z.infer<typeof UpdateCampaignBodySchema>;

export const ListCampaignsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.preprocess(
    (v) => (v === undefined ? undefined : Array.isArray(v) ? v : [v]),
    z.array(CampaignStatusSchema).optional()
  ),
  search: z.string().trim().max(120).optional(),
  sort: z.enum(['updatedAt:desc', 'updatedAt:asc', 'name:asc', 'name:desc']).default('updatedAt:desc'),
});
export type ListCampaignsQuery = z.infer<typeof ListCampaignsQuerySchema>;

export const ListCampaignsResponseSchema = z.object({
  data: z.array(CampaignSummarySchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
  }),
});
export type ListCampaignsResponse = z.infer<typeof ListCampaignsResponseSchema>;

export const UploadResponseSchema = z.object({
  fileUrl: z.string(),
  updatedAt: z.string().datetime(),
});
export type UploadResponse = z.infer<typeof UploadResponseSchema>;
```

- [ ] **2.2 · Criar `shared/src/types/errors.ts`**

```typescript
import { z } from 'zod';

export const ErrorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'CAMPAIGN_NOT_FOUND',
  'SLUG_CONFLICT',
  'INVALID_FILE',
  'FILE_TOO_LARGE',
  'INVALID_MIME_TYPE',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
]);
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

export const ErrorResponseSchema = z.object({
  error: z.object({
    code: ErrorCodeSchema,
    message: z.string(),
    details: z.unknown().optional(),
    requestId: z.string().optional(),
  }),
});
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
```

- [ ] **2.3 · Criar `shared/src/index.ts`**

```typescript
export * from './schemas/campaign.js';
export * from './types/errors.js';
```

- [ ] **2.4 · Criar `backend/prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum CampaignStatus {
  DRAFT
  ACTIVE
  PAUSED
  ARCHIVED
}

model Campaign {
  id                    String         @id @default(uuid()) @db.Uuid
  name                  String         @db.VarChar(160)
  slug                  String         @unique @db.VarChar(80)
  status                CampaignStatus @default(DRAFT)
  regulationDescription String         @db.Text
  regulationFileUrl     String?        @db.VarChar(500)
  instructionFileUrl    String?        @db.VarChar(500)
  createdAt             DateTime       @default(now())
  updatedAt             DateTime       @updatedAt
  deletedAt             DateTime?

  @@index([deletedAt, updatedAt(sort: Desc)])
  @@index([status, deletedAt])
}
```

- [ ] **2.5 · Rodar migration inicial**

```bash
pnpm --filter backend prisma migrate dev --name init
```

Expected: migration `prisma/migrations/<timestamp>_init/migration.sql` criada · client gerado em `node_modules/.prisma/client`.

- [ ] **2.6 · Criar `backend/prisma/seed.ts`**

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const NOW = new Date();
const minus = (h: number) => new Date(NOW.getTime() - h * 60 * 60 * 1000);

const seedData = [
  { name: 'Black November · Pluri Marcas', slug: 'black-november-pluri-2026', status: 'ACTIVE' as const, hasReg: true, hasInst: true, hoursAgo: 2 },
  { name: 'Cashback Premium · Q2', slug: 'cashback-premium-q2-2026', status: 'ACTIVE' as const, hasReg: true, hasInst: false, hoursAgo: 7 },
  { name: 'Top Lojistas · Edição Verão', slug: 'top-lojistas-verao-2026', status: 'ACTIVE' as const, hasReg: true, hasInst: true, hoursAgo: 96 },
  { name: 'Indique e Ganhe · Renovação', slug: 'indique-ganhe-renovacao', status: 'DRAFT' as const, hasReg: false, hasInst: false, hoursAgo: 30 },
  { name: 'Resgate Acelerado · Tier Carbon', slug: 'resgate-acelerado-carbon', status: 'DRAFT' as const, hasReg: true, hasInst: false, hoursAgo: 1100 },
  { name: 'Plano Família · Lançamento', slug: 'plano-familia-lancamento', status: 'DRAFT' as const, hasReg: false, hasInst: false, hoursAgo: 200 },
  { name: 'Programa Frequência · Setembro', slug: 'programa-frequencia-setembro', status: 'PAUSED' as const, hasReg: true, hasInst: true, hoursAgo: 50 },
  { name: 'Volta às Aulas · 2026', slug: 'volta-aulas-2026', status: 'PAUSED' as const, hasReg: true, hasInst: true, hoursAgo: 720 },
  { name: 'Aniversário Cliente · Q3', slug: 'aniversario-cliente-q3', status: 'ARCHIVED' as const, hasReg: true, hasInst: true, hoursAgo: 1100 },
  { name: 'Liquida Outubro · 2025', slug: 'liquida-outubro-2025', status: 'ARCHIVED' as const, hasReg: true, hasInst: true, hoursAgo: 5000 },
];

const baseDescription = `A campanha oferece cashback acelerado em parceiros selecionados.

Participam clientes ativos das marcas elegíveis, com cashback de 5% a 15% sobre o valor das compras qualificadas, limitado a R$ 500 por CPF/mês.

O cashback é creditado em até 30 dias úteis após a compra confirmada. Estornos cancelam o cashback proporcional. Cashback expira em 12 meses se não utilizado.

Não cumulativo com outras promoções pontuais nem com outros programas de cashback.

Esta campanha é regida pelo regulamento completo anexo a este registro. Em caso de divergência, prevalece o regulamento anexado.`;

async function main() {
  await prisma.campaign.deleteMany({});

  for (const item of seedData) {
    await prisma.campaign.create({
      data: {
        name: item.name,
        slug: item.slug,
        status: item.status,
        regulationDescription: baseDescription,
        regulationFileUrl: item.hasReg ? `/files/seed-${item.slug}-reg.pdf` : null,
        instructionFileUrl: item.hasInst ? `/files/seed-${item.slug}-inst.pdf` : null,
        createdAt: minus(item.hoursAgo + 24),
        updatedAt: minus(item.hoursAgo),
      },
    });
  }

  console.log(`✔ seeded ${seedData.length} campaigns`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
```

> **Nota:** seed referencia PDFs que não existem em disco (URLs apontam pra `/files/seed-*`). Na demo, o link "Abrir" retorna 404 — comportamento esperado pra dados de seed. Avaliador testa upload real via UI · arquivos reais ficam em `uploads/<uuid>.pdf`.

- [ ] **2.7 · Criar `backend/uploads/.gitkeep`** (manter pasta versionada)

```bash
mkdir -p backend/uploads
touch backend/uploads/.gitkeep
```

- [ ] **2.8 · Rodar seed**

```bash
pnpm --filter backend prisma db seed
```

Expected: `✔ seeded 10 campaigns`

- [ ] **2.9 · Validar via Prisma Studio (opcional, 30s)**

```bash
pnpm --filter backend prisma studio
```

Browse pra verificar 10 registros · fecha.

- [ ] **2.10 · Commit**

```bash
git add .
git commit -m "feat(db): prisma schema, migration, seed with 10 campaigns + shared Zod schemas"
```

---

## 4. Task 3 · Backend foundation (server, logger, errors, rate limit) (50 min)

**Goal:** Express server rodando com middleware stack completo (helmet, cors, logger, rate limit, error handler), env validado, Prisma client instanciado. Endpoint health-check responde.

**Files:**
- Create: `backend/src/env.ts`
- Create: `backend/src/lib/logger.ts`
- Create: `backend/src/lib/prisma.ts`
- Create: `backend/src/lib/errors.ts`
- Create: `backend/src/middlewares/error-handler.ts`
- Create: `backend/src/middlewares/rate-limit.ts`
- Create: `backend/src/server.ts`

### Steps

- [ ] **3.1 · `backend/src/env.ts` (env validation com Zod)**

```typescript
import 'dotenv/config';
import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().default(3001),
  DATABASE_URL: z.string().url(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  MAX_UPLOAD_BYTES: z.coerce.number().int().default(10 * 1024 * 1024),
  RATE_LIMIT_READ: z.coerce.number().int().default(120),
  RATE_LIMIT_WRITE: z.coerce.number().int().default(30),
  RATE_LIMIT_UPLOAD: z.coerce.number().int().default(10),
  REQUIRE_AUTH: z.coerce.boolean().default(false),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
```

- [ ] **3.2 · `backend/src/lib/logger.ts`**

```typescript
import pino from 'pino';
import { env } from '../env.js';

export const logger = pino({
  level: env.LOG_LEVEL,
  ...(env.NODE_ENV !== 'production' && {
    transport: {
      target: 'pino-pretty',
      options: { colorize: true, translateTime: 'SYS:HH:MM:ss', ignore: 'pid,hostname' },
    },
  }),
});
```

- [ ] **3.3 · `backend/src/lib/prisma.ts`**

```typescript
import { PrismaClient } from '@prisma/client';
import { logger } from './logger.js';

export const prisma = new PrismaClient({
  log: [
    { emit: 'event', level: 'error' },
    { emit: 'event', level: 'warn' },
  ],
});

prisma.$on('error', (e) => logger.error({ prisma: e }, 'prisma error'));
prisma.$on('warn', (e) => logger.warn({ prisma: e }, 'prisma warn'));
```

- [ ] **3.4 · `backend/src/lib/errors.ts`**

```typescript
import type { ErrorCode } from 'shared';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const notFound = (entity: string, id: string) =>
  new AppError(404, 'CAMPAIGN_NOT_FOUND', `${entity} '${id}' não encontrada`);

export const validation = (details: unknown) =>
  new AppError(400, 'VALIDATION_ERROR', 'Dados inválidos', details);

export const slugConflict = (slug: string) =>
  new AppError(409, 'SLUG_CONFLICT', `Slug '${slug}' já está em uso`);

export const invalidMime = (received: string) =>
  new AppError(415, 'INVALID_MIME_TYPE', `Apenas PDF é aceito (recebido: ${received})`);

export const fileTooLarge = (limitMB: number) =>
  new AppError(413, 'FILE_TOO_LARGE', `Arquivo excede ${limitMB} MB`);
```

- [ ] **3.5 · `backend/src/middlewares/error-handler.ts`**

```typescript
import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const requestId = req.id;

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, details: err.details, requestId },
    });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos',
        details: err.flatten().fieldErrors,
        requestId,
      },
    });
  }

  logger.error({ err, requestId }, 'unhandled error');
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor', requestId },
  });
};
```

- [ ] **3.6 · `backend/src/middlewares/rate-limit.ts`**

```typescript
import rateLimit from 'express-rate-limit';
import type { RequestHandler } from 'express';
import { env } from '../env.js';

const make = (max: number): RequestHandler =>
  rateLimit({
    windowMs: 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => {
      const retryAfter = Number(res.getHeader('Retry-After')) || 60;
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Muitas requisições. Tente novamente em instantes.',
          details: { retryAfter },
          requestId: req.id,
        },
      });
    },
  });

export const readLimiter = make(env.RATE_LIMIT_READ);
export const writeLimiter = make(env.RATE_LIMIT_WRITE);
export const uploadLimiter = make(env.RATE_LIMIT_UPLOAD);
```

- [ ] **3.7 · `backend/src/server.ts` (esqueleto · routes vêm Task 4)**

```typescript
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import path from 'node:path';
import { env } from './env.js';
import { logger } from './lib/logger.js';
import { errorHandler } from './middlewares/error-handler.js';
import { campaignsRouter } from './routes/campaigns.js';

declare global {
  namespace Express {
    interface Request { id: string }
  }
}

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(pinoHttp({ logger, customSuccessMessage: (req, res) => `${req.method} ${req.url} ${res.statusCode}` }));

app.use((req, res, next) => {
  res.setHeader('X-Request-Id', req.id ?? '');
  next();
});

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/files', express.static(path.resolve('uploads'), {
  index: false,
  setHeaders: (res) => { res.setHeader('Content-Type', 'application/pdf'); },
}));

app.use('/api/campaigns', campaignsRouter);

app.use(errorHandler);

const server = app.listen(env.API_PORT, () => {
  logger.info({ port: env.API_PORT, env: env.NODE_ENV }, 'API listening');
});

const shutdown = () => {
  logger.info('shutting down');
  server.close(() => process.exit(0));
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

export { app };
```

> **Nota:** `campaignsRouter` import quebra build aqui. Será criado em Task 4. Aceitável — o server.ts não é executado entre tasks; ele só corre após Task 4 quando o router existir.

- [ ] **3.8 · Criar stub vazio do router pra TS compilar**

`backend/src/routes/campaigns.ts`:
```typescript
import { Router } from 'express';
export const campaignsRouter = Router();
```

- [ ] **3.9 · Validar build**

```bash
pnpm --filter backend dev
```

Expected: log `API listening { port: 3001, env: 'development' }` · `curl http://localhost:3001/health` retorna `{"status":"ok"}`.

- [ ] **3.10 · Commit**

```bash
git add .
git commit -m "feat(backend): server foundation (helmet, cors, pino, errors, rate-limit)"
```

---

## 5. Task 4 · Backend · endpoints de leitura (GET listagem + GET detalhe) (45 min)

**Goal:** `GET /api/campaigns` (lista paginada com filtros) e `GET /api/campaigns/:identifier` (detalhe por id ou slug) funcionais e validados via Zod. Soft delete respeitado.

**Files:**
- Create: `backend/src/services/campaign.service.ts`
- Modify: `backend/src/routes/campaigns.ts`

### Steps

- [ ] **4.1 · Criar `backend/src/services/campaign.service.ts`**

```typescript
import type { Prisma } from '@prisma/client';
import {
  type CampaignSummary,
  type Campaign,
  type ListCampaignsQuery,
  type ListCampaignsResponse,
  type UpdateCampaignBody,
} from 'shared';
import { prisma } from '../lib/prisma.js';
import { notFound, slugConflict } from '../lib/errors.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const toDetail = (c: Awaited<ReturnType<typeof prisma.campaign.findUnique>>): Campaign => {
  if (!c) throw new Error('Campaign should not be null here');
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    status: c.status,
    regulationDescription: c.regulationDescription,
    regulationFileUrl: c.regulationFileUrl,
    instructionFileUrl: c.instructionFileUrl,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
};

export const listCampaigns = async (q: ListCampaignsQuery): Promise<ListCampaignsResponse> => {
  const where: Prisma.CampaignWhereInput = { deletedAt: null };

  if (q.status && q.status.length > 0) where.status = { in: q.status };
  if (q.search) {
    where.OR = [
      { name: { contains: q.search, mode: 'insensitive' } },
      { slug: { contains: q.search, mode: 'insensitive' } },
    ];
  }

  const [field, dir] = q.sort.split(':') as ['updatedAt' | 'name', 'asc' | 'desc'];

  const [total, rows] = await prisma.$transaction([
    prisma.campaign.count({ where }),
    prisma.campaign.findMany({
      where,
      orderBy: { [field]: dir },
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
      select: {
        id: true, name: true, slug: true, status: true, updatedAt: true,
        regulationFileUrl: true, instructionFileUrl: true,
      },
    }),
  ]);

  const data: CampaignSummary[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    status: r.status,
    updatedAt: r.updatedAt.toISOString(),
    hasRegulation: !!r.regulationFileUrl,
    hasInstructions: !!r.instructionFileUrl,
  }));

  return {
    data,
    pagination: {
      page: q.page,
      pageSize: q.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
    },
  };
};

export const findCampaign = async (identifier: string): Promise<Campaign> => {
  const isUuid = UUID_RE.test(identifier);
  const c = await prisma.campaign.findFirst({
    where: { deletedAt: null, ...(isUuid ? { id: identifier } : { slug: identifier }) },
  });
  if (!c) throw notFound('Campanha', identifier);
  return toDetail(c);
};

export const updateCampaign = async (id: string, body: UpdateCampaignBody): Promise<Campaign> => {
  const existing = await prisma.campaign.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound('Campanha', id);

  try {
    const updated = await prisma.campaign.update({
      where: { id },
      data: body,
    });
    return toDetail(updated);
  } catch (e) {
    if (e instanceof Error && 'code' in e && (e as { code: string }).code === 'P2002') {
      throw slugConflict(body.name ?? '');
    }
    throw e;
  }
};

export const updateFileUrl = async (
  id: string,
  field: 'regulationFileUrl' | 'instructionFileUrl',
  url: string
): Promise<{ fileUrl: string; updatedAt: string; previousUrl: string | null }> => {
  const existing = await prisma.campaign.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound('Campanha', id);

  const previousUrl = existing[field];
  const updated = await prisma.campaign.update({
    where: { id },
    data: { [field]: url },
  });
  return { fileUrl: url, updatedAt: updated.updatedAt.toISOString(), previousUrl };
};
```

- [ ] **4.2 · Substituir `backend/src/routes/campaigns.ts`**

```typescript
import { Router } from 'express';
import { ListCampaignsQuerySchema } from 'shared';
import * as service from '../services/campaign.service.js';
import { readLimiter } from '../middlewares/rate-limit.js';

export const campaignsRouter = Router();

campaignsRouter.get('/', readLimiter, async (req, res, next) => {
  try {
    const query = ListCampaignsQuerySchema.parse(req.query);
    const result = await service.listCampaigns(query);
    res.json(result);
  } catch (e) { next(e); }
});

campaignsRouter.get('/:identifier', readLimiter, async (req, res, next) => {
  try {
    const result = await service.findCampaign(req.params.identifier);
    res.json(result);
  } catch (e) { next(e); }
});
```

- [ ] **4.3 · Validar manualmente**

```bash
# (server já está rodando via Task 3.9)
curl 'http://localhost:3001/api/campaigns?pageSize=3' | jq
curl 'http://localhost:3001/api/campaigns?status=ACTIVE&status=DRAFT&search=black' | jq
curl 'http://localhost:3001/api/campaigns/black-november-pluri-2026' | jq
curl -i 'http://localhost:3001/api/campaigns/inexistente'
```

Expected: 200 com dados nos primeiros 3 · 404 com `CAMPAIGN_NOT_FOUND` no último.

- [ ] **4.4 · Commit**

```bash
git add .
git commit -m "feat(api): GET /campaigns (list with filters + pagination) and GET /:identifier"
```

---

## 6. Task 5 · Backend · PATCH + upload endpoints (50 min)

**Goal:** `PATCH /api/campaigns/:id` aplica updates parciais. `POST /api/campaigns/:id/regulation` e `/instruction` salvam PDFs com validação dupla (extensão + magic bytes), substituem arquivo anterior, atualizam URL.

**Files:**
- Create: `backend/src/services/file.service.ts`
- Create: `backend/src/middlewares/upload.ts`
- Modify: `backend/src/routes/campaigns.ts`

### Steps

- [ ] **6.1 · `backend/src/services/file.service.ts`**

```typescript
import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { invalidMime } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

const UPLOAD_DIR = path.resolve('uploads');
const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46]); // %PDF

export const ensureUploadDir = async () => {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
};

export const validatePdf = (buffer: Buffer, mimetype: string) => {
  if (mimetype !== 'application/pdf') throw invalidMime(mimetype);
  if (buffer.length < 4 || !buffer.subarray(0, 4).equals(PDF_MAGIC)) {
    throw invalidMime('content-mismatch');
  }
};

export const savePdf = async (buffer: Buffer): Promise<string> => {
  await ensureUploadDir();
  const filename = `${crypto.randomUUID()}.pdf`;
  const fullPath = path.join(UPLOAD_DIR, filename);
  await fs.writeFile(fullPath, buffer);
  return `/files/${filename}`;
};

export const deletePdfByUrl = async (url: string | null): Promise<void> => {
  if (!url) return;
  if (!url.startsWith('/files/')) return;
  const filename = url.replace('/files/', '');
  const fullPath = path.join(UPLOAD_DIR, filename);
  try {
    await fs.unlink(fullPath);
  } catch (e) {
    logger.warn({ err: e, fullPath }, 'failed to delete previous file (may not exist)');
  }
};
```

- [ ] **6.2 · `backend/src/middlewares/upload.ts`**

```typescript
import multer from 'multer';
import { env } from '../env.js';
import { fileTooLarge, invalidMime } from '../lib/errors.js';

export const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      return cb(invalidMime(file.mimetype));
    }
    cb(null, true);
  },
}).single('file');

export const handleMulterError = (err: unknown) => {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code: string }).code;
    if (code === 'LIMIT_FILE_SIZE') {
      return fileTooLarge(Math.floor(env.MAX_UPLOAD_BYTES / (1024 * 1024)));
    }
  }
  return err;
};
```

- [ ] **6.3 · Substituir `backend/src/routes/campaigns.ts`**

```typescript
import { Router } from 'express';
import { ListCampaignsQuerySchema, UpdateCampaignBodySchema } from 'shared';
import * as service from '../services/campaign.service.js';
import * as files from '../services/file.service.js';
import { pdfUpload, handleMulterError } from '../middlewares/upload.js';
import { readLimiter, writeLimiter, uploadLimiter } from '../middlewares/rate-limit.js';
import { AppError } from '../lib/errors.js';

export const campaignsRouter = Router();

campaignsRouter.get('/', readLimiter, async (req, res, next) => {
  try {
    const query = ListCampaignsQuerySchema.parse(req.query);
    const result = await service.listCampaigns(query);
    res.json(result);
  } catch (e) { next(e); }
});

campaignsRouter.get('/:identifier', readLimiter, async (req, res, next) => {
  try {
    const result = await service.findCampaign(req.params.identifier);
    res.json(result);
  } catch (e) { next(e); }
});

campaignsRouter.patch('/:id', writeLimiter, async (req, res, next) => {
  try {
    const body = UpdateCampaignBodySchema.parse(req.body);
    const result = await service.updateCampaign(req.params.id, body);
    res.json(result);
  } catch (e) { next(e); }
});

const uploadEndpoint = (field: 'regulationFileUrl' | 'instructionFileUrl') =>
  async (req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => {
    pdfUpload(req, res, async (uploadErr) => {
      if (uploadErr) return next(handleMulterError(uploadErr));
      if (!req.file) return next(new AppError(400, 'INVALID_FILE', 'Nenhum arquivo enviado'));

      try {
        files.validatePdf(req.file.buffer, req.file.mimetype);
        const newUrl = await files.savePdf(req.file.buffer);
        const result = await service.updateFileUrl(req.params.id, field, newUrl);
        await files.deletePdfByUrl(result.previousUrl);
        res.json({ fileUrl: result.fileUrl, updatedAt: result.updatedAt });
      } catch (e) { next(e); }
    });
  };

campaignsRouter.post('/:id/regulation', uploadLimiter, uploadEndpoint('regulationFileUrl'));
campaignsRouter.post('/:id/instruction', uploadLimiter, uploadEndpoint('instructionFileUrl'));
```

- [ ] **6.4 · Validar manualmente**

```bash
# Pegar id de uma campanha
ID=$(curl -s 'http://localhost:3001/api/campaigns?pageSize=1' | jq -r '.data[0].id')

# PATCH descrição
curl -X PATCH "http://localhost:3001/api/campaigns/$ID" \
  -H 'Content-Type: application/json' \
  -d '{"regulationDescription":"Nova descrição via PATCH em '"$(date)"'"}' | jq

# Upload PDF (criar um PDF dummy primeiro)
echo '%PDF-1.4
%dummy' > /tmp/dummy.pdf

curl -X POST "http://localhost:3001/api/campaigns/$ID/regulation" \
  -F 'file=@/tmp/dummy.pdf' | jq

# Tentar upload com txt (deve falhar 415)
echo 'hello' > /tmp/dummy.txt
curl -i -X POST "http://localhost:3001/api/campaigns/$ID/regulation" \
  -F 'file=@/tmp/dummy.txt'
```

Expected: PATCH retorna campanha atualizada · upload PDF retorna `{ fileUrl, updatedAt }` · upload txt retorna 415 com code `INVALID_MIME_TYPE`.

- [ ] **6.5 · Commit**

```bash
git add .
git commit -m "feat(api): PATCH /campaigns/:id + POST upload endpoints (regulation, instruction) with dual validation"
```

---

## 7. Task 6 · Backend · smoke tests (30 min)

**Goal:** Suite Vitest + Supertest cobrindo happy paths e edge cases críticos. Roda em <10s.

**Files:**
- Create: `backend/vitest.config.ts`
- Create: `backend/tests/helpers.ts`
- Create: `backend/tests/campaigns.test.ts`

### Steps

- [ ] **7.1 · `backend/vitest.config.ts`**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    fileParallel: false,
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } },
  },
});
```

- [ ] **7.2 · `backend/tests/helpers.ts`**

```typescript
import { prisma } from '../src/lib/prisma.js';

export const seedOne = async (overrides: Partial<{
  name: string; slug: string; status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED'
}> = {}) => {
  return prisma.campaign.create({
    data: {
      name: overrides.name ?? `Test Campaign ${Date.now()}`,
      slug: overrides.slug ?? `test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      status: overrides.status ?? 'DRAFT',
      regulationDescription: 'Descrição de teste',
    },
  });
};

export const cleanup = async () => {
  await prisma.campaign.deleteMany({ where: { slug: { startsWith: 'test-' } } });
};
```

- [ ] **7.3 · `backend/tests/campaigns.test.ts`**

```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/server.js';
import { seedOne, cleanup } from './helpers.js';

describe('Campaigns API', () => {
  afterAll(async () => { await cleanup(); });

  describe('GET /api/campaigns', () => {
    it('returns paginated list with default params', async () => {
      const res = await request(app).get('/api/campaigns');
      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.pagination).toMatchObject({ page: 1, pageSize: 20 });
    });

    it('filters by status', async () => {
      const res = await request(app).get('/api/campaigns?status=ACTIVE');
      expect(res.status).toBe(200);
      for (const item of res.body.data) expect(item.status).toBe('ACTIVE');
    });

    it('rejects pageSize > 100', async () => {
      const res = await request(app).get('/api/campaigns?pageSize=999');
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/campaigns/:identifier', () => {
    it('finds by slug', async () => {
      const created = await seedOne({ slug: 'test-find-by-slug' });
      const res = await request(app).get(`/api/campaigns/${created.slug}`);
      expect(res.status).toBe(200);
      expect(res.body.slug).toBe(created.slug);
    });

    it('returns 404 with structured error', async () => {
      const res = await request(app).get('/api/campaigns/does-not-exist-anywhere');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('CAMPAIGN_NOT_FOUND');
    });
  });

  describe('PATCH /api/campaigns/:id', () => {
    it('updates description', async () => {
      const created = await seedOne();
      const res = await request(app)
        .patch(`/api/campaigns/${created.id}`)
        .send({ regulationDescription: 'updated' });
      expect(res.status).toBe(200);
      expect(res.body.regulationDescription).toBe('updated');
    });

    it('rejects description > 3000 chars', async () => {
      const created = await seedOne();
      const res = await request(app)
        .patch(`/api/campaigns/${created.id}`)
        .send({ regulationDescription: 'x'.repeat(3001) });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/campaigns/:id/regulation', () => {
    it('rejects non-PDF', async () => {
      const created = await seedOne();
      const res = await request(app)
        .post(`/api/campaigns/${created.id}/regulation`)
        .attach('file', Buffer.from('hello world'), 'fake.txt');
      expect(res.status).toBe(415);
      expect(res.body.error.code).toBe('INVALID_MIME_TYPE');
    });

    it('accepts valid PDF (magic bytes)', async () => {
      const created = await seedOne();
      const pdfBuffer = Buffer.concat([
        Buffer.from('%PDF-1.4\n'),
        Buffer.from('1 0 obj\n<< >>\nendobj\n%%EOF'),
      ]);
      const res = await request(app)
        .post(`/api/campaigns/${created.id}/regulation`)
        .attach('file', pdfBuffer, { filename: 'test.pdf', contentType: 'application/pdf' });
      expect(res.status).toBe(200);
      expect(res.body.fileUrl).toMatch(/^\/files\/.+\.pdf$/);
    });
  });
});
```

- [ ] **7.4 · Rodar testes**

```bash
pnpm --filter backend test
```

Expected: 8 testes passando · <10s total.

- [ ] **7.5 · Commit**

```bash
git add .
git commit -m "test(api): smoke tests for GET/PATCH/POST endpoints (8 cases · supertest)"
```

---

## 8. Task 7 · Frontend bootstrap (Vite + Tailwind + shadcn + Router) (45 min)

**Goal:** SPA inicializada com toda a stack frontend, tokens do design.md aplicados, dois rotas conectadas (lista vazia + detalhe placeholder), API client funcional.

**Files:**
- Create: vários arquivos via Vite CLI + shadcn CLI
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/index.css`
- Create: `frontend/src/lib/api.ts`
- Create: `frontend/src/lib/query-client.ts`
- Create: `frontend/src/lib/format.ts`
- Create: `frontend/tailwind.config.ts`
- Create: `frontend/components.json`
- Modify: `frontend/vite.config.ts`

### Steps

- [ ] **8.1 · Scaffold Vite na pasta `frontend/`**

```bash
cd /Users/angelocerqueira/companyOS/matilha-teste
pnpm create vite frontend --template react-ts
cd frontend
```

- [ ] **8.2 · Limpar e instalar deps**

```bash
rm -f src/App.css public/vite.svg src/assets/react.svg
```

Editar `frontend/package.json` (substituir scripts + adicionar deps):

```json
{
  "name": "frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite --port 5173",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@radix-ui/react-dropdown-menu": "^2.1.0",
    "@radix-ui/react-label": "^2.1.0",
    "@radix-ui/react-popover": "^1.1.0",
    "@radix-ui/react-slot": "^1.1.0",
    "@radix-ui/react-toast": "^1.2.0",
    "@tanstack/react-query": "^5.59.0",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.1",
    "lucide-react": "^0.451.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.27.0",
    "shared": "workspace:*",
    "sonner": "^1.5.0",
    "tailwind-merge": "^2.5.0",
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "@types/node": "^22.7.0",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.47",
    "tailwindcss": "^3.4.13",
    "tailwindcss-animate": "^1.0.7",
    "typescript": "^5.6.0",
    "vite": "^5.4.0"
  }
}
```

```bash
cd /Users/angelocerqueira/companyOS/matilha-teste
pnpm install
```

- [ ] **8.3 · Configurar Vite com alias `@/`**

`frontend/vite.config.ts`:
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: { port: 5173 },
});
```

- [ ] **8.4 · Configurar TS paths**

`frontend/tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "Bundler",
    "allowImportingTsExtensions": false,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src", "vite.config.ts"]
}
```

- [ ] **8.5 · Init Tailwind**

`frontend/tailwind.config.ts`:
```typescript
import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Geist', 'system-ui', 'sans-serif'],
        mono: ['Geist Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        muted: { DEFAULT: 'hsl(var(--muted))', foreground: 'hsl(var(--muted-foreground))' },
        accent: { DEFAULT: 'hsl(var(--accent))', foreground: 'hsl(var(--accent-foreground))' },
        destructive: { DEFAULT: 'hsl(var(--destructive))', foreground: 'hsl(var(--destructive-foreground))' },
        primary: { DEFAULT: 'hsl(var(--primary))', foreground: 'hsl(var(--primary-foreground))' },
        secondary: { DEFAULT: 'hsl(var(--secondary))', foreground: 'hsl(var(--secondary-foreground))' },
        success: { DEFAULT: 'hsl(var(--success))', bg: 'hsl(var(--success-bg))', border: 'hsl(var(--success-border))' },
        warning: { DEFAULT: 'hsl(var(--warning))', bg: 'hsl(var(--warning-bg))', border: 'hsl(var(--warning-border))' },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [animate],
} satisfies Config;
```

`frontend/postcss.config.js`:
```javascript
export default {
  plugins: { tailwindcss: {}, autoprefixer: {} },
};
```

- [ ] **8.6 · `frontend/src/index.css` (tokens + Tailwind base)**

```css
@import url('https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 240 10% 4%;
    --muted: 240 5% 96%;
    --muted-foreground: 240 4% 36%;
    --border: 240 6% 90%;
    --input: 240 6% 90%;
    --ring: 240 5% 65%;
    --primary: 240 10% 4%;
    --primary-foreground: 0 0% 100%;
    --secondary: 240 5% 96%;
    --secondary-foreground: 240 6% 10%;
    --accent: 240 5% 96%;
    --accent-foreground: 240 6% 10%;
    --destructive: 0 73% 51%;
    --destructive-foreground: 0 0% 100%;
    --success: 142 71% 36%;
    --success-bg: 138 76% 97%;
    --success-border: 141 79% 85%;
    --warning: 32 95% 44%;
    --warning-bg: 48 100% 96%;
    --warning-border: 48 96% 76%;
    --radius: 0.5rem;
  }

  body {
    @apply bg-background text-foreground antialiased;
    font-feature-settings: 'cv11', 'ss01';
  }
}
```

- [ ] **8.7 · `frontend/index.html`** (substituir)

```html
<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Matilha · Campanhas</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **8.8 · `frontend/src/lib/api.ts`**

```typescript
import type {
  Campaign, ListCampaignsQuery, ListCampaignsResponse, UpdateCampaignBody, UploadResponse, ErrorResponse,
} from 'shared';

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

export class ApiError extends Error {
  constructor(public statusCode: number, public response: ErrorResponse) {
    super(response.error.message);
  }
}

const fetchJson = async <T>(url: string, init?: RequestInit): Promise<T> => {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({ error: { code: 'INTERNAL_ERROR', message: 'erro de rede' } }))) as ErrorResponse;
    throw new ApiError(res.status, body);
  }
  return res.json();
};

export const api = {
  listCampaigns: (q: Partial<ListCampaignsQuery>): Promise<ListCampaignsResponse> => {
    const params = new URLSearchParams();
    if (q.page) params.set('page', String(q.page));
    if (q.pageSize) params.set('pageSize', String(q.pageSize));
    if (q.search) params.set('search', q.search);
    if (q.sort) params.set('sort', q.sort);
    if (q.status) for (const s of q.status) params.append('status', s);
    return fetchJson(`${BASE}/api/campaigns?${params.toString()}`);
  },
  getCampaign: (identifier: string): Promise<Campaign> =>
    fetchJson(`${BASE}/api/campaigns/${identifier}`),
  updateCampaign: (id: string, body: UpdateCampaignBody): Promise<Campaign> =>
    fetchJson(`${BASE}/api/campaigns/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  uploadFile: async (id: string, kind: 'regulation' | 'instruction', file: File): Promise<UploadResponse> => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${BASE}/api/campaigns/${id}/${kind}`, { method: 'POST', body: fd });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({ error: { code: 'INTERNAL_ERROR', message: 'upload falhou' } }))) as ErrorResponse;
      throw new ApiError(res.status, body);
    }
    return res.json();
  },
  fileUrl: (relativeUrl: string) => `${BASE}${relativeUrl}`,
};
```

- [ ] **8.9 · `frontend/src/lib/query-client.ts`**

```typescript
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      gcTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
```

- [ ] **8.10 · `frontend/src/lib/format.ts`**

```typescript
export const formatDate = (iso: string): string => {
  const d = new Date(iso);
  return d.toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};

export const formatRelative = (iso: string): string => {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'ontem';
  if (days < 7) return `${days} d`;
  const weeks = Math.floor(days / 7);
  if (weeks < 8) return `${weeks} sem`;
  const months = Math.floor(days / 30);
  return `${months} m`;
};

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};
```

- [ ] **8.11 · `frontend/src/lib/utils.ts`** (shadcn util padrão)

```typescript
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

- [ ] **8.12 · Adicionar componentes shadcn essenciais via CLI**

```bash
cd frontend
npx shadcn@latest init --yes -d
npx shadcn@latest add button input textarea badge skeleton sonner table -y
```

> Se o CLI pedir confirmações que `--yes` não cobre, aceite defaults. Garantir que `components.json` foi gerado.

- [ ] **8.13 · `frontend/src/App.tsx` (router + providers)**

```typescript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { queryClient } from '@/lib/query-client';
import { CampaignsListPage } from '@/pages/CampaignsListPage';
import { CampaignDetailPage } from '@/pages/CampaignDetailPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/campanhas" replace />} />
        <Route path="/campanhas" element={<CampaignsListPage />} />
        <Route path="/campanhas/:slug" element={<CampaignDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Toaster position="top-right" richColors closeButton />
    </BrowserRouter>
  </QueryClientProvider>
);
```

- [ ] **8.14 · `frontend/src/main.tsx`**

```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **8.15 · Criar placeholders das 3 páginas (vão crescer nas Tasks 8 e 9)**

`frontend/src/pages/CampaignsListPage.tsx`:
```typescript
export const CampaignsListPage = () => <div className="p-8">Lista (placeholder)</div>;
```

`frontend/src/pages/CampaignDetailPage.tsx`:
```typescript
export const CampaignDetailPage = () => <div className="p-8">Detalhe (placeholder)</div>;
```

`frontend/src/pages/NotFoundPage.tsx`:
```typescript
import { Link } from 'react-router-dom';
export const NotFoundPage = () => (
  <div className="flex min-h-screen items-center justify-center">
    <div className="text-center">
      <h1 className="font-mono text-sm text-muted-foreground">404</h1>
      <p className="mt-2 text-lg font-medium">Página não encontrada</p>
      <Link to="/campanhas" className="mt-4 inline-block text-sm underline">Voltar para campanhas</Link>
    </div>
  </div>
);
```

- [ ] **8.16 · Validar dev**

```bash
cd /Users/angelocerqueira/companyOS/matilha-teste
pnpm dev
```

Expected: backend log `API listening` · Vite log `Local: http://localhost:5173`. Abrir `http://localhost:5173/campanhas` mostra "Lista (placeholder)". Sem erros no console.

- [ ] **8.17 · Commit**

```bash
git add .
git commit -m "feat(web): bootstrap vite + tailwind + shadcn + router + react-query + api client"
```

---

## 9. Task 8 · Frontend · Listagem (60 min)

**Goal:** Tela `/campanhas` implementada conforme protótipo · busca, filtros de status, paginação, estados loading/empty/error.

**Files:**
- Create: `frontend/src/components/AppShell.tsx`
- Create: `frontend/src/components/StatusBadge.tsx`
- Create: `frontend/src/components/CampaignTable.tsx`
- Create: `frontend/src/components/CampaignFilters.tsx`
- Create: `frontend/src/components/Pagination.tsx`
- Create: `frontend/src/components/states/EmptyState.tsx`
- Create: `frontend/src/components/states/ErrorState.tsx`
- Create: `frontend/src/components/states/LoadingState.tsx`
- Create: `frontend/src/hooks/useCampaigns.ts`
- Modify: `frontend/src/pages/CampaignsListPage.tsx`

### Steps

- [ ] **9.1 · `frontend/src/components/AppShell.tsx`**

```typescript
import { Link, useLocation } from 'react-router-dom';
import { Megaphone, FileText, Activity, Plug, Settings, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_OP = [
  { to: '/campanhas', icon: Megaphone, label: 'Campanhas' },
  { to: '/documentos', icon: FileText, label: 'Documentos', disabled: true },
  { to: '/auditoria', icon: Activity, label: 'Auditoria', disabled: true },
];

const NAV_SYS = [
  { to: '/integracoes', icon: Plug, label: 'Integrações', disabled: true },
  { to: '/config', icon: Settings, label: 'Configurações', disabled: true },
];

export const AppShell = ({ children, crumb }: { children: React.ReactNode; crumb?: React.ReactNode }) => {
  const { pathname } = useLocation();
  return (
    <div className="grid min-h-screen md:grid-cols-[240px_1fr]">
      <aside className="hidden border-r bg-muted/30 p-3 md:flex md:flex-col md:gap-1">
        <div className="mb-3 flex items-center gap-2 border-b px-2 pb-3">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-foreground text-xs font-semibold text-background">M</div>
          <span className="text-sm font-medium">Matilha · Admin</span>
        </div>
        {NAV_OP.map((n) => (
          <NavLink key={n.to} {...n} active={pathname.startsWith(n.to)} />
        ))}
        <div className="mt-4 px-2 pb-2 text-[11px] font-medium text-muted-foreground">Sistema</div>
        {NAV_SYS.map((n) => <NavLink key={n.to} {...n} active={false} />)}
        <div className="mt-auto flex items-center gap-2 border-t pt-3 px-2 text-xs text-muted-foreground">
          <div className="h-5 w-5 rounded-full bg-gradient-to-br from-zinc-300 to-zinc-500" />
          <span>angelo@matilha.dev</span>
        </div>
      </aside>
      <main className="flex flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background px-7 py-2.5 text-sm">
          {crumb}
          <div className="flex-1" />
          <button className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs text-muted-foreground hover:bg-accent">
            <Search className="h-3.5 w-3.5" />
            Buscar
            <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
          </button>
        </header>
        <div className="flex-1 px-7 py-7">{children}</div>
      </main>
    </div>
  );
};

const NavLink = ({ to, icon: Icon, label, active, disabled }: {
  to: string; icon: React.ComponentType<{ className?: string }>; label: string; active?: boolean; disabled?: boolean;
}) => {
  const inner = (
    <span className={cn(
      'flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors',
      active ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
      disabled && 'pointer-events-none opacity-50'
    )}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
  return disabled ? inner : <Link to={to}>{inner}</Link>;
};
```

- [ ] **9.2 · `frontend/src/components/StatusBadge.tsx`**

```typescript
import type { CampaignStatus } from 'shared';
import { cn } from '@/lib/utils';

const STATUS_CONFIG: Record<CampaignStatus, { label: string; className: string }> = {
  ACTIVE: { label: 'Ativa', className: 'text-success border-success-border bg-success-bg' },
  DRAFT: { label: 'Rascunho', className: 'text-muted-foreground border-border bg-muted/40' },
  PAUSED: { label: 'Pausada', className: 'text-warning border-warning-border bg-warning-bg' },
  ARCHIVED: { label: 'Arquivada', className: 'text-muted-foreground/60 border-border bg-background' },
};

export const StatusBadge = ({ status }: { status: CampaignStatus }) => {
  const cfg = STATUS_CONFIG[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium', cfg.className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {cfg.label}
    </span>
  );
};
```

- [ ] **9.3 · `frontend/src/components/CampaignFilters.tsx`**

```typescript
import { useState } from 'react';
import { Search, Filter, ChevronDown } from 'lucide-react';
import type { CampaignStatus } from 'shared';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS: { value: CampaignStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Ativa' },
  { value: 'DRAFT', label: 'Rascunho' },
  { value: 'PAUSED', label: 'Pausada' },
  { value: 'ARCHIVED', label: 'Arquivada' },
];

export const CampaignFilters = ({
  search, onSearch, statuses, onStatusesChange,
}: {
  search: string;
  onSearch: (s: string) => void;
  statuses: CampaignStatus[];
  onStatusesChange: (s: CampaignStatus[]) => void;
}) => {
  const [open, setOpen] = useState(false);
  const toggle = (s: CampaignStatus) => {
    onStatusesChange(statuses.includes(s) ? statuses.filter((x) => x !== s) : [...statuses, s]);
  };

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <div className="relative w-full max-w-xs">
        <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-8 text-sm"
          placeholder="Buscar por nome ou slug"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />
      </div>

      <div className="relative">
        <button
          onClick={() => setOpen((o) => !o)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm font-medium',
            statuses.length > 0 ? 'border-border-strong bg-muted/40 text-foreground' : 'text-muted-foreground hover:bg-accent'
          )}
        >
          <Filter className="h-3.5 w-3.5" />
          Status
          {statuses.length > 0 && (
            <span className="rounded bg-foreground px-1 py-0.5 font-mono text-[10px] text-background">{statuses.length}</span>
          )}
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
        {open && (
          <div className="absolute left-0 top-full z-20 mt-1 w-44 rounded-md border bg-background p-1 shadow-md">
            {STATUS_OPTIONS.map((opt) => (
              <label key={opt.value} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent">
                <input
                  type="checkbox"
                  checked={statuses.includes(opt.value)}
                  onChange={() => toggle(opt.value)}
                  className="h-3.5 w-3.5"
                />
                {opt.label}
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
```

- [ ] **9.4 · `frontend/src/components/CampaignTable.tsx`**

```typescript
import { Link } from 'react-router-dom';
import { Paperclip } from 'lucide-react';
import type { CampaignSummary } from 'shared';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from './StatusBadge';
import { formatDate, formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';

export const CampaignTable = ({ items }: { items: CampaignSummary[] }) => (
  <div className="overflow-hidden rounded-lg border bg-background">
    <Table>
      <TableHeader>
        <TableRow className="bg-muted/30">
          <TableHead className="w-[44%]">Campanha</TableHead>
          <TableHead className="w-[14%]">Estado</TableHead>
          <TableHead className="w-[14%]">Documentos</TableHead>
          <TableHead className="w-[28%] text-right">Atualizada</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((c) => (
          <TableRow key={c.id} className="cursor-pointer">
            <TableCell>
              <Link to={`/campanhas/${c.slug}`} className="block">
                <div className="text-[13.5px] font-medium leading-tight">{c.name}</div>
                <div className="mt-0.5 font-mono text-[11.5px] text-muted-foreground">{c.slug}</div>
              </Link>
            </TableCell>
            <TableCell><StatusBadge status={c.status} /></TableCell>
            <TableCell>
              <div className="flex flex-wrap gap-1">
                <FilePill label="Regulamento" attached={c.hasRegulation} />
                <FilePill label="Instruções" attached={c.hasInstructions} />
              </div>
            </TableCell>
            <TableCell className="text-right">
              <div className="text-[12.5px] tabular-nums text-muted-foreground">
                {formatDate(c.updatedAt)} <span className="ml-1.5 text-[11.5px]">{formatRelative(c.updatedAt)}</span>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
);

const FilePill = ({ label, attached }: { label: string; attached: boolean }) => (
  <span className={cn(
    'inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] font-medium',
    attached ? 'bg-muted text-foreground' : 'bg-muted/30 text-muted-foreground'
  )}>
    {attached && <Paperclip className="h-3 w-3" />}
    {label}
  </span>
);
```

- [ ] **9.5 · `frontend/src/components/Pagination.tsx`**

```typescript
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Pagination = ({
  page, totalPages, total, pageSize, onChange,
}: { page: number; totalPages: number; total: number; pageSize: number; onChange: (p: number) => void }) => {
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const pages = pageNumbers(page, totalPages);

  return (
    <div className="mt-3 flex items-center justify-between text-[12.5px] text-muted-foreground">
      <div className="tabular-nums">
        <strong className="font-semibold text-foreground">{start}–{end}</strong> de <strong className="font-semibold text-foreground">{total}</strong>
      </div>
      <div className="flex items-center gap-1">
        <PageBtn disabled={page === 1} onClick={() => onChange(page - 1)}><ArrowLeft className="h-3.5 w-3.5" /></PageBtn>
        {pages.map((p, i) =>
          p === '…' ? <span key={i} className="px-1 text-muted-foreground/50">…</span>
          : <PageBtn key={i} active={p === page} onClick={() => onChange(p as number)}>{p}</PageBtn>
        )}
        <PageBtn disabled={page === totalPages} onClick={() => onChange(page + 1)}><ArrowRight className="h-3.5 w-3.5" /></PageBtn>
      </div>
    </div>
  );
};

const PageBtn = ({ children, active, disabled, onClick }: {
  children: React.ReactNode; active?: boolean; disabled?: boolean; onClick?: () => void;
}) => (
  <button
    disabled={disabled}
    onClick={onClick}
    className={cn(
      'inline-flex h-7 min-w-[28px] items-center justify-center rounded-md border px-1.5 text-xs font-medium tabular-nums',
      active ? 'border-foreground bg-foreground text-background' : 'hover:bg-accent',
      disabled && 'opacity-40'
    )}
  >
    {children}
  </button>
);

const pageNumbers = (current: number, total: number): (number | '…')[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, 4, '…', total];
  if (current >= total - 2) return [1, '…', total - 3, total - 2, total - 1, total];
  return [1, '…', current - 1, current, current + 1, '…', total];
};
```

- [ ] **9.6 · `frontend/src/components/states/EmptyState.tsx`**

```typescript
import { Inbox } from 'lucide-react';

export const EmptyState = ({ message, onAction, actionLabel }: {
  message: string; onAction?: () => void; actionLabel?: string;
}) => (
  <div className="flex flex-col items-center justify-center py-16 text-center">
    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground/70">
      <Inbox className="h-5 w-5" />
    </div>
    <p className="text-sm text-muted-foreground">{message}</p>
    {onAction && actionLabel && (
      <button onClick={onAction} className="mt-3 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-accent">
        {actionLabel}
      </button>
    )}
  </div>
);
```

- [ ] **9.7 · `frontend/src/components/states/ErrorState.tsx`**

```typescript
import { AlertCircle } from 'lucide-react';

export const ErrorState = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div className="flex items-start gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-3">
    <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-destructive" />
    <div className="flex-1">
      <p className="text-sm font-medium">Ocorreu um erro</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{message}</p>
    </div>
    {onRetry && (
      <button onClick={onRetry} className="rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-accent">
        Tentar novamente
      </button>
    )}
  </div>
);
```

- [ ] **9.8 · `frontend/src/components/states/LoadingState.tsx`**

```typescript
import { Skeleton } from '@/components/ui/skeleton';

export const TableLoadingState = () => (
  <div className="space-y-2 rounded-lg border bg-background p-4">
    {Array.from({ length: 7 }).map((_, i) => (
      <div key={i} className="flex items-center gap-4">
        <Skeleton className="h-4 w-2/5" />
        <Skeleton className="h-5 w-16 rounded-md" />
        <Skeleton className="ml-auto h-4 w-24" />
      </div>
    ))}
  </div>
);
```

- [ ] **9.9 · `frontend/src/hooks/useCampaigns.ts`**

```typescript
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import type { CampaignStatus } from 'shared';
import { api } from '@/lib/api';

export const useCampaigns = (params: {
  page: number; pageSize: number; search: string; statuses: CampaignStatus[];
}) =>
  useQuery({
    queryKey: ['campaigns', params],
    queryFn: () => api.listCampaigns({
      page: params.page,
      pageSize: params.pageSize,
      search: params.search || undefined,
      status: params.statuses.length > 0 ? params.statuses : undefined,
    }),
    placeholderData: keepPreviousData,
  });
```

- [ ] **9.10 · `frontend/src/pages/CampaignsListPage.tsx`** (substituir placeholder)

```typescript
import { useState } from 'react';
import type { CampaignStatus } from 'shared';
import { AppShell } from '@/components/AppShell';
import { CampaignFilters } from '@/components/CampaignFilters';
import { CampaignTable } from '@/components/CampaignTable';
import { Pagination } from '@/components/Pagination';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { TableLoadingState } from '@/components/states/LoadingState';
import { useCampaigns } from '@/hooks/useCampaigns';

const PAGE_SIZE = 10;

export const CampaignsListPage = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statuses, setStatuses] = useState<CampaignStatus[]>([]);

  const { data, isLoading, isError, error, refetch, isFetching } = useCampaigns({
    page, pageSize: PAGE_SIZE, search, statuses,
  });

  const onSearch = (s: string) => { setSearch(s); setPage(1); };
  const onStatusesChange = (s: CampaignStatus[]) => { setStatuses(s); setPage(1); };
  const clearFilters = () => { setSearch(''); setStatuses([]); setPage(1); };

  const crumb = <span className="font-medium">Campanhas</span>;

  return (
    <AppShell crumb={crumb}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
            Campanhas
            {data && <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">{data.pagination.total}</span>}
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Consulte e edite os regulamentos e instruções das campanhas promocionais.
          </p>
        </div>
      </div>

      <CampaignFilters
        search={search}
        onSearch={onSearch}
        statuses={statuses}
        onStatusesChange={onStatusesChange}
      />

      {isLoading && <TableLoadingState />}
      {isError && <ErrorState message={(error as Error)?.message ?? 'falha de rede'} onRetry={() => refetch()} />}
      {data && data.data.length === 0 && (
        <EmptyState
          message="Nenhuma campanha bate com esses filtros."
          actionLabel={search || statuses.length > 0 ? 'Limpar filtros' : undefined}
          onAction={search || statuses.length > 0 ? clearFilters : undefined}
        />
      )}
      {data && data.data.length > 0 && (
        <>
          <CampaignTable items={data.data} />
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            pageSize={data.pagination.pageSize}
            onChange={setPage}
          />
          {isFetching && <div className="mt-2 text-[11px] text-muted-foreground">Atualizando…</div>}
        </>
      )}
    </AppShell>
  );
};
```

- [ ] **9.11 · Validar visual**

Reload `http://localhost:5173/campanhas`. Validar:
- 10 campanhas paginadas (10 por página, então 1 página)
- Busca filtra (digite "black")
- Filter dropdown abre, marcar 1-2 statuses filtra
- Estado loading aparece em refetch
- Status badges com cores certas

- [ ] **9.12 · Commit**

```bash
git add .
git commit -m "feat(web): campaigns list page (filters, pagination, empty/error/loading states)"
```

---

## 10. Task 9 · Frontend · Detalhe + uploads (75 min)

**Goal:** Tela `/campanhas/:slug` implementada com editor de descrição (counter + validação) e 2 zonas de upload PDF (com substituição, drag-drop, estados).

**Files:**
- Create: `frontend/src/components/DescriptionEditor.tsx`
- Create: `frontend/src/components/PdfUploadCard.tsx`
- Create: `frontend/src/hooks/useCampaign.ts`
- Create: `frontend/src/hooks/useUpdateCampaign.ts`
- Create: `frontend/src/hooks/useUploadFile.ts`
- Modify: `frontend/src/pages/CampaignDetailPage.tsx`

### Steps

- [ ] **10.1 · `frontend/src/hooks/useCampaign.ts`**

```typescript
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const useCampaign = (identifier: string | undefined) =>
  useQuery({
    queryKey: ['campaign', identifier],
    queryFn: () => api.getCampaign(identifier!),
    enabled: !!identifier,
  });
```

- [ ] **10.2 · `frontend/src/hooks/useUpdateCampaign.ts`**

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { UpdateCampaignBody } from 'shared';
import { api, ApiError } from '@/lib/api';

export const useUpdateCampaign = (id: string | undefined, slug: string | undefined) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateCampaignBody) => api.updateCampaign(id!, body),
    onSuccess: (updated) => {
      qc.setQueryData(['campaign', slug], updated);
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success('Alterações salvas');
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.response.error.message : 'Falha ao salvar';
      toast.error(msg);
    },
  });
};
```

- [ ] **10.3 · `frontend/src/hooks/useUploadFile.ts`**

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';

export const useUploadFile = (id: string | undefined, slug: string | undefined, kind: 'regulation' | 'instruction') => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => api.uploadFile(id!, kind, file),
    onSuccess: (resp) => {
      qc.setQueryData(['campaign', slug], (prev: any) => prev && {
        ...prev,
        [kind === 'regulation' ? 'regulationFileUrl' : 'instructionFileUrl']: resp.fileUrl,
        updatedAt: resp.updatedAt,
      });
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success(`${kind === 'regulation' ? 'Regulamento' : 'Instruções'} atualizado`);
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.response.error.message : 'Falha no upload';
      toast.error(msg);
    },
  });
};
```

- [ ] **10.4 · `frontend/src/components/DescriptionEditor.tsx`**

```typescript
import { useState, useEffect } from 'react';
import { Check } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const MAX_LEN = 3000;

export const DescriptionEditor = ({
  initialValue, onSave, isSaving,
}: { initialValue: string; onSave: (v: string) => void; isSaving: boolean }) => {
  const [value, setValue] = useState(initialValue);
  useEffect(() => { setValue(initialValue); }, [initialValue]);

  const len = value.length;
  const tooLong = len > MAX_LEN;
  const empty = value.trim().length === 0;
  const dirty = value !== initialValue;

  return (
    <div>
      <div className="mb-2.5 flex items-baseline justify-between border-b pb-2">
        <h3 className="text-[13px] font-semibold">Descrição do regulamento</h3>
        <span className="font-mono text-[11.5px] text-muted-foreground">obrigatório · max 3000</span>
      </div>
      <Textarea
        className="min-h-[240px] resize-y font-sans text-[13.5px] leading-relaxed"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Descreva as regras desta campanha"
      />
      <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
        <span className={cn('font-mono tabular-nums', tooLong && 'text-destructive')}>
          <strong className={cn('font-semibold', tooLong ? 'text-destructive' : 'text-foreground')}>{len}</strong> / {MAX_LEN}
        </span>
        <Button
          size="sm"
          onClick={() => onSave(value)}
          disabled={empty || tooLong || !dirty || isSaving}
        >
          {isSaving ? 'Salvando…' : <><Check className="mr-1.5 h-3.5 w-3.5" /> Salvar</>}
        </Button>
      </div>
    </div>
  );
};
```

- [ ] **10.5 · `frontend/src/components/PdfUploadCard.tsx`**

```typescript
import { useRef, useState } from 'react';
import { Upload, FileText, ExternalLink, Replace, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDate, formatFileSize } from '@/lib/format';
import { api } from '@/lib/api';

export const PdfUploadCard = ({
  label, fileUrl, updatedAt, isUploading, onUpload,
}: {
  label: 'Regulamento' | 'Instruções';
  fileUrl: string | null;
  updatedAt?: string;
  isUploading: boolean;
  onUpload: (file: File) => void;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  const onSelect = (file: File | undefined) => {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      alert('Apenas PDF é aceito');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('Arquivo excede 10 MB');
      return;
    }
    onUpload(file);
  };

  return (
    <div className={cn(
      'rounded-lg border bg-background p-3 transition-colors',
      drag && 'border-dashed border-foreground bg-muted/30',
      isUploading && 'opacity-60'
    )}>
      <div className="mb-2.5 flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5 text-[13px] font-medium">
          <FileText className="h-3.5 w-3.5 text-muted-foreground" />
          {label}
        </div>
        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">PDF</span>
      </div>

      {fileUrl ? (
        <div className="flex items-center gap-2.5 rounded-md border bg-muted/30 p-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border bg-background text-destructive">
            <FileText className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium">{fileUrl.split('/').pop()}</div>
            {updatedAt && <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">{formatDate(updatedAt)}</div>}
          </div>
          <div className="flex gap-0.5">
            <a href={api.fileUrl(fileUrl)} target="_blank" rel="noreferrer" className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" title="Abrir">
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button onClick={() => inputRef.current?.click()} className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" title="Substituir">
              <Replace className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div
          className={cn(
            'cursor-pointer rounded-md border border-dashed bg-muted/20 py-5 text-center transition-colors hover:border-foreground/50 hover:bg-muted/40',
            drag && 'border-foreground bg-muted/50'
          )}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); onSelect(e.dataTransfer.files[0]); }}
        >
          <Upload className="mx-auto mb-1.5 h-5 w-5 text-muted-foreground" />
          <div className="text-[13px]">Arraste o PDF ou <strong className="font-medium underline">clique para selecionar</strong></div>
          <div className="mt-1 font-mono text-[11px] text-muted-foreground">.pdf · até 10 MB</div>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => onSelect(e.target.files?.[0])}
      />
    </div>
  );
};
```

- [ ] **10.6 · `frontend/src/pages/CampaignDetailPage.tsx`** (substituir placeholder)

```typescript
import { useParams, Link } from 'react-router-dom';
import { Clock, ChevronRight, ExternalLink } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { DescriptionEditor } from '@/components/DescriptionEditor';
import { PdfUploadCard } from '@/components/PdfUploadCard';
import { ErrorState } from '@/components/states/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useCampaign } from '@/hooks/useCampaign';
import { useUpdateCampaign } from '@/hooks/useUpdateCampaign';
import { useUploadFile } from '@/hooks/useUploadFile';
import { formatDate } from '@/lib/format';

export const CampaignDetailPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: campaign, isLoading, isError, error, refetch } = useCampaign(slug);

  const updateMut = useUpdateCampaign(campaign?.id, slug);
  const regUpload = useUploadFile(campaign?.id, slug, 'regulation');
  const instUpload = useUploadFile(campaign?.id, slug, 'instruction');

  const crumb = (
    <>
      <Link to="/campanhas" className="text-muted-foreground hover:text-foreground">Campanhas</Link>
      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
      <span className="font-medium">{campaign?.name ?? slug}</span>
    </>
  );

  if (isLoading) {
    return (
      <AppShell crumb={crumb}>
        <div className="space-y-4">
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppShell>
    );
  }

  if (isError || !campaign) {
    return (
      <AppShell crumb={crumb}>
        <ErrorState message={(error as Error)?.message ?? 'Campanha não encontrada'} onRetry={() => refetch()} />
      </AppShell>
    );
  }

  return (
    <AppShell crumb={crumb}>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{campaign.name}</h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            <StatusBadge status={campaign.status} />
            <Tag label="slug">{campaign.slug}</Tag>
            <Tag label="id">{campaign.id.slice(0, 8)}…</Tag>
            <Tag><Clock className="mr-1 h-3 w-3" />atualizada {formatDate(campaign.updatedAt)}</Tag>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <DescriptionEditor
          initialValue={campaign.regulationDescription}
          onSave={(v) => updateMut.mutate({ regulationDescription: v })}
          isSaving={updateMut.isPending}
        />

        <div>
          <div className="mb-4 flex items-baseline justify-between border-b pb-2">
            <h3 className="text-[13px] font-semibold">Documentos (PDF)</h3>
            <span className="font-mono text-[11.5px] text-muted-foreground">2 arquivos</span>
          </div>
          <div className="space-y-3">
            <PdfUploadCard
              label="Regulamento"
              fileUrl={campaign.regulationFileUrl}
              updatedAt={campaign.updatedAt}
              isUploading={regUpload.isPending}
              onUpload={(file) => regUpload.mutate(file)}
            />
            <PdfUploadCard
              label="Instruções"
              fileUrl={campaign.instructionFileUrl}
              updatedAt={campaign.updatedAt}
              isUploading={instUpload.isPending}
              onUpload={(file) => instUpload.mutate(file)}
            />
          </div>
        </div>
      </div>
    </AppShell>
  );
};

const Tag = ({ label, children }: { label?: string; children: React.ReactNode }) => (
  <span className="inline-flex items-center gap-1 rounded border bg-muted/30 px-1.5 py-0.5 font-mono text-[11.5px] text-muted-foreground">
    {label && <span className="text-muted-foreground/60">{label}</span>}
    {children}
  </span>
);
```

- [ ] **10.7 · Validar fluxo completo**

```bash
# Reload http://localhost:5173/campanhas/black-november-pluri-2026
```

Validar:
- Page carrega · header com badges
- Editar descrição → counter atualiza → Salvar → toast verde
- Tentar texto > 3000 → counter vermelho · botão disabled
- Upload PDF real (qualquer PDF) na zona Instruções → toast sucesso → mostra file-attached com link
- Upload arquivo .txt → toast erro
- Click "abrir" no PDF anexado → abre em nova aba

- [ ] **10.8 · Commit**

```bash
git add .
git commit -m "feat(web): campaign detail page (description editor + 2 PDF upload zones with states)"
```

---

## 11. Task 10 · README + polish final (30 min)

**Goal:** README pronto pra avaliador rodar tudo em 3 comandos, .env.example confirmado, smoke run final.

**Files:**
- Create: `README.md`
- Verify: `.env.example`, `.gitignore`

### Steps

- [ ] **11.1 · Criar `README.md`**

```markdown
# Matilha · Gestão de Campanhas Promocionais

> Teste técnico Full Stack Pleno · Angelo Cerqueira · 2026-05-26

Plataforma administrativa interna pra consulta e edição de campanhas promocionais. Inclui listagem paginada com filtros, edição de descrição regulamentar e upload/substituição de PDFs.

---

## Stack

- **Backend:** Node 20 · Express 4 · TypeScript · Prisma 5 · PostgreSQL 16 · Zod · Multer · Pino · express-rate-limit
- **Frontend:** Vite · React 18 · TypeScript · Tailwind · shadcn/ui · TanStack Query · React Router · Sonner
- **Compartilhado:** Zod schemas (`shared/` package · single source of truth)
- **Infra:** Docker Compose (Postgres) · pnpm workspaces

## Setup (3 comandos)

```bash
# 1. Copiar env e subir Postgres
cp .env.example .env && docker compose up -d

# 2. Instalar, migrar, seedar
pnpm install && pnpm db:migrate && pnpm db:seed

# 3. Dev (backend + frontend em paralelo)
pnpm dev
```

Frontend em http://localhost:5173 · API em http://localhost:3001.

Alternativa atalho:
```bash
pnpm setup  # roda install + docker + migrate + seed
pnpm dev
```

## Scripts disponíveis

| Comando | O quê |
|---|---|
| `pnpm dev` | Backend + Frontend em paralelo |
| `pnpm test` | Suite de smoke tests (Vitest + Supertest) |
| `pnpm build` | Build produção (backend + frontend) |
| `pnpm db:migrate` | Aplica migrations |
| `pnpm db:seed` | Insere 10 campanhas demo |
| `pnpm db:reset` | Drop + migrate + seed |

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/campaigns` | Lista paginada com filtros (`page`, `pageSize`, `status[]`, `search`, `sort`) |
| GET | `/api/campaigns/:identifier` | Detalhe por id (uuid) ou slug |
| PATCH | `/api/campaigns/:id` | Update parcial (name · status · regulationDescription) |
| POST | `/api/campaigns/:id/regulation` | Upload PDF de regulamento (multipart `file`) |
| POST | `/api/campaigns/:id/instruction` | Upload PDF de instruções (multipart `file`) |
| GET | `/files/:filename` | Serve PDF estaticamente |
| GET | `/health` | Health check |

Detalhes completos em [`docs/PRD.md`](docs/PRD.md) §6.

## Decisões registradas

- **Arquitetura:** ver [`docs/PRD.md`](docs/PRD.md) (visão · trade-offs · próximos passos)
- **Design system:** ver [`docs/design.md`](docs/design.md) (tokens · componentes · mapeamento shadcn)
- **Plano de execução:** ver [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md) (tasks · commits · critérios)

## Princípio editorial

> "Uma solução enxuta, estável e bem explicada vence uma solução grande e frágil."

Esse princípio orientou as decisões: Express ao invés de Nest, monorepo pnpm sem build tools extras, Zod compartilhado como único source of truth de contratos, error format custom enxuto, smoke tests focados ao invés de TDD strict.

## Limitações conhecidas

- Storage local (filesystem) — em prod migraria pra S3 com presigned URLs
- Rate limit em memória — em prod usaria Redis
- Sem auth completa (JWT opcional via env · não bloqueante)
- Sem audit log (apenas `updatedAt` agregado)
- Sem testes E2E (apenas smoke API)
- Seed PDFs apontam pra arquivos inexistentes (`/files/seed-*`) — esperado · upload real cria arquivos válidos

Lista completa em `docs/PRD.md` §12.

## Roadmap

Em ordem de ROI percebido (ver `docs/PRD.md` §13):
1. S3 + presigned URLs (escala upload)
2. Audit log dedicado
3. CRUD completo (create/delete)
4. Versionamento de PDFs
5. Auth real (Cognito/Auth0)
6. E2E (Playwright)
```

- [ ] **11.2 · Smoke run completo**

```bash
# Parar tudo
pnpm db:down
docker compose down -v
rm -rf node_modules backend/node_modules frontend/node_modules shared/node_modules

# Rodar setup fresh
cp .env.example .env
docker compose up -d
pnpm install
sleep 4
pnpm db:migrate
pnpm db:seed
pnpm test
pnpm dev
```

Expected:
- Tudo verde
- http://localhost:5173/campanhas mostra 10 campanhas
- Click numa entra no detalhe
- Edit descrição → salva
- Upload PDF → anexa

- [ ] **11.3 · Commit final**

```bash
git add .
git commit -m "docs: README with setup, endpoints, decisions, limitations"
```

- [ ] **11.4 · (Opcional) tag final**

```bash
git tag v1.0.0 -m "Submission · 2026-05-26"
```

---

## 12. Riscos identificados e mitigações

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Postgres não sobe (porta 5432 ocupada) | Média | Alto · bloqueia tudo | `lsof -i :5432` antes · alternativa: port mapping `5433:5432` no docker-compose |
| shadcn CLI exige escolhas interativas que `--yes` não cobre | Média | Médio · 5-10min perdidos | Aceitar defaults · default theme é "Neutral" (alinha com design.md) |
| Prisma client não regenera após mudança no schema | Baixa | Médio | `pnpm --filter backend prisma generate` manual |
| TS path alias `@/` não resolve em runtime no backend | Baixa | Alto | Backend usa `shared` por package name (não alias) · alias só no frontend |
| Sonner toast não aparece | Baixa | Baixo | `<Toaster />` em `App.tsx` (já incluso Task 7.13) |
| FormData não chega no backend (CORS) | Baixa | Alto | CORS já configurado pra `localhost:5173` (Task 3.7) |
| TanStack Query staleTime curto causa refetch infinito | Baixa | Médio | `staleTime: 30s` já configurado (Task 7.9) |
| Timezone do seed inconsistente | Baixa | Baixo | Datas via `new Date()` (UTC) · format pt-BR no FE |
| Upload PDF > 10MB trava conexão antes de retornar 413 | Média | Médio | Multer rejeita antes de buffer completo (limit em config) |
| Arquivo antigo não deleta ao substituir | Baixa | Médio | Captura `previousUrl` antes do update (Task 4.1 service) |

---

## 13. Decisões pendentes (deixar pra produção · não fazer agora)

Itens listados aqui são deliberadamente **fora do escopo do teste**. Não tomar decisão agora · documentar como ponto a discutir:

- **Versionamento de regulamento** — manter histórico de PDFs anteriores
- **Soft-delete exposto na API** — endpoint `DELETE` setando `deletedAt`
- **Audit log de alterações** — `campaign_history` com `actor_id`, `field`, `old_value`, `new_value`
- **Multi-tenancy** — workspace switcher na sidebar (UI já preparada)
- **Permissões por papel** — RBAC admin/operador/auditor
- **Search full-text avançado** — `tsvector` em vez de ILIKE
- **Cache HTTP** — ETag + If-None-Match na listagem
- **Internacionalização** — mensagens em PT-BR hardcoded hoje
- **Notificações** — push após save · email pra reviewer

---

## 14. Checklist final de submissão

Antes de enviar, validar:

- [ ] `git log` mostra ~10-11 commits descritivos
- [ ] `pnpm install && pnpm setup && pnpm dev` roda do zero
- [ ] `pnpm test` passa (8 testes)
- [ ] Frontend abre em :5173, backend responde em :3001
- [ ] Pode listar, filtrar, paginar campanhas
- [ ] Pode editar descrição e ver toast
- [ ] Pode fazer upload PDF e ver file-attached
- [ ] Upload de arquivo não-PDF mostra erro específico
- [ ] Rate limit ativo (após 121+ requests em 1min: 429)
- [ ] `docs/` contém PRD, design, IMPLEMENTATION, prototipo HTML, teste-tecnico.pdf
- [ ] `README.md` na raiz tem setup em 3 comandos
- [ ] `.env.example` documentado · `.env` no `.gitignore`
- [ ] `backend/uploads/` no `.gitignore` (mas com `.gitkeep`)
- [ ] Nenhum console.log/print esquecido (apenas logger pino)

---

## Self-review

**Spec coverage check:**
- ✅ US-00 (listagem) → Task 8 (CampaignsListPage + filtros + paginação)
- ✅ US-01 (consulta) → Task 9 (CampaignDetailPage + useCampaign)
- ✅ US-02 (edit descrição) → Task 9 (DescriptionEditor + counter + validation)
- ✅ US-03 (upload PDF) → Task 5 (BE) + Task 9 (FE PdfUploadCard com substituição)
- ✅ US-04 (erros consistentes) → Task 3 (AppError + error-handler) + ErrorState (FE)
- ✅ Rate limit → Task 3 (3 limiters · read/write/upload)
- ✅ Validação dupla → Task 5 (extensão + magic bytes)
- ✅ Postgres + Docker → Task 1
- ✅ Soft delete → Task 2 (schema) + Task 4 (filter `deletedAt: null`)
- ✅ Logs estruturados → Task 3 (Pino + pino-http)
- ✅ Schemas Zod compartilhados → Task 2 (shared/schemas/campaign.ts)
- ✅ Smoke tests → Task 6 (8 cases)

**Sem placeholders nos steps.** Cada step tem código completo ou comando exato.

**Type consistency:** `Campaign`, `CampaignSummary`, `UpdateCampaignBody`, `ListCampaignsQuery`, `UploadResponse`, `ErrorResponse`, `ErrorCode` definidos em Task 2 e referenciados consistentemente em Tasks 4, 5, 7, 8, 9.

**Timebox check:** 1 (40) + 2 (35) + 3 (50) + 4 (45) + 5 (50) + 6 (30) + 7 (45) + 8 (60) + 9 (75) + 10 (30) = **460 min = 7h40**.

⚠️ **Estoura 6h em ~1h40.** Mitigações pra encaixar em 6h:
1. **Pular Task 6 (smoke tests)** caso esteja atrasado às ~3h30 acumuladas · adicionar como dívida no README ("testes não cobriram por timebox · arquitetura permite adicionar"). Economia: 30min.
2. **Diminuir Task 8 e 9 cortando estados decorativos** (LoadingState com menos linhas, EmptyState mais simples) · economia: ~15min cada.
3. **Skip Task 11.4 (tag)** · economia 1min.

Realista 6h com cortes acima: ~360-380min ✓

> **Recomendação durante execução:** se acumular >3h30 ao fim da Task 5, **fazer cortes nas Tasks 8/9** primeiro (estados visuais) antes de pular testes (Task 6 protege regressões e é diferencial visível na avaliação).

---

**Plan complete.**
