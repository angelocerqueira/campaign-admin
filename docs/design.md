# Design · Gestão Administrativa de Campanha

**Projeto:** Matilha · Teste Técnico Full Stack Pleno
**Autor:** Angelo Cerqueira
**Data:** 2026-05-26
**Status:** Referência de implementação
**Protótipo HTML:** `docs/prototipo-design.html`

> Documento único de design (princípios + tokens + componentes). Optei por não criar um DS.md separado dado o escopo de 2 telas — isolar design system faria sentido se o produto fosse consumido por múltiplos times ou crescesse pra N telas. Aqui é over-engineering. Se o produto escalar, as seções [Tokens](#3-tokens-de-design) e [Componentes](#4-componentes) podem ser promovidas pra um doc próprio sem reescrita.

---

## 1. Princípio editorial

> **"Uma solução enxuta, estável e bem explicada vence uma solução grande e frágil."**

Esse princípio do PRD se traduz em design assim:

- **Estética sinaliza maturidade, não criatividade decorativa.** A interface deve parecer ferramenta da indústria (Linear, Notion, Vercel, Cron) — vocabulário que avaliador técnico reconhece imediatamente como "esse profissional já operou ferramentas boas".
- **Código fica em primeiro plano.** Sem accent decorativo, gradientes, ornamento ou tipografia excêntrica. Qualquer milissegundo gasto pelo avaliador interpretando estética é tempo roubado da leitura do código.
- **Padrão > novidade.** Se um padrão da indústria resolve, use o padrão. Inovação em design system é inimiga do escopo.
- **Acessibilidade não-só-cor.** Status com bullet + label, focus rings visíveis, contraste WCAG AA.

---

## 2. Direção estética

**Pegada:** minimalismo funcional (Linear / Notion / Vercel Dashboard).

| Decisão | Escolha | Motivo |
|---|---|---|
| Cor base | Branco + escala zinc (neutral grayscale) | Padrão da indústria SaaS B2B atual · não compete com conteúdo |
| Accent decorativo | **Nenhum** | Cor reservada exclusivamente pra status semântico (verde/âmbar/vermelho/azul) |
| Tipografia | Geist Sans + Geist Mono | Distinta sem ser excêntrica · variável · alinhamento numérico tabular |
| Densidade | Tight (Linear-style) | Operadores escaneiam dados · fadiga visual é o inimigo |
| Border radius | 6-8px | Refinado · não brutalist (0px), não soft (16px+) |
| Sombras | Quase ausentes (`shadow-sm` em hovers raros) | Hierarquia por hairlines + tonalidade |
| Iconografia | Lucide stroke 1.75 | Mesmo set do shadcn/ui · sinaliza familiaridade com ecossistema |
| Dark mode | Fora do escopo do MVP | Foco em um modo bem feito (deixar tokens preparados pra dark via CSS vars) |

---

## 3. Tokens de design

Implementados como **CSS custom properties** no `:root`. Mapeiam 1:1 pra `tailwind.config.ts` no app React final.

### 3.1 Cores

#### Neutros (zinc-ish)

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#ffffff` | Background principal |
| `--bg-subtle` | `#fafafa` | Sidebar, table header, id-tags |
| `--bg-muted` | `#f5f5f5` | Hover de active items, kbd badges |
| `--bg-hover` | `#f4f4f5` | Hover de botões ghost |
| `--fg` | `#09090b` | Texto primário, títulos, primary button |
| `--fg-soft` | `#18181b` | Body text |
| `--fg-muted` | `#52525b` | Texto secundário, table cells |
| `--fg-faint` | `#71717a` | Labels, meta info, icons |
| `--fg-ghost` | `#a1a1aa` | Placeholders, ellipsis |
| `--border` | `#e4e4e7` | Hairlines padrão |
| `--border-soft` | `#ececef` | Divisores internos (row dividers) |
| `--border-strong` | `#d4d4d8` | Dashed borders (dropzone) |

#### Funcionais (semantic)

| Token | Valor | Uso |
|---|---|---|
| `--green` / `--green-bg` / `--green-border` | `#16a34a` · `#f0fdf4` · `#bbf7d0` | Status "Ativa", toast sucesso |
| `--amber` / `--amber-bg` / `--amber-border` | `#d97706` · `#fffbeb` · `#fde68a` | Status "Pausada" |
| `--red` / `--red-bg` / `--red-border` | `#dc2626` · `#fef2f2` · `#fecaca` | Erro, destrutivo, file icon |
| `--blue` | `#2563eb` | Reservado pra info futura (não usado no MVP) |

> **Regra:** cor funcional **só** em feedback semântico. Nunca decorativa. Se aparecer um botão "ação primária", é preto (`--fg`), não azul.

### 3.2 Tipografia

```
Geist Sans   — UI, body, títulos
Geist Mono   — IDs, slugs, datas, badges, kbd, métricas tabulares
```

Carregamento via Google Fonts:
```html
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap" rel="stylesheet">
```

#### Escala

| Uso | Tamanho | Peso | Letter-spacing |
|---|---|---|---|
| Page title | 20px | 600 | -0.015em |
| Detail title | 20px | 600 | -0.015em |
| Section title | 13px | 600 | -0.005em |
| Body / table cell | 13-13.5px | 400-500 | 0 |
| Meta / labels | 12-12.5px | 400-500 | 0 |
| Hint / footer | 11.5-12px | 400 | 0 |
| Mono badges | 10.5-11.5px | 500 | 0 |

#### Features

- `font-feature-settings: 'cv11', 'ss01'` no body (Geist stylistic alternates).
- `font-variant-numeric: tabular-nums` em todos os números (datas, contadores, paginação) — colunas alinham.

### 3.3 Spacing

Escala discreta · evita decisões ad-hoc:

```
4 · 6 · 8 · 10 · 12 · 14 · 16 · 20 · 24 · 28 · 32 · 56 · 64
```

Tailwind equivalentes (`1`, `1.5`, `2`, `2.5`, `3`, `3.5`, `4`, `5`, `6`, `7`, `8`, `14`, `16`).

### 3.4 Border radius

| Token | Valor | Uso |
|---|---|---|
| `sm` | `4px` | Status badges, kbd, mono pills |
| `md` | `5-6px` | Botões, inputs, nav items, icon buttons |
| `lg` | `8px` | Cards, table wrapper, state cards, editor |
| `full` | `50%` | Status dots, avatar, success/error icons |

### 3.5 Transitions

Curtas e funcionais (sem easing complexo):
- Hover de cor/background: `0.08s`
- Hover de border: `0.08s-0.1s`
- Foco com `box-shadow` ring: `0.08s-0.15s`

### 3.6 Focus ring

```css
box-shadow: 0 0 0 3px rgba(24,24,27,0.04);
border-color: var(--fg-ghost);
```

Soft ring + border darker. Acessível (WCAG 2.4.7) sem virar dramático.

---

## 4. Componentes

### 4.1 Layout shell

```
┌─────────────┬─────────────────────────────────────────┐
│             │  Topbar  (sticky)                       │
│  Sidebar    ├─────────────────────────────────────────┤
│  240px      │                                         │
│             │  Page content  (max-width 1280px)       │
│             │  padding: 28px 28px 64px                │
│             │                                         │
└─────────────┴─────────────────────────────────────────┘
```

- **Sidebar 240px** colapsa abaixo de 900px de viewport (menu hamburger fica fora do escopo MVP — anota dívida técnica).
- **Topbar sticky** com crumb à esquerda, ações secundárias à direita (busca `⌘K`, "Visualizar").
- **Page content** com padding generoso · max-width 1280 evita stretch em monitores grandes.

### 4.2 Sidebar

- Workspace header (mark 22px + nome + chevron) — placeholder pra workspace switcher futuro.
- Nav groups com title `font-size: 11px · weight 500 · color: fg-faint`.
- Nav item: padding `5px 8px`, gap `8px`, hover `bg-hover`, active `bg-muted + weight 500`.
- Count badge à direita (mono · tnum).
- Foot: avatar + email (placeholder de identity).

### 4.3 Filter button

Padrão Linear/Notion: filtros como **botões com dropdown**, não pills always-visible.

```
[ Filter icon ] Status (2)  ⌄
```

- Quando aplicado: `border-color: border-strong` + badge mostrando qtde ativa.
- Quando vazio: `color: fg-muted`, sem badge.

**Por quê:** escala pra N filtros sem poluir a toolbar. Em MVP só temos Status + Período + Sort, mas o padrão preserva crescimento.

### 4.4 Status badge

```
●  Ativa       (verde)
○  Rascunho    (zinc)
●  Pausada     (âmbar)
○  Arquivada   (ghost)
```

- Estrutura: `dot` (6×6 round currentColor) + label.
- Background tonal sutil + border com mesma matiz.
- **Acessibilidade:** label sempre presente · cor não é o único sinal.

### 4.5 Table editorial

| Coluna | Conteúdo | Tratamento |
|---|---|---|
| Campanha | Nome (serif weight 500) + slug (mono 11.5px faint) | `letter-spacing: -0.005em` no nome |
| Estado | Status badge | center |
| Documentos | 2 pills "Regulamento / Instruções" | attached vs empty |
| Atualizada | data tabular + relativo (`há 2 h`) | right-aligned |

- Header: `bg-subtle`, `font-size: 12px`, sortable com chevron `up-down`.
- Row: hairline divider, hover `bg-subtle`, cursor pointer.
- Sem zebra · sem checkboxes (bulk action fora do escopo MVP).

### 4.6 Pagination

```
1–7 de 47        [←] [1] [2] [3] … [7] [→]
```

- Info à esquerda · `font-variant-numeric: tabular-nums`.
- Botões com `min-width: 28px`, `height: 28px`, current state filled (`bg: fg`).
- Disabled: opacity 0.4 · cursor not-allowed.

### 4.7 Editor (textarea)

- `min-height: 240px`, resize vertical.
- Foot com counter mono (`<strong>587</strong> / 3000`) + hint sobre markdown leve.
- Estado warn: counter vira `--red` quando passa do limite. Cliente bloqueia submit antes do server.

### 4.8 Upload card

Dois estados:

**A · Vazio (dropzone)**
```
┌──────────────────────────────────┐
│  [icon ↑]                        │
│  Arraste o PDF aqui              │
│  ou clique para selecionar       │
│  .pdf · até 10 MB                │
└──────────────────────────────────┘
```

- Border `1px dashed border-strong`.
- Drag-over: `border-color: fg`, `border-style: dashed`, `bg-subtle`.

**B · Com arquivo (file-attached)**
```
┌──────────────────────────────────────┐
│  [📄]  regulamento-black-nov.pdf     │
│        1.2 MB · 26 mai, 14:32        │
│                       [↗] [⇄] [🗑]   │
└──────────────────────────────────────┘
```

- Ações ícone-only: **abrir** (open external) · **substituir** (replace) · **remover** (destrutivo).
- Destructive hover: `color: red`, `bg: red-bg`.

> **Substituir** é a operação primária por design — o teste exige substituição de PDFs sem deletar/recriar o record. Botão "Remover" presente mas secundário (não destrói a campanha · apenas desanexa o arquivo).

### 4.9 Toast / Error / Empty / Loading

| Estado | Padrão visual | Tom |
|---|---|---|
| Loading | Skeleton com shimmer 1.4s · 3 linhas (s1 70% · s2 90% · s3 50%) | Neutro |
| Sucesso | Toast inline · ícone ✓ moss + título + timestamp | Discreto |
| Erro | Inline error · ícone ! red + title + detail italic | Inline na zona afetada (não modal) |
| Vazio | Inbox icon + texto + CTA "Limpar filtros" | Convidativo, não punitivo |

**Princípios:**
- **Sucesso é silencioso.** Toast de 2-3s, sem som, sem confetti.
- **Erro é específico.** Sempre diz **o quê** falhou + **por quê** + sugestão de correção quando aplicável.
- **Loading não bloqueia.** Skeleton no escopo da view, não overlay full-screen.
- **Vazio educa.** Distinguir "nenhum resultado pros filtros" (volte e ajuste) de "nenhuma campanha existe ainda" (crie a primeira).

### 4.10 Botões

| Variante | Bg | Border | Color | Uso |
|---|---|---|---|---|
| `btn-primary` | `--fg` (preto) | `--fg` | `--bg` | Salvar, criar |
| `btn` (default) | `--bg` | `--border` | `--fg` | Descartar, ações secundárias |
| `btn-ghost` | transparent | transparent | `--fg-muted` | Topbar, links de ação |
| `icon-btn` | transparent | transparent | `--fg-faint` | Ações em listas/cards |
| `icon-btn.destructive` | — | hover red | hover red | Remover, deletar |

**Tamanhos:** `default` (6×12 · 13px) · `sm` (4×9 · 12px) · `xs` (3×7 · 11px).

### 4.11 Iconografia

- **Lib:** Lucide stroke 1.75 (compatível com shadcn/ui default).
- **Implementação no protótipo:** SVG sprite inline (`<symbol>` + `<use>`) — zero JS lib.
- **No app React:** `import { Megaphone, FileText, ... } from 'lucide-react'`.
- **Tamanhos:** `icon` (16px) · `icon-sm` (14px) · `icon-xs` (12px).

---

## 5. Acessibilidade

| Critério | Como |
|---|---|
| Contraste texto | Mínimo WCAG AA · combinação `--fg-muted` sobre `--bg` = 7.5:1 |
| Status não-só-cor | Sempre cor + bullet + label textual |
| Focus visível | Ring com `box-shadow: 0 0 0 3px rgba(24,24,27,0.04)` + border darker |
| Teclado | Todos os controles tabuláveis · sem trap |
| Aria labels | Icon-only buttons têm `title` (protótipo) → `aria-label` no React |
| Skip link | Adicionar no app final (fora do protótipo) |

---

## 6. Mapeamento pro shadcn/ui

Cada componente do protótipo mapeia 1:1 (ou quase) pra um componente shadcn/ui no app React:

| Protótipo | shadcn/ui |
|---|---|
| `.btn`, `.btn-primary`, `.btn-ghost` | `<Button variant="default \| ghost \| outline">` |
| `.search input` | `<Input>` + ícone via `<div>` wrapper |
| `.filter-btn` | `<Button variant="outline">` + `<Popover>` ou `<DropdownMenu>` |
| `.status` | `<Badge variant="...">` com variantes custom |
| `.tbl` | `<Table>` + `<TableHeader>` + `<TableRow>` + `<TableCell>` |
| `.pag-btn` | `<Button variant="outline" size="icon">` + `<Pagination>` |
| `.editor` | `<Textarea>` |
| `.upload-card` (dropzone) | custom + `react-dropzone` (ou native FormData) |
| `.toast` | `<Toast>` via `sonner` ou shadcn `useToast` |
| `.error-inline` | `<Alert variant="destructive">` |
| `.empty-state` | composição custom (sem componente shadcn dedicado) |
| `.skel` | `<Skeleton>` |

**Iconografia:** `lucide-react` direto.

**Tema:** porting dos tokens de `:root` pra `tailwind.config.ts`:

```ts
theme: {
  extend: {
    colors: {
      // Neutrals
      background: 'var(--bg)',
      foreground: 'var(--fg)',
      muted: { DEFAULT: 'var(--bg-muted)', foreground: 'var(--fg-muted)' },
      border: 'var(--border)',
      // ...
      // Semantics
      success: { DEFAULT: 'var(--green)', bg: 'var(--green-bg)', border: 'var(--green-border)' },
      warning: { DEFAULT: 'var(--amber)', bg: 'var(--amber-bg)', border: 'var(--amber-border)' },
      destructive: { DEFAULT: 'var(--red)', bg: 'var(--red-bg)', border: 'var(--red-border)' },
    },
    fontFamily: {
      sans: ['Geist', 'system-ui', 'sans-serif'],
      mono: ['Geist Mono', 'ui-monospace', 'monospace'],
    },
    borderRadius: {
      sm: '4px',
      md: '6px',
      lg: '8px',
    },
  },
},
```

---

## 7. Anti-patterns evitados

| Tentação | Por que evitar |
|---|---|
| Purple/violet gradient accent | Cliché de SaaS template · sinaliza "AI slop" |
| Cards floating com `shadow-xl` | Excesso de hierarquia · cansa visualmente · ferramenta operacional não precisa "pop" |
| Status como ícone só (sem label) | Falha acessibilidade · força avaliador a memorizar mapping |
| Skeleton retangular cinza claro | Padrão genérico · usar shimmer com bg tonal próprio da paleta |
| Loading overlay full-screen | Bloqueia interação · skeleton localizado é superior |
| "Carregando..." em texto puro | Não comunica progresso · usar skeleton ou spinner contextual |
| Confirm dialog pra ação trivial | Atrito desnecessário · undo é melhor que confirm |
| Iconografia mista (Heroicons + Tabler + ...) | Sinaliza falta de cuidado · escolher uma lib e ficar |
| Cor decorativa só pra "ter cor" | Compete com semântica · neutro + funcional > paleta cheia |
| Animações de entrance complexas | Performance + atrito · transição de cor/bg é suficiente |

---

## 8. Referência do protótipo

- **Arquivo:** `docs/prototipo-design.html` (self-contained · abre direto no browser)
- **Tem dentro:** 2 telas (listagem + detalhe) · 4 estados (loading/success/error/empty) · notas de decisão embutidas
- **Como usar na implementação React:** ler tokens daqui (seção [3](#3-tokens-de-design)) · mapear componentes via tabela da seção [6](#6-mapeamento-pro-shadcnui) · estados visuais como referência pixel-aproximada (não pixel-perfect — a stack shadcn já garante consistência interna)

---

## 9. Decisões registradas (para o avaliador)

Por que estética "pouco autoral" foi escolha consciente:

1. **Princípio do PRD** ("enxuta vence") aplica também ao design.
2. **Avaliador é dev**, não designer. Estética distinta compete com o código pela atenção.
3. **Vocabulário familiar reduz fricção cognitiva** — Linear/Notion-like sinaliza "este profissional já operou ferramentas boas" em <1s.
4. **Manutenibilidade.** Componentes shadcn padrão são facilmente extensíveis · estética customizada (editorial paper, CRT, brutalist) exigiria explicar/documentar cada decisão.
5. **Time-to-implement.** Protótipo Linear-like → shadcn React em 2-3h. Protótipo brutalist customizado seria 6-8h só de polimento.

> Em produto real com identidade de marca, faria escolhas mais distintivas. Em teste técnico, **disciplina > expressão**.

---

## 10. O que ficou de fora (dívida técnica documentada)

Decisões consciente de **não fazer** no MVP, listadas pra honestidade com o avaliador:

- **Dark mode** — tokens estão preparados em CSS vars, mas variantes não implementadas.
- **Responsive mobile completo** — funcional até 720px, abaixo perde topbar e sidebar.
- **Animações de entrance** — apenas transições funcionais (color/bg/border).
- **Skeleton específico por componente** — usa 3-linha genérico em vez de skeletons que espelham o layout real.
- **Toast queue/manager** — só visual estático no protótipo.
- **Empty state ilustrado** — usa ícone Lucide, não ilustração custom.
- **Workspace switcher / multi-tenancy** — sidebar tem afford visual (chevron), comportamento fora do escopo.

Se houver tempo extra após core flow, primeiro alvo seria **dark mode** (50% do trabalho já feito via tokens).
