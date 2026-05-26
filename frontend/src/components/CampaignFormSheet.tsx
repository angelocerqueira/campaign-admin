import { useEffect, useMemo, useState } from 'react';
import { Loader2, Check, Plus } from 'lucide-react';
import type { CampaignStatus, CampaignSummary, CreateCampaignBody, UpdateCampaignBody } from 'shared';
import { Sheet, SheetHeader, SheetBody, SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { StatusBadge } from './StatusBadge';
import { useCampaign } from '@/hooks/useCampaign';
import { useUpdateCampaign } from '@/hooks/useUpdateCampaign';
import { useCreateCampaign } from '@/hooks/useCreateCampaign';
import { slugify } from '@/lib/format';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS: { value: CampaignStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Ativa' },
  { value: 'DRAFT', label: 'Rascunho' },
  { value: 'PAUSED', label: 'Pausada' },
  { value: 'ARCHIVED', label: 'Arquivada' },
];

const NAME_MIN = 3;
const NAME_MAX = 160;
const SLUG_MIN = 3;
const SLUG_MAX = 80;
const DESC_MAX = 3000;
const SLUG_RE = /^[a-z0-9-]+$/;

interface FormState {
  name: string;
  slug: string;
  status: CampaignStatus;
  description: string;
}

const EMPTY: FormState = {
  name: '',
  slug: '',
  status: 'DRAFT',
  description: '',
};

type Mode =
  | { kind: 'create' }
  | { kind: 'edit'; campaign: CampaignSummary };

export const CampaignFormSheet = ({
  mode, open, onOpenChange, onCreated,
}: {
  mode: Mode | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated?: (slug: string) => void;
}) => {
  const isEdit = mode?.kind === 'edit';
  const editSlug = isEdit ? mode.campaign.slug : undefined;

  const { data: detail, isLoading: loadingDetail } = useCampaign(
    open && isEdit ? editSlug : undefined,
  );
  const updateMut = useUpdateCampaign(detail?.id, detail?.slug);
  const createMut = useCreateCampaign((c) => {
    onCreated?.(c.slug);
    onOpenChange(false);
  });

  const [form, setForm] = useState<FormState>(EMPTY);
  const [slugTouched, setSlugTouched] = useState(false);

  const initial: FormState = useMemo(() => {
    if (isEdit && detail) {
      return {
        name: detail.name,
        slug: detail.slug,
        status: detail.status,
        description: detail.regulationDescription,
      };
    }
    return EMPTY;
  }, [isEdit, detail]);

  useEffect(() => {
    if (open) {
      setForm(initial);
      setSlugTouched(isEdit);
    }
  }, [open, initial, isEdit]);

  // Auto-slug from name (create mode, while slug not manually edited)
  const setName = (name: string) => {
    setForm((f) => ({
      ...f,
      name,
      slug: !isEdit && !slugTouched ? slugify(name) : f.slug,
    }));
  };
  const setSlug = (slug: string) => {
    setSlugTouched(true);
    setForm((f) => ({ ...f, slug }));
  };

  // Validation
  const nameErr =
    form.name.length === 0 ? 'obrigatório'
    : form.name.length < NAME_MIN ? `mínimo ${NAME_MIN} caracteres`
    : form.name.length > NAME_MAX ? `máximo ${NAME_MAX} caracteres`
    : null;
  const slugErr =
    form.slug.length === 0 ? 'obrigatório'
    : form.slug.length < SLUG_MIN ? `mínimo ${SLUG_MIN} caracteres`
    : form.slug.length > SLUG_MAX ? `máximo ${SLUG_MAX} caracteres`
    : !SLUG_RE.test(form.slug) ? 'apenas a-z, 0-9 e hífen'
    : form.slug.startsWith('-') || form.slug.endsWith('-') ? 'não pode iniciar/terminar com hífen'
    : null;
  const descErr =
    form.description.trim().length === 0 ? 'obrigatório'
    : form.description.length > DESC_MAX ? `máximo ${DESC_MAX} caracteres`
    : null;

  const hasErrors = !!(nameErr || slugErr || descErr);
  const dirty =
    form.name !== initial.name ||
    form.slug !== initial.slug ||
    form.status !== initial.status ||
    form.description !== initial.description;
  const isPending = updateMut.isPending || createMut.isPending;
  const canSubmit = !hasErrors && dirty && !isPending && (!isEdit || !!detail);

  const submit = () => {
    if (!canSubmit) return;
    if (isEdit && detail) {
      const payload: UpdateCampaignBody = {};
      if (form.name !== detail.name) payload.name = form.name;
      if (form.slug !== detail.slug) payload.slug = form.slug;
      if (form.status !== detail.status) payload.status = form.status;
      if (form.description !== detail.regulationDescription) payload.regulationDescription = form.description;
      updateMut.mutate(payload, {
        onSuccess: (updated) => {
          if (updated.slug !== detail.slug) onCreated?.(updated.slug); // routes to new slug
          onOpenChange(false);
        },
      });
    } else {
      const payload: CreateCampaignBody = {
        name: form.name,
        slug: form.slug,
        status: form.status,
        regulationDescription: form.description,
      };
      createMut.mutate(payload);
    }
  };

  const title = isEdit ? 'Editar metadados' : 'Nova campanha';
  const description = isEdit
    ? mode.campaign.name
    : 'Preencha os dados base. Anexos de PDF ficam disponíveis após criar.';

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetHeader title={title} description={description} onClose={() => onOpenChange(false)} />
      <SheetBody>
        {isEdit && loadingDetail ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-5">
            <Field label="Nome" hint={`${form.name.length} / ${NAME_MAX}`} error={nameErr}>
              <Input
                value={form.name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Black November · Pluri Marcas"
                autoFocus={!isEdit}
              />
            </Field>

            <Field
              label="Slug"
              hint={!isEdit && !slugTouched ? 'gerado automaticamente' : `${form.slug.length} / ${SLUG_MAX}`}
              error={slugErr}
            >
              <Input
                value={form.slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="ex: black-november-pluri-2026"
                className="font-mono text-[12.5px]"
              />
            </Field>

            <Field label="Estado">
              <div className="grid grid-cols-2 gap-1.5">
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, status: opt.value }))}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left text-[13px] transition-colors',
                      form.status === opt.value ? 'border-foreground bg-muted/50' : 'hover:bg-accent',
                    )}
                  >
                    <StatusBadge status={opt.value} />
                    {form.status === opt.value && <Check className="h-3.5 w-3.5 text-foreground" />}
                  </button>
                ))}
              </div>
            </Field>

            <Field
              label="Descrição do regulamento"
              hint={`${form.description.length} / ${DESC_MAX}`}
              error={descErr}
            >
              <Textarea
                className="min-h-[180px] resize-y text-[13.5px] leading-relaxed"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Descreva as regras desta campanha"
              />
            </Field>

            {!isEdit && (
              <p className="rounded-md border border-dashed bg-muted/30 px-3 py-2.5 text-[11.5px] text-muted-foreground">
                Anexar PDFs de regulamento e instruções ficará disponível na página de detalhe após a criação.
              </p>
            )}
          </div>
        )}
      </SheetBody>
      <SheetFooter>
        <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
          Cancelar
        </Button>
        <Button size="sm" onClick={submit} disabled={!canSubmit}>
          {isPending ? (
            <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Salvando…</>
          ) : isEdit ? (
            <><Check className="mr-1.5 h-3.5 w-3.5" /> Salvar alterações</>
          ) : (
            <><Plus className="mr-1.5 h-3.5 w-3.5" /> Criar campanha</>
          )}
        </Button>
      </SheetFooter>
    </Sheet>
  );
};

const Field = ({
  label, hint, error, children,
}: {
  label: string;
  hint?: React.ReactNode;
  error?: string | null;
  children: React.ReactNode;
}) => (
  <section>
    <div className="mb-1.5 flex items-baseline justify-between">
      <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </label>
      {hint && (
        <span className={cn('font-mono text-[11px] text-muted-foreground')}>{hint}</span>
      )}
    </div>
    {children}
    {error && (
      <p className="mt-1 text-[11px] text-destructive">{error}</p>
    )}
  </section>
);
