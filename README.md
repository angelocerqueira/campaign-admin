# Matilha · Gestão de Campanhas Promocionais

> Teste técnico Full Stack Pleno · Angelo Cerqueira · 2026-05-26

Plataforma administrativa interna pra consulta e edição de campanhas promocionais. Inclui listagem paginada com filtros, busca, edição inline (status + metadados), upload/substituição/remoção de PDFs e command-palette `⌘K`.

---

## Stack

- **Backend:** Node 20 · Express 4 · TypeScript · Prisma 5 · PostgreSQL 16 · Zod · Multer · Pino · express-rate-limit · jsonwebtoken
- **Frontend:** Vite · React 18 · TypeScript · Tailwind · shadcn/ui · TanStack Query · React Router · Sonner · Lucide
- **Compartilhado:** Zod schemas (`shared/` package · single source of truth pra FE e BE)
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

Atalho:
```bash
pnpm setup   # install + docker + migrate + seed
pnpm dev
```

## Scripts disponíveis

| Comando | O quê |
|---|---|
| `pnpm dev` | Backend + Frontend em paralelo |
| `pnpm test` | Suite de testes (Vitest + Supertest) — 20 testes |
| `pnpm build` | Build produção (backend + frontend) |
| `pnpm db:migrate` | Aplica migrations |
| `pnpm db:seed` | Insere 10 campanhas demo |
| `pnpm db:reset` | Drop + migrate + seed |

## Endpoints

### Auth
| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/auth/dev-token` | Emite JWT (8h TTL · dev/staging only) |
| GET | `/api/auth/me` | Identity do bearer · ou Demo se `REQUIRE_AUTH=false` |

### Campaigns
| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/campaigns` | Lista paginada · filtros: `page`, `pageSize`, `status[]`, `search` (nome/slug/uuid), `sort` |
| POST | `/api/campaigns` | Cria campanha (name, slug, status, regulationDescription) |
| GET | `/api/campaigns/:identifier` | Detalhe por id (uuid) ou slug |
| PATCH | `/api/campaigns/:id` | Update parcial (name, slug, status, regulationDescription) |
| POST | `/api/campaigns/:id/regulation` | Upload PDF de regulamento (multipart `file`) |
| POST | `/api/campaigns/:id/instruction` | Upload PDF de instruções (multipart `file`) |
| DELETE | `/api/campaigns/:id/regulation` | Desanexa PDF de regulamento |
| DELETE | `/api/campaigns/:id/instruction` | Desanexa PDF de instruções |

### Outros
| Método | Rota | Descrição |
|---|---|---|
| GET | `/files/:filename` | Serve PDF estaticamente |
| GET | `/health` | Health check |

Detalhes em [`docs/PRD.md`](docs/PRD.md) §6.

---

## Diferenciais entregues

Mapeamento explícito contra a lista do brief:

| Diferencial | Onde | Como verificar |
|---|---|---|
| **1 · JWT em endpoints administrativos** | `backend/src/lib/auth.ts` · `middlewares/auth.ts` · `routes/auth.ts` | `REQUIRE_AUTH=true` (padrão). `curl /api/campaigns` sem header → 401. `POST /api/auth/dev-token` emite JWT. FE busca token no boot via `useDevTokenBoot` e reusa via `localStorage`. |
| **2 · Testes automatizados** | `backend/tests/campaigns.test.ts` (20 testes) | `pnpm test`. Cobre GET list, GET detail, POST create, PATCH update, POST upload, DELETE files, search por UUID, slug conflict, e auth flow (401 sem token, 200 com token, /me, /dev-token). |
| **3 · DTOs/schemas consistentes** | `shared/src/schemas/{campaign,auth}.ts` · `CAMPAIGN_LIMITS` constants | Mesmos schemas Zod usados via `.parse()` no backend e `safeParse()` no `CampaignFormSheet` do frontend. Mensagens de erro em pt-BR centralizadas. |
| **4 · UI/UX em estados vazio/erro/sucesso** | `frontend/src/components/states/*` · Sonner toasts | Empty state com CTA contextual ("Limpar filtros" ou "Criar primeira campanha") · ErrorState com retry + backLink · Loading skeletons · upload **progress bar real 0-100% via XHR** · spinner inline no botão Salvar · touched-state errors no form (não polui antes do blur). |
| **5 · Refatoração reduzindo duplicação** | `CampaignFormSheet`, `Sheet`/`SheetHeader/Body/Footer`, `Field`, `NameSchema/SlugSchema/DescriptionSchema`, 7 hooks `use*Campaign*` | Form sheet unifica create + edit (era 2 sheets) · primitives reusáveis · schemas Zod compostos · `CAMPAIGN_LIMITS` single source. |
| **6 · Logs estruturados / observabilidade** | `backend/src/lib/logger.ts` · `pinoHttp` middleware | Pino JSON em prod, `pino-pretty` em dev · `pinoHttp` auto-injeta `req.id` · response header `X-Request-Id` · Prisma errors/warns wired via `prisma.$on('error'\|'warn')` · request ID propagado no payload de erro pra correlation. |
| **7 · Documentação objetiva das decisões** | `README.md` · `docs/PRD.md` · `docs/design.md` · `docs/IMPLEMENTATION.md` · `docs/prototipo-design.html` · 22+ commits descritivos | PRD com 14 seções (visão, US, contratos, regras, decisões, trade-offs, próximos passos). Design system explicitando tokens + anti-patterns evitados. IMPLEMENTATION.md com plan executado task-a-task. Commits convencionais com "why" no corpo. |

### Bônus (além dos 7 do brief)

- **Search por UUID** completo em `/api/campaigns?search=<id>` (UUID parcial não suporta — limitação Prisma com `@db.Uuid`)
- **Command palette ⌘K** global · busca campanhas via mesma API
- **Sheet quick-edit** lateral · status + metadata sem sair da listagem
- **Status picker** inline no detail page · click no badge muda estado com PATCH instantâneo
- **Auto-slug** a partir do nome (NFD + slugify) no form de criação
- **Rate limit** triplo: read (120/min), write (30/min), upload (10/min)
- **Validação dupla** de PDF: Multer fileFilter (MIME) + magic bytes (`%PDF` no buffer)
- **Substituição transacional** de PDFs: arquivo anterior é deletado do disco após o novo ser registrado no DB
- **Soft-delete** preparado via coluna `deletedAt` (todas as queries de leitura filtram `deletedAt: null`)

---

## Decisões registradas

- **Arquitetura geral:** [`docs/PRD.md`](docs/PRD.md) (visão · contratos · regras · trade-offs · próximos passos)
- **Design system:** [`docs/design.md`](docs/design.md) (tokens · componentes · mapeamento shadcn · anti-patterns)
- **Plano de execução:** [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md) (10 tasks executadas · file structure · self-review)

## Princípio editorial

> "Uma solução enxuta, estável e bem explicada vence uma solução grande e frágil."

Orientou: Express ao invés de Nest, monorepo pnpm sem build tools extras, Zod único source of truth, error format custom enxuto (não RFC 7807), commit history como narrativa do raciocínio.

## Limitações conhecidas

- Storage local (filesystem) — em prod migraria pra S3 com presigned URLs
- Rate limit em memória — em prod usaria Redis (store já preparado)
- JWT dev-token público em dev (esperado · em prod viria de IdP externo · endpoint bloqueado em `NODE_ENV=production`)
- Sem audit log dedicado (apenas `updatedAt` agregado)
- Sem testes E2E (apenas smoke API)
- Sem exclusão de campanhas (só de PDFs anexos) · soft-delete preparado mas não exposto
- Search por UUID parcial não suportado (apenas match exato · ver §6 PRD)

Lista completa em `docs/PRD.md` §12.

## Roadmap (com mais tempo)

Em ordem de ROI percebido (ver `docs/PRD.md` §13):

1. S3 + presigned URLs (escala upload, multi-instância)
2. Audit log dedicado (`campaign_history` com actor/field/old/new)
3. CRUD completo expondo exclusão (soft-delete via DELETE)
4. Versionamento de PDFs (preserva histórico de cada anexo)
5. Auth real (Cognito/Auth0 · substitui dev-token)
6. E2E (Playwright cobrindo upload + replace + paginação)
7. Cache HTTP (ETag + If-None-Match)
8. Search por UUID parcial via `$queryRaw` com CAST
