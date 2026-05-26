import { useEffect, useMemo, useState } from 'react';
import { Loader2, Check, Plus } from 'lucide-react';
import {
  CAMPAIGN_LIMITS,
  CreateCampaignBodySchema,
  UpdateCampaignBodySchema,
  type CampaignStatus,
  type CampaignSummary,
  type CreateCampaignBody,
  type UpdateCampaignBody,
} from 'shared';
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

type FieldKey = 'name' | 'slug' | 'description';
type FormState = { name: string; slug: string; status: CampaignStatus; description: string };
const EMPTY: FormState = { name: '', slug: '', status: 'DRAFT', description: '' };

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
  const [touched, setTouched] = useState<Record<FieldKey, boolean>>({
    name: false, slug: false, description: false,
  });
  const [submitAttempted, setSubmitAttempted] = useState(false);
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
      setTouched({ name: false, slug: false, description: false });
      setSubmitAttempted(false);
    }
  }, [open, initial, isEdit]);

  const setName = (name: string) => {
    setForm((f) => ({ ...f, name, slug: !isEdit && !slugTouched ? slugify(name) : f.slug }));
  };
  const setSlug = (slug: string) => {
    setSlugTouched(true);
    setForm((f) => ({ ...f, slug }));
  };

  // Centralized validation via shared Zod schemas
  const fieldErrors = useMemo(() => {
    const errs: Record<FieldKey, string | null> = { name: null, slug: null, description: null };

    if (isEdit) {
      // Em edit, descrição é editada na tab própria do detail (single source).
      // Sheet só valida e envia name/slug/status.
      const dirtyBody: Partial<UpdateCampaignBody> = {};
      if (form.name !== initial.name) dirtyBody.name = form.name;
      if (form.slug !== initial.slug) dirtyBody.slug = form.slug;
      const parsed = UpdateCampaignBodySchema.safeParse(dirtyBody);
      if (!parsed.success) {
        const flat = parsed.error.flatten().fieldErrors;
        if (flat.name?.length) errs.name = flat.name[0];
        if (flat.slug?.length) errs.slug = flat.slug[0];
      }
    } else {
      const parsed = CreateCampaignBodySchema.safeParse({
        name: form.name,
        slug: form.slug,
        status: form.status,
        regulationDescription: form.description,
      });
      if (!parsed.success) {
        const flat = parsed.error.flatten().fieldErrors;
        if (flat.name?.length) errs.name = flat.name[0];
        if (flat.slug?.length) errs.slug = flat.slug[0];
        if (flat.regulationDescription?.length) errs.description = flat.regulationDescription[0];
      }
    }
    return errs;
  }, [form, isEdit, initial]);

  const hasErrors = isEdit
    ? !!(fieldErrors.name || fieldErrors.slug)
    : !!(fieldErrors.name || fieldErrors.slug || fieldErrors.description);
  const dirty = isEdit
    ? form.name !== initial.name || form.slug !== initial.slug || form.status !== initial.status
    : form.name !== initial.name || form.slug !== initial.slug || form.status !== initial.status || form.description !== initial.description;
  const isPending = updateMut.isPending || createMut.isPending;
  const canSubmit = !hasErrors && dirty && !isPending && (!isEdit || !!detail);

  const showError = (field: FieldKey) =>
    (touched[field] || submitAttempted) && fieldErrors[field];

  const tryClose = () => {
    if (dirty && !isPending) {
      const ok = window.confirm('Há alterações não salvas. Deseja fechar mesmo assim?');
      if (!ok) return;
    }
    onOpenChange(false);
  };

  const submit = () => {
    setSubmitAttempted(true);
    if (!canSubmit) return;
    if (isEdit && detail) {
      const payload: UpdateCampaignBody = {};
      if (form.name !== detail.name) payload.name = form.name;
      if (form.slug !== detail.slug) payload.slug = form.slug;
      if (form.status !== detail.status) payload.status = form.status;
      // Descrição: única fonte é a tab Descrição do detail
      updateMut.mutate(payload, {
        onSuccess: (updated) => {
          if (updated.slug !== detail.slug) onCreated?.(updated.slug);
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
    <Sheet open={open} onOpenChange={(o) => (o ? onOpenChange(true) : tryClose())}>
      <SheetHeader title={title} description={description} onClose={tryClose} />
      <SheetBody>
        {isEdit && loadingDetail ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-5">
            <Field
              label="Nome"
              required
              hint={`${form.name.length} / ${CAMPAIGN_LIMITS.name.max}`}
              error={showError('name')}
            >
              <Input
                value={form.name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                placeholder="Ex: Black November · Pluri Marcas"
                autoFocus={!isEdit}
              />
            </Field>

            <Field
              label="Slug"
              required
              hint={
                !isEdit && !slugTouched
                  ? 'gerado automaticamente'
                  : `${form.slug.length} / ${CAMPAIGN_LIMITS.slug.max}`
              }
              error={showError('slug')}
            >
              <Input
                value={form.slug}
                onChange={(e) => setSlug(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, slug: true }))}
                placeholder="ex: black-november-pluri-2026"
                className="font-mono text-[12.5px]"
              />
            </Field>

            <Field label="Estado" required>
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

            {!isEdit && (
              <Field
                label="Descrição do regulamento"
                required
                hint={`${form.description.length} / ${CAMPAIGN_LIMITS.description.max}`}
                error={showError('description')}
              >
                <Textarea
                  className="min-h-[180px] resize-y text-[13.5px] leading-relaxed"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  onBlur={() => setTouched((t) => ({ ...t, description: true }))}
                  placeholder="Descreva as regras desta campanha"
                />
              </Field>
            )}

            {!isEdit ? (
              <p className="rounded-md border border-dashed bg-muted/30 px-3 py-2.5 text-[11.5px] text-muted-foreground">
                Anexar PDFs de regulamento e instruções ficará disponível na página de detalhe após a criação.
              </p>
            ) : (
              <p className="rounded-md border border-dashed bg-muted/30 px-3 py-2.5 text-[11.5px] text-muted-foreground">
                Para editar a descrição do regulamento, use a tab <strong className="font-medium text-foreground">Descrição</strong> na página de detalhe.
              </p>
            )}
          </div>
        )}
      </SheetBody>
      <SheetFooter>
        <Button variant="outline" size="sm" onClick={tryClose}>
          Cancelar
        </Button>
        <Button size="sm" onClick={submit} disabled={!dirty || isPending || (!isEdit && hasErrors)}>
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
  label, required, hint, error, children,
}: {
  label: string;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string | null | false;
  children: React.ReactNode;
}) => (
  <section>
    <div className="mb-1.5 flex items-baseline justify-between">
      <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </label>
      {hint && <span className="font-mono text-[11px] text-muted-foreground">{hint}</span>}
    </div>
    {children}
    {error && <p className="mt-1 text-[11px] text-destructive">{error}</p>}
  </section>
);
