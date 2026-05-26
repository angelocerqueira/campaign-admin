# Plano de implementação · Matilha

> Documento de **decisões e sequência**, não de código. Cada decisão abaixo tem rastro nos commits e nos arquivos referenciados.

## Estado final

- **10 tasks** entregues em ~22 commits chronological
- **Backend:** 588 LOC TypeScript · 20 testes Vitest+Supertest passando
- **Frontend:** ~1.700 LOC TypeScript · TSC clean · build 371KB / 110KB gzip
- **Shared:** ~110 LOC Zod schemas reusados em FE e BE

---

## 1. Decisões finas resolvidas antes de codar

| Pergunta | Decisão | Por quê |
|---|---|---|
| Monorepo ou multi-repo? | **pnpm workspaces** com 3 packages (`backend/`, `frontend/`, `shared/`) | Compartilhar Zod schemas entre FE/BE sem build step |
| Schema único de validação? | **`shared/src/schemas/`** importado por ambos | Elimina drift de contrato — diferencial #3 do brief |
| Error response format? | Custom enxuto: `{ error: { code, message, details?, requestId? } }` | RFC 7807 é overkill pro escopo; custom permite typing via Zod no shared |
| Storage local PDFs? | `backend/uploads/<uuid>.pdf` servido via `express.static` em `/files/` | Filesystem é suficiente pra escopo; UUID server-side previne path traversal |
| Filename do PDF salvo? | UUID gerado server-side (`crypto.randomUUID`) | Ignora nome do cliente · evita conflict e injeção |
| Soft delete? | Coluna `deletedAt` no Prisma · todas queries de leitura filtram `null` | PRD §11.5 · não exposto via DELETE de campaign (fora do escopo MVP) |
| Logger? | Pino JSON em prod, `pino-pretty` em dev · `pinoHttp` injeta `req.id` | Padrão da indústria · diferencial #6 |
| Request correlation? | `X-Request-Id` header response + `requestId` no payload de erro | Permite cliente correlacionar com log do servidor |
| Path alias FE? | `@/*` apontando pra `frontend/src/` | Padrão shadcn/ui · evita `../../../` chains |
| Port frontend/backend? | 5173 / 3001 (defaults Vite + escolha arbitrária) | Sem conflito em dev |
| Auth obrigatória? | `REQUIRE_AUTH=true` por default · JWT real com dev-token | PRD §11.3 marca como diferencial; ativado pra mostrar funcionando |

---

## 2. Estrutura de arquivos final

```
matilha-teste/
├── docker-compose.yml       Postgres 16 + healthcheck
├── .env.example             Documentado por seção
├── pnpm-workspace.yaml      backend, frontend, shared
├── package.json             Scripts de orquestração (dev, test, db:*, setup)
├── README.md                Setup 3-cmd + endpoints + diferenciais
│
├── docs/
│   ├── PRD.md               Visão, US, contratos, regras, trade-offs
│   ├── design.md            Tokens, componentes, mapeamento shadcn
│   ├── IMPLEMENTATION.md    Este arquivo
│   ├── prototipo-design.html  Protótipo HTML auto-suficiente
│   └── teste-tecnico.pdf    Brief original
│
├── shared/src/
│   ├── index.ts             Re-exports
│   ├── schemas/{campaign,auth}.ts   Zod single source of truth
│   └── types/errors.ts      ErrorCode + ErrorResponse
│
├── backend/
│   ├── prisma/{schema,seed}.ts + migrations/
│   ├── tests/{campaigns.test,helpers}.ts
│   └── src/
│       ├── server.ts        Bootstrap Express + middleware stack
│       ├── env.ts           Zod-validated env (boolFromEnv helper)
│       ├── lib/{prisma,logger,errors,auth}.ts
│       ├── middlewares/{error-handler,rate-limit,upload,auth}.ts
│       ├── routes/{campaigns,auth}.ts
│       └── services/{campaign,file}.service.ts
│
└── frontend/src/
    ├── App.tsx              Router + QueryClient + dev-token boot
    ├── main.tsx / index.css Geist fonts + design tokens
    ├── lib/{api,format,query-client,utils}.ts
    ├── hooks/use{Campaign,Campaigns,Update,Create,Remove,Upload,Me}*.ts
    ├── components/
    │   ├── ui/              Hand-written shadcn v3 (button, input, table, etc)
    │   ├── states/{Empty,Error,Loading}State.tsx
    │   ├── AppShell.tsx
    │   ├── CampaignFormSheet.tsx    Create + Edit unificado
    │   ├── CampaignTable.tsx
    │   ├── CampaignFilters.tsx
    │   ├── StatusBadge.tsx + StatusPicker.tsx
    │   ├── DescriptionEditor.tsx
    │   ├── PdfUploadCard.tsx
    │   └── Pagination.tsx
    └── pages/{CampaignsList,CampaignDetail,NotFound}Page.tsx
```

---

## 3. Sequência de tasks (ordem de execução)

| # | Bloco | Tempo real | Entregável |
|---|---|---|---|
| 1 | Bootstrap monorepo + Docker + workspaces | ~40min | `29aaa2c chore: bootstrap monorepo` |
| 2 | Prisma schema + seed + shared Zod | ~35min | `a383097 feat(db): prisma schema, migration, seed` |
| 3 | Server foundation (helmet, cors, pino, errors, rate-limit) | ~50min | `b84b0f2 feat(backend): server foundation` |
| 4 | GET /campaigns (list + detail) com filtros e soft-delete | ~45min | `dfaa364 feat(api): GET endpoints` |
| 5 | PATCH + upload + validação dupla + replacement | ~50min | `f84f7d8 feat(api): PATCH + upload` |
| 6 | Smoke tests (Vitest + Supertest) | ~30min | `1806e83 test(api): smoke tests` |
| 7 | Frontend bootstrap (Vite + Tailwind + shadcn + Router + Query) | ~45min | `0b9f722 feat(web): bootstrap` |
| 8 | Listagem com filtros, paginação, estados | ~60min | `dec0fa6 feat(web): list page` |
| 9 | Detalhe com editor + 2 uploads + estados | ~75min | `ca85293 feat(web): detail page` |
| 10 | README + polish final | ~30min | `286088d docs: README` |

**Subtotal core:** ~7h
**Iterações de feedback (com sub-agent driven):** +3h cobrindo: max-width responsivo · cleanup de mocks · JWT + identity · gaps detail page (createdAt, copyable id, progress real, 404 backLink) · delete PDF · busca por id · sheet quick-edit · status picker · polish · create + edit metadados · centralização Zod com pt-BR + touched UX · trim de over-engineering

---

## 4. Critério de "pronto"

Qualquer dev clona o repo e roda:

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```

E tem:
- API em http://localhost:3001 respondendo todos os 8 endpoints (auth + campaigns + uploads + delete + health + files)
- Frontend em http://localhost:5173 com listagem + detalhe + create + edit funcionais
- 10 campanhas seedadas com `fileUrls = null` (uploads reais via UI)
- Validações ativas em FE e BE
- Rate limit ativo (429 em rajada)
- JWT ativo · FE busca dev-token transparente no boot
- Logs estruturados em stdout
- `pnpm test` rodando 20 testes verdes

---

## 5. Trade-offs registrados

| Trade-off | Decisão | Por quê |
|---|---|---|
| TDD strict vs smoke tests | Smoke focados ao final de cada bloco BE | 6h timebox; cada teste cobre happy path + 1-2 edge cases críticos |
| Prisma raw query pra UUID prefix search | Não suportar prefix · só full UUID match | `@db.Uuid` não suporta `startsWith` no Prisma; user copia ID via botão Copy do detail |
| Sheet vs Modal pra quick-edit | Sheet lateral | Preserva contexto visual da list · padrão Linear/Vercel |
| Status mudável via picker E sheet | Dois caminhos coexistem | Picker = 1-click; Sheet = multi-field. Mesma operação PATCH |
| `REQUIRE_AUTH=true` default | Ativado | Diferencial #1 visível; FE busca dev-token automatic, sem fricção |
| `boolFromEnv` Zod helper | Criado | `z.coerce.boolean('false')` retorna true (string non-empty é truthy); descoberto pelos testes |
| Shadcn v3 hand-written | Componentes ui escritos manualmente | shadcn CLI moderno default Tailwind v4; nossa stack está em v3 |

---

## 6. Self-review final

**Spec coverage** (verificado contra brief + PRD):

| Requisito | Implementado | Onde |
|---|---|---|
| Listar com filtros e paginação (US-00) | ✓ | `routes/campaigns.ts GET /` · `pages/CampaignsListPage.tsx` |
| Consultar (US-01) | ✓ | `GET /:identifier` · `pages/CampaignDetailPage.tsx` |
| Editar descrição (US-02) | ✓ | `PATCH /:id` · `components/DescriptionEditor.tsx` |
| Anexar/substituir PDF (US-03) | ✓ | `POST /:id/{regulation,instruction}` · `components/PdfUploadCard.tsx` |
| Erros consistentes (US-04) | ✓ | `lib/errors.ts` · `middlewares/error-handler.ts` |
| Persistência Postgres | ✓ | Docker Compose · Prisma 5 |
| Rate limit | ✓ | 3 limiters (read/write/upload) |
| Validação dupla | ✓ | Multer fileFilter (MIME) + magic bytes (`%PDF`) |

**7 diferenciais do brief** — mapeamento detalhado no [README.md](../README.md#diferenciais-entregues).

**Bônus não-pedidos** (já no README):
- Create + delete file endpoints
- Sheet quick-edit · status picker inline · auto-slug
- Search por UUID full match
- Polish detail page (createdAt + copyable id + progress real + 404 backLink)

---

## 7. Próximos passos com mais tempo

Em ordem de ROI (ver PRD §13):

1. S3 + presigned URLs (escala upload, multi-instância)
2. Audit log dedicado (`campaign_history`)
3. CRUD completo expondo exclusão (soft-delete via DELETE)
4. Versionamento de PDFs
5. Auth real (Cognito/Auth0)
6. E2E (Playwright)
7. Cache HTTP (ETag)
8. Search por UUID parcial via `$queryRaw`
