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
