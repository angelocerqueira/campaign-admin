# PRD · Gestão Administrativa de Campanha

**Projeto:** Matilha · Teste Técnico Full Stack Pleno
**Autor:** Angelo Cerqueira
**Data:** 2026-05-26
**Status:** Implementação
**Tempo alocado:** 4-6h (take-home)

---

## 1. Visão e contexto

A operação de uma plataforma de campanhas promocionais precisa de uma área administrativa para **consultar e atualizar informações de uma campanha** — dados textuais, documentos PDF (regulamento e instruções) e indicadores básicos de acompanhamento.

Esta funcionalidade serve operadores internos (não consumidores finais) e exige atenção à **qualidade da solução**, **clareza de contratos entre API e interface** e **capacidade de manutenção evolutiva**, mais do que à amplitude de features.

> **Princípio editorial assumido:** "uma solução enxuta, estável e bem explicada vence uma solução grande e frágil." Esse princípio orientou todas as decisões abaixo.

---

## 2. Objetivos

### Em escopo (MVP)

1. **Listar** campanhas com paginação e filtros básicos (status, busca por nome/slug).
2. **Consultar** dados de uma campanha por identificador (id ou slug).
3. **Atualizar** dados textuais da campanha (atualização parcial).
4. **Anexar e substituir** PDF de regulamento.
5. **Anexar e substituir** PDF de instruções.
6. **Persistir** dados em **PostgreSQL** (via Docker Compose).
7. **Rate limit** em endpoints administrativos.
8. Tela administrativa com **listagem + página de detalhe**, ambas com estados de loading, sucesso e erro consistentes.
9. **Validação de entrada** server-side + client-side.
10. **Mensagens de erro claras** quando validação ou upload falha.

### Fora de escopo

- Criação e exclusão de campanhas (apenas leitura/edição/listagem).
- Workflow de aprovação ou versionamento de regulamento.
- Permissões granulares por papel (admin/operador/auditor).
- Internacionalização (i18n).
- Métricas/dashboard de campanha em produção.
- Storage em nuvem (S3/CloudFront) — arquivos ficam em filesystem local.
- Auditoria histórica de alterações.
- Notificações por e-mail/push após atualização.

### Diferenciais cobertos (peso 10% na avaliação)

- ✅ **DTOs/schemas consistentes** via Zod compartilhado entre BE e FE.
- ✅ **UI/UX cuidada** em estados vazios, erro, sucesso e loading.
- ✅ **Logs estruturados** (Pino) para observabilidade básica.
- ✅ **Documentação objetiva** (este PRD + README) das decisões.
- ⚠️ **JWT** — implementado como middleware opcional, não bloqueante (ver §11.3).
- ⚠️ **Testes** — suíte mínima de smoke tests (validação Zod + endpoints críticos).

---

## 3. Personas

**Operador Administrativo**

- Acessa a plataforma diariamente para revisar campanhas ativas.
- Precisa consultar dados rapidamente e fazer ajustes pontuais (descrição, troca de PDF).
- Não tem profundidade técnica — depende de feedback visual imediato e mensagens de erro inteligíveis.
- **Necessidade central:** confiança de que a edição foi salva e o arquivo certo está vinculado.

---

## 4. User Stories

### US-00 · Listar campanhas com filtros e paginação

> Como **operador**, quero **listar campanhas com filtros e paginação**, para localizar rapidamente a campanha que preciso editar.

**Critérios de aceite:**
- Ao acessar `/campanhas`, a aplicação exibe lista paginada (20 por página, configurável via query).
- Filtros: `status` (multi-seleção), busca textual em `name` e `slug` (case-insensitive, full-text simples).
- Cada item da lista mostra: `name`, `slug`, `status` (badge), `updatedAt` formatado.
- Click em item navega para `/campanhas/:slug` (US-01).
- Paginação: navegação prev/next + indicador "Página X de Y · N total".
- Estado vazio (nenhuma campanha encontrada com filtros): mensagem explícita + ação "limpar filtros".

### US-01 · Consultar campanha

> Como **operador**, quero **carregar os dados de uma campanha** ao abrir sua página administrativa, para confirmar o estado atual antes de qualquer edição.

**Critérios de aceite:**
- Ao acessar `/campanhas/:slug`, a aplicação busca os dados via API.
- Exibe estado de loading enquanto a requisição roda.
- Exibe campos: `name`, `slug`, `status`, `regulationDescription`, link para `regulationFileUrl` e `instructionFileUrl` (se existirem), `updatedAt`.
- Se a campanha não existir (404), exibe mensagem clara, sem fallback silencioso.

### US-02 · Editar descrição textual

> Como **operador**, quero **editar e salvar a descrição textual do regulamento**, para refletir alterações combinadas com áreas de negócio.

**Critérios de aceite:**
- Campo textarea com contador visível (X/3000 caracteres).
- Botão "Salvar" desabilitado se o campo estiver vazio ou exceder 3000 caracteres.
- Validação server-side independente da client-side.
- Em caso de sucesso, exibe toast de confirmação e atualiza `updatedAt`.
- Em caso de erro, exibe mensagem do servidor sem perder o que o usuário digitou.

### US-03 · Anexar e substituir PDF

> Como **operador**, quero **enviar um PDF de regulamento ou instruções**, para que esteja vinculado à campanha e acessível ao time.

**Critérios de aceite:**
- Aceita **apenas arquivos PDF** (validação por MIME type + extensão).
- Limite de tamanho: **10 MB** (premissa — ver §11.2).
- Ao enviar novo arquivo no mesmo campo, o vínculo anterior é **substituído** e o arquivo antigo é removido do storage.
- Indicador visual de progresso durante o upload.
- Exibe link para abrir/baixar o arquivo já enviado.
- Falhas (arquivo inválido, tamanho excedido, erro de rede) exibem mensagem específica.

### US-04 · Tratamento consistente de erros

> Como **operador**, quero **mensagens de erro claras e específicas**, para entender o que fazer quando algo falha.

**Critérios de aceite:**
- Erros 400 (validação): listam os campos inválidos e a razão.
- Erros 404: mensagem "campanha não encontrada" com sugestão de revisar o slug.
- Erros 413/415 (upload): "arquivo excede 10 MB" ou "apenas PDF é aceito".
- Erros 500: mensagem genérica + ID de correlação no log para diagnóstico.
- Nenhum erro vaza stack trace para o cliente em produção.

---

## 5. Modelo de dados

### Entidade `Campaign`

| Campo | Tipo | Restrições | Observação |
|---|---|---|---|
| `id` | UUID | PK, auto | Gerado server-side |
| `name` | string(160) | not null | Nome interno da campanha |
| `slug` | string(80) | unique, not null | Identificador amigável (URL-safe) |
| `status` | enum | not null, default `draft` | `draft` \| `active` \| `paused` \| `archived` |
| `regulationDescription` | text | not null, max 3000 chars | Validado em BE e FE |
| `regulationFileUrl` | string(500) | nullable | URL relativa (`/files/<id>.pdf`) |
| `instructionFileUrl` | string(500) | nullable | URL relativa (`/files/<id>.pdf`) |
| `createdAt` | timestamp | not null, auto | |
| `updatedAt` | timestamp | not null, auto | Atualizado a cada alteração |
| `deletedAt` | timestamp | nullable | Soft delete (não exposto ao FE) |

### Diagrama ER (simplificado)

```
┌──────────────────────────────┐
│  Campaign                    │
├──────────────────────────────┤
│  id              UUID  PK    │
│  name            string      │
│  slug            string  UQ  │
│  status          enum        │
│  regulationDesc  text(3000)  │
│  regulationFile  string?     │
│  instructionFile string?     │
│  createdAt       timestamp   │
│  updatedAt       timestamp   │
│  deletedAt       timestamp?  │
└──────────────────────────────┘
```

> Modelo intencionalmente simples. Em produção, `Campaign` teria relações com `User` (audit), `File` (entidade dedicada para gestão de uploads), `CampaignVersion` (histórico). Ver §13.

---

## 6. API · Contratos

Todos os endpoints usam JSON exceto uploads (multipart/form-data). Schemas Zod compartilhados entre BE e FE garantem contratos consistentes.

### 6.0 · `GET /api/campaigns`

Lista campanhas com paginação e filtros.

**Query params:**

| Param | Tipo | Default | Descrição |
|---|---|---|---|
| `page` | integer | `1` | Página (1-indexed) |
| `pageSize` | integer | `20` | Máx 100 |
| `status` | enum[] | (todos) | Filtro multi-seleção (`?status=active&status=draft`) |
| `search` | string | — | Busca em `name` e `slug` (case-insensitive, ILIKE `%term%`) |
| `sort` | enum | `updatedAt:desc` | `name:asc` \| `name:desc` \| `updatedAt:asc` \| `updatedAt:desc` |

**Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "string",
      "slug": "string",
      "status": "active",
      "updatedAt": "ISO-8601"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 47,
    "totalPages": 3
  }
}
```
**Response 400:** parâmetros inválidos (ex: `pageSize > 100`).

> **Decisão:** lista retorna *summary* (sem `regulationDescription`, sem URLs de PDF). Detalhe completo só em §6.1. Reduz payload em ~80%.

### 6.1 · `GET /api/campaigns/:identifier`

Busca campanha por id (UUID) ou slug.

**Request:** sem body
**Response 200:**
```json
{
  "id": "uuid",
  "name": "string",
  "slug": "string",
  "status": "draft | active | paused | archived",
  "regulationDescription": "string",
  "regulationFileUrl": "string | null",
  "instructionFileUrl": "string | null",
  "createdAt": "ISO-8601",
  "updatedAt": "ISO-8601"
}
```
**Response 404:** `{ "error": { "code": "CAMPAIGN_NOT_FOUND", "message": "..." } }`

### 6.2 · `PATCH /api/campaigns/:id`

Atualização parcial dos dados textuais.

**Request body (todos campos opcionais):**
```json
{
  "name": "string?",
  "status": "enum?",
  "regulationDescription": "string?"
}
```
**Response 200:** retorna a campanha atualizada.
**Response 400:** erro de validação com lista de campos.

### 6.3 · `POST /api/campaigns/:id/regulation`

Upload de PDF de regulamento.

**Request:** `multipart/form-data` com campo `file` (PDF · max 10 MB)
**Response 200:**
```json
{
  "regulationFileUrl": "/files/<id>.pdf",
  "updatedAt": "ISO-8601"
}
```
**Response 415:** `{ "error": { "code": "INVALID_MIME_TYPE", ... } }`
**Response 413:** `{ "error": { "code": "FILE_TOO_LARGE", ... } }`

> **Comportamento crítico:** se já existir um `regulationFileUrl`, o arquivo anterior é **removido do storage** antes do novo ser registrado.

### 6.4 · `POST /api/campaigns/:id/instruction`

Idêntico ao 6.3 mas para `instructionFileUrl`.

### 6.5 · `GET /files/:filename`

Serve PDF estaticamente (Express `static` middleware). Read-only — sem listagem de diretório.

---

## 7. Telas e fluxos

### 7.1 · Tela única `/campanhas/:slug`

Layout em coluna única, responsivo (mobile-first).

**Seções (top → bottom):**

1. **Header** · nome da campanha + status badge + `updatedAt` formatado.
2. **Descrição textual** · textarea com contador, botão "Salvar".
3. **Documentos** · duas zonas paralelas:
   - **Regulamento (PDF)** · drag-and-drop ou clique para selecionar · link "Abrir" se já houver arquivo · indicador de upload.
   - **Instruções (PDF)** · mesmo padrão.
4. **Indicadores básicos** · `createdAt`, `updatedAt`, e o `id` (para suporte).

**Estados visuais:**

- **Loading inicial:** skeleton dos campos.
- **Salvando:** botão desabilitado + spinner inline.
- **Sucesso:** toast verde "alterações salvas" + atualização do `updatedAt`.
- **Erro:** banner vermelho com mensagem do servidor + opção "tentar novamente".
- **Upload em progresso:** progress bar 0-100% (estimado).
- **Campanha não encontrada:** página de erro 404 com link de volta.

### 7.2 · Fluxo de upload com substituição

```
Usuário seleciona PDF
     ↓
Validação client (MIME + tamanho)
     ↓ (ok)
POST multipart → /api/campaigns/:id/regulation
     ↓
Backend valida (MIME real, não só extensão)
     ↓
Se existia file anterior → remove do disco
     ↓
Salva novo file em /uploads/<uuid>.pdf
     ↓
Atualiza Campaign.regulationFileUrl + updatedAt
     ↓
Retorna { regulationFileUrl, updatedAt }
     ↓
FE atualiza UI + toast
```

---

## 8. Regras de negócio

| # | Regra | Onde validar |
|---|---|---|
| RN-01 | Apenas arquivos com MIME `application/pdf` são aceitos. | BE (autoritativo) + FE (UX) |
| RN-02 | `regulationDescription` é obrigatória, limite 3000 caracteres. | BE + FE |
| RN-03 | Atualização parcial é permitida — campos omitidos no PATCH não são alterados. | BE |
| RN-04 | Ao receber novo arquivo no mesmo campo, o vínculo e o arquivo físico anteriores são substituídos. | BE |
| RN-05 | Erros retornam código HTTP semântico + payload com `code`/`message`/`details` quando aplicável. | BE |
| RN-06 | `slug` é único; tentativa de atualizar para slug existente retorna 409. | BE |
| RN-07 | Campanhas com `deletedAt != null` não aparecem nas consultas. | BE (query padrão) |

---

## 9. Requisitos não-funcionais

- **Performance:** consulta de campanha sob 200ms em ambiente local; listagem paginada sob 300ms com 1k+ registros (índices em `status`, `slug`, `name`); upload sob 2s para PDFs até 10 MB.
- **Confiabilidade:** falhas no upload não corrompem o estado (operação transacional — só atualiza URL após salvar arquivo).
- **Manutenibilidade:** schemas Zod centralizados, controllers finos, services isolados.
- **Observabilidade:** logs estruturados (Pino) em formato JSON, com correlação por request ID.
- **Segurança mínima:**
  - Sanitização de nomes de arquivo no upload (UUID gerado server-side, ignora nome do cliente).
  - CORS configurado restritivamente.
  - Headers de segurança via `helmet`.
  - Validação dupla (FE + BE).
  - **Rate limit** (§10.4) protege endpoints administrativos contra abuso e scraping.

### 10.4 · Rate limit · estratégia

| Endpoint | Limite | Janela | Razão |
|---|---|---|---|
| `GET /api/campaigns` (listagem) | 120 req/min/IP | 60s | Endpoint mais consultado; permite navegação fluida. |
| `GET /api/campaigns/:id` (detalhe) | 120 req/min/IP | 60s | Idem. |
| `PATCH /api/campaigns/:id` | 30 req/min/IP | 60s | Escrita; previne abuso/automação. |
| `POST /api/campaigns/:id/regulation` | 10 req/min/IP | 60s | Upload pesado; protege banda e disco. |
| `POST /api/campaigns/:id/instruction` | 10 req/min/IP | 60s | Idem. |

**Implementação:** `express-rate-limit` com store em memória (dev) e `rate-limit-redis` em prod (via env `REDIS_URL`). Limites configuráveis via env. Resposta 429 retorna header `Retry-After` e payload:

```json
{ "error": { "code": "RATE_LIMITED", "message": "...", "retryAfter": 42 } }
```

---

## 10. Decisões técnicas

### 10.1 · Stack escolhida

| Camada | Tecnologia | Justificativa |
|---|---|---|
| Backend | **Express 4 + TypeScript** | Leve, sem opinião excessiva. Nest.js traria estrutura útil mas com overhead injustificado para o escopo. |
| ORM | **Prisma** | Type-safety end-to-end com TypeScript, migrations declarativas, generator de cliente tipado. |
| Banco | **PostgreSQL 16 + Docker Compose** | Paridade com produção desde o início. Compose sobe em segundos (`docker compose up`). Permite full-text search nativo (filtro busca), índices em `status` e `slug`. |
| Validação | **Zod** | Schema único compartilhado entre BE e FE — elimina drift de contrato. |
| Upload | **Multer + magic bytes check** | Validação dupla (extensão + MIME real lido do buffer). |
| Rate limit | **express-rate-limit + Redis (memory store em dev)** | Limita endpoints administrativos (60 req/min/IP por padrão, configurável via env). Memory store em dev, troca para Redis em prod via env. |
| Logs | **Pino** | Logs estruturados em JSON, performático, mínimo overhead. |
| Frontend | **Vite + React + TypeScript** | Build rápido, sem Next.js overhead. SPA com duas rotas (lista + detalhe). |
| Routing FE | **React Router** | Padrão estabelecido para SPA com poucas rotas. |
| Estado client | **TanStack Query** | Cache + loading/error states + paginação gratuita. |
| UI | **Tailwind + shadcn/ui** | Componentes prontos, acessíveis, sem dependência de design system custom. |
| Testes | **Vitest + Supertest** | Smoke tests rápidos nos endpoints + validações Zod. |

### 10.2 · Organização do código

```
matilha-teste/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── src/
│   │   ├── routes/
│   │   │   └── campaigns.ts
│   │   ├── services/
│   │   │   └── campaign.service.ts
│   │   ├── schemas/             # Zod compartilháveis
│   │   │   └── campaign.schema.ts
│   │   ├── middlewares/
│   │   │   ├── error-handler.ts
│   │   │   ├── upload.ts
│   │   │   └── logger.ts
│   │   ├── lib/
│   │   │   ├── prisma.ts
│   │   │   └── errors.ts        # Classes de erro tipadas
│   │   └── server.ts
│   ├── uploads/                 # Storage local (gitignored)
│   ├── tests/
│   │   └── campaign.test.ts
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   └── CampaignPage.tsx
│   │   ├── components/
│   │   │   ├── CampaignHeader.tsx
│   │   │   ├── DescriptionEditor.tsx
│   │   │   ├── FileUploader.tsx
│   │   │   └── ui/              # shadcn
│   │   ├── lib/
│   │   │   ├── api.ts
│   │   │   └── schemas.ts       # Re-exporta Zod do BE (ou duplica enxuto)
│   │   ├── hooks/
│   │   │   └── useCampaign.ts
│   │   └── main.tsx
│   └── package.json
├── docs/
│   ├── PRD.md                   # este arquivo
│   └── teste-tecnico.pdf
├── README.md                    # como rodar, premissas, decisões, limitações
└── package.json                 # workspace root (opcional)
```

### 10.3 · Decisões deliberadas de "não fazer"

| Decisão | Razão |
|---|---|
| **Sem Nest.js** | Overhead de decoradores/módulos não compensa para escopo enxuto. |
| **Sem auth completa** | JWT mencionado como diferencial não-obrigatório. Implementação seria boilerplate sem ganho real de avaliação. (Ver §11.3) |
| **Sem CI/CD** | Fora de escopo de take-home. |
| **Sem S3/cloud storage** | Filesystem local é suficiente. Em produção: ver §13. |
| **Sem criação/exclusão de campanhas** | Escopo explícito do teste é gestão administrativa (leitura/edição/listagem) — criação/exclusão exigem fluxos adicionais (confirmação, undo) que extrapolam. |
| **Seed enxuto** | Script `prisma db seed` insere 5-10 campanhas variadas (statuses diferentes) para validação manual e demo da listagem. |

---

## 11. Trade-offs e premissas

### 11.1 · Limite de upload (10 MB)

PDFs de regulamento real podem passar disso. Em produção, mover para storage em nuvem com upload direto (presigned URL) elimina o gargalo do servidor intermediário. Para o teste, 10 MB cobre cenários realistas sem complicar.

### 11.2 · Validação de PDF

Faço dupla validação:
- **Extensão `.pdf`** (rápido, mas falsificável).
- **Magic bytes** (primeiros 4 bytes do arquivo `%PDF`) lidos do buffer antes de gravar no disco.

Não valido conteúdo estrutural (PDF parser completo) — escopo justifica.

### 11.3 · JWT

Implementado como **middleware opcional**, controlado por variável de ambiente `REQUIRE_AUTH=true`. Por padrão, vem desligado para facilitar avaliação. Quando ligado, espera header `Authorization: Bearer <token>` com claim mínima `{ sub, role }`. Token é gerado por endpoint `/auth/dev-token` (dev-only) — em produção viria de IdP externo.

### 11.4 · Atualização parcial vs PUT

Optei por `PATCH` (semântico para parcial) ao invés de `PUT` (que exigiria payload completo). Reduz fricção do FE.

### 11.5 · Soft delete

`deletedAt` está no modelo mas não exposto na API atual — preparado para extensão sem migration adicional.

### 11.6 · Slug imutável vs editável

Optei por **editável** (PATCH permite alterar `slug`) mas validando unicidade. Em produção típica, slug é gerado uma vez e não muda (impacta SEO/URLs). Decisão a revisitar com PM.

---

## 12. Limitações conhecidas

1. **Sem audit trail:** quem alterou e quando (apenas `updatedAt` agregado).
2. **Sem versionamento de PDF:** arquivo anterior é descartado; histórico não é preservado.
3. **Sem testes E2E:** apenas smoke tests de integração (Supertest).
4. **Sem internacionalização:** mensagens em PT-BR hardcoded.
5. **Sem cache HTTP nem CDN:** consulta sempre vai ao banco. `ETag`/`If-None-Match` ficam como evolução.
6. **Storage local não-distribuído:** múltiplas instâncias do backend não compartilham arquivos.
7. **Rate limit em memória (dev):** múltiplas instâncias do backend em prod precisam de Redis compartilhado (configurado mas opcional).

---

## 13. Próximos passos (com mais tempo)

Em ordem de ROI percebido:

1. **Storage em S3 com presigned URLs** · upload direto do FE ao S3, backend só registra a URL. Resolve §11.1 e §12.6.
2. **Audit log via tabela dedicada** · `campaign_history` com `actor_id`, `field`, `old_value`, `new_value`, `at`.
3. **CRUD completo** · endpoints de criação e exclusão (soft delete já preparado), com confirmação no FE.
4. **Versionamento de regulamento** · cada upload preserva versão anterior como `CampaignFile(version, fileUrl)`.
5. **Auth real** · integração com Cognito/Auth0/Keycloak + RBAC.
6. **Testes E2E** · Playwright cobrindo fluxos críticos (upload + substituição + paginação).
7. **CI/CD** · GitHub Actions rodando lint + test + build em PR; deploy automático via Vercel/Railway.
8. **Cache HTTP** · `ETag` + `If-None-Match` na listagem e detalhe; reduz carga no banco.
9. **Rate limit distribuído** · migrar memory store para Redis em produção (já preparado).
10. **Observabilidade** · OpenTelemetry exportando traces; Grafana dashboard.
11. **Acessibilidade WCAG 2.1 AA** · revisão de contraste, navegação por teclado, ARIA labels.

---

## 14. Plano de execução (~6h)

| Fase | Tempo | Entregável |
|---|---|---|
| 1 · Setup | 40 min | Repo + Docker Compose (Postgres 16) + Prisma init + schema + migration + seed + Vite + shadcn + React Router |
| 2 · Backend · core | 75 min | Endpoints `GET /campaigns` (lista) + `GET /campaigns/:id` + `PATCH /campaigns/:id` + Zod + error middleware + logs + rate limit |
| 3 · Backend · upload | 45 min | Endpoints `POST /campaigns/:id/regulation` + `POST /campaigns/:id/instruction` + Multer + magic bytes + substituição |
| 4 · Frontend · listagem | 50 min | `/campanhas` com TanStack Query + paginação + filtros (status, busca) + tabela + estados |
| 5 · Frontend · detalhe | 70 min | `/campanhas/:slug` + form de descrição + 2 uploads + estados loading/success/error |
| 6 · Testes smoke | 30 min | 5-7 testes Supertest (endpoints críticos) + 2 testes Zod |
| 7 · README + polish | 45 min | README com docker compose up + npm scripts + cleanup + manual E2E |
| **Buffer** | 30-45 min | JWT opcional · ajustes UI · fix imprevistos |

**Total estimado:** 5h45 com buffer · cabe em 6h.

**Critério de "pronto":** `docker compose up` + `pnpm install` + `pnpm dev` permite rodar tudo. Endpoints respondem corretamente, listagem pagina e filtra, detalhe carrega/edita/faz upload, validações ativas no FE e BE, mensagens de erro claras, rate limit ativo, logs estruturados visíveis.

---

## Referências

- Especificação original do teste: `docs/teste-tecnico.pdf`
- Decisões registradas em commits (mensagens descritivas).
- Arquitetura inspirada em princípios de **Boring Tech on Purpose** — escolher o caminho menos exótico que resolve o problema.
