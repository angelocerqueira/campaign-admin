# Matilha — Gestão de Campanhas Promocionais

[![CI](https://github.com/angelocerqueira/campaign-admin/actions/workflows/ci.yml/badge.svg)](https://github.com/angelocerqueira/campaign-admin/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-20-43853d?logo=node.js&logoColor=white)](https://nodejs.org/)
[![pnpm](https://img.shields.io/badge/pnpm-9-f69220?logo=pnpm&logoColor=white)](https://pnpm.io/)
[![Postgres](https://img.shields.io/badge/postgres-16-4169e1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Tests](https://img.shields.io/badge/tests-23%20passing-16a34a)](#scripts)
[![License](https://img.shields.io/badge/license-MIT-lightgrey)](#)

Teste técnico Full Stack Pleno. Plataforma administrativa pra consultar e editar campanhas: dados textuais, status e dois anexos PDF (regulamento e instruções).

**Repositório:** https://github.com/angelocerqueira/campaign-admin

## Stack

- Backend: Node 20, Express, TypeScript, Prisma, PostgreSQL 16, Zod, Multer, Pino
- Frontend: Vite, React 18, TypeScript, Tailwind, shadcn/ui, TanStack Query
- Schemas Zod compartilhados entre FE e BE (pacote `shared/`)
- Monorepo pnpm + Docker Compose pro Postgres

## Como rodar

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Frontend: http://localhost:5173 — API: http://localhost:3001

Atalho: `pnpm setup` faz install + docker + migrate + seed numa tacada.

## Scripts

| Comando | O quê |
|---|---|
| `pnpm dev` | Backend + frontend em paralelo |
| `pnpm test` | Vitest + Supertest (23 testes de API) |
| `pnpm build` | Build de produção |
| `pnpm db:migrate` | Aplica migrations |
| `pnpm db:seed` | Insere 10 campanhas demo |
| `pnpm db:reset` | Drop + migrate + seed |

## Endpoints

Todos sob `/api/campaigns` exigem `Authorization: Bearer <token>` quando `REQUIRE_AUTH=true` (padrão).

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/campaigns` | Lista paginada com filtros `status[]`, `search`, `sort` |
| GET | `/api/campaigns/:id` | Detalhe por UUID ou slug |
| PATCH | `/api/campaigns/:id` | Update parcial (name, slug, status, regulationDescription) |
| POST | `/api/campaigns/:id/regulation` | Upload PDF de regulamento (multipart `file`) |
| POST | `/api/campaigns/:id/instruction` | Upload PDF de instruções |
| DELETE | `/api/campaigns/:id/regulation` | Desanexa PDF de regulamento |
| DELETE | `/api/campaigns/:id/instruction` | Desanexa PDF de instruções |
| DELETE | `/api/campaigns/:id` | Soft-delete da campanha (`deletedAt` populado; some das listagens) |
| GET | `/files/:filename` | Serve PDF estático |
| GET | `/health` | Health check |
| POST | `/api/campaigns` | Criar campanha (extra, ver "Decisões") |
| POST | `/api/auth/dev-token` | Emite JWT (8h, bloqueado em produção) |
| GET | `/api/auth/me` | Identity do bearer |

Formato de erro:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": {...} } }
```

## Estrutura

```
backend/
  prisma/        schema + migrations + seed
  src/
    routes/      handlers HTTP (campaigns, auth)
    services/    regra de negócio (campaign, file)
    middlewares/ auth, upload, rate-limit, error-handler
    lib/         prisma, logger, errors, auth helpers
  tests/         vitest + supertest
frontend/
  src/
    pages/       CampaignsListPage, CampaignDetailPage
    components/  CampaignFormSheet, PdfUploadCard, DescriptionEditor, etc.
    hooks/       useCampaign(s), useUpdate/Upload/Remove
    lib/         api client, format, query-client
shared/
  src/schemas/   Zod schemas (campaign, auth, error) usados nos dois lados
```

## Fluxo de upload

```
multipart → Multer (memory) → validatePdf (mime + magic bytes %PDF)
        → savePdf (uuid.pdf em /uploads) → updateFileUrl (DB)
        → deletePdfByUrl (anterior, se houver)
```

Arquivo só é deletado do disco **depois** que o DB é atualizado com a nova URL. Se o DB falhar, o anterior fica intacto.

## Decisões

**Express, não Nest.** Escopo pequeno (2 entidades, 8 rotas). Nest agregaria mais ergonomia do que o teste precisa.

**Schemas Zod no `shared/`.** Mesmo `.parse()` no BE e `safeParse()` no FE. Mensagens de erro em pt-BR num lugar só. Evita drift de contrato.

**Storage local, não S3.** `services/file.service.ts` é isolado o suficiente pra trocar por S3 sem mexer em rotas.

**`description.min: 20` no schema.** Coloquei piso de 20 como guardrail UX (descrição vazia ou "ok" não ajuda ninguém). Documentado aqui por transparência — se for divergência indesejada, basta trocar pra `min: 1` em `shared/src/schemas/campaign.ts`.

**`POST /api/campaigns` (criar campanha).** Adicionei pra dar fluxo completo no FE (criar → editar).

**`DELETE /api/campaigns/:id` (soft-delete).** Schema sempre teve `deletedAt`. Agora exposto via DELETE: marca `deletedAt = now()` e tira da listagem. Registro continua no banco — pode restaurar via UPDATE direto se preciso. PDFs anexados são limpos do disco (best-effort) junto.

**Substituição transacional de PDFs.**  Implementado deletando o arquivo do disco **após** o DB confirmar a nova URL. Falha do unlink só gera warn no log (não derruba o request).

**Validação dupla de PDF (MIME + magic bytes).** Cliente pode mentir o `Content-Type`. `%PDF` no header do buffer não.

**JWT em endpoints administrativos.** `POST /api/auth/dev-token` emite um JWT de 8h apenas em dev/staging. FE faz boot via `useDevTokenBoot` e guarda no `localStorage`. Em prod o endpoint retorna 403 e a expectativa é trocar por IdP externo.

**Rate limit triplo (read/write/upload).** Limites diferentes pra cada perfil de operação. Store em memória — pra prod, trocar por Redis.

## Regras de negócio implementadas

- Só arquivos PDF (validação dupla)
- Descrição obrigatória, max 3000 chars (min 20, ver decisões)
- Update parcial via PATCH (qualquer subset de campos)
- Substituição do PDF anterior ao subir um novo
- Mensagens de erro em pt-BR centralizadas no Zod

## Limitações

- Storage filesystem local (não escala horizontalmente)
- Rate limit em memória (idem)
- JWT dev-token público em dev (esperado)
- Sem audit log dedicado (só `updatedAt`)
- Sem testes E2E nem testes de FE (só smoke de API)
- Soft-delete exposto via DELETE, mas sem UI de restauração (precisa UPDATE direto no banco)
- Search por UUID parcial não suportado — limitação do Prisma com colunas `@db.Uuid`. Só match exato.

## Próximos passos (com mais tempo)

1. S3 + presigned URLs pra upload
2. Audit log (`campaign_history` com actor/field/old/new)
3. UI de restauração de campanhas soft-deletadas (admin · undelete)
4. Versionamento dos PDFs
5. Auth real (Cognito, Auth0 ou better Auth)
6. E2E com Playwright cobrindo upload + replace
7. Cache HTTP (ETag + If-None-Match)
