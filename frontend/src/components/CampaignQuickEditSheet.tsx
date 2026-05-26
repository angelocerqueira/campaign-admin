import { useEffect, useState } from 'react';
import { Loader2, Check } from 'lucide-react';
import type { CampaignStatus, CampaignSummary } from 'shared';
import { Sheet, SheetHeader, SheetBody, SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { StatusBadge } from './StatusBadge';
import { useCampaign } from '@/hooks/useCampaign';
import { useUpdateCampaign } from '@/hooks/useUpdateCampaign';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS: { value: CampaignStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Ativa' },
  { value: 'DRAFT', label: 'Rascunho' },
  { value: 'PAUSED', label: 'Pausada' },
  { value: 'ARCHIVED', label: 'Arquivada' },
];

const MAX_LEN = 3000;

export const CampaignQuickEditSheet = ({
  campaign, open, onOpenChange,
}: {
  campaign: CampaignSummary | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) => {
  const { data: detail, isLoading } = useCampaign(open ? campaign?.slug : undefined);
  const updateMut = useUpdateCampaign(detail?.id, detail?.slug);

  const [status, setStatus] = useState<CampaignStatus | null>(null);
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (detail) {
      setStatus(detail.status);
      setDescription(detail.regulationDescription);
    }
  }, [detail]);

  const tooLong = description.length > MAX_LEN;
  const empty = description.trim().length === 0;
  const dirty = detail
    ? status !== detail.status || description !== detail.regulationDescription
    : false;

  const onSave = () => {
    if (!detail || !status) return;
    const payload: { status?: CampaignStatus; regulationDescription?: string } = {};
    if (status !== detail.status) payload.status = status;
    if (description !== detail.regulationDescription) payload.regulationDescription = description;
    updateMut.mutate(payload, {
      onSuccess: () => onOpenChange(false),
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetHeader
        title="Edição rápida"
        description={campaign?.name}
        onClose={() => onOpenChange(false)}
      />
      <SheetBody>
        {isLoading || !detail ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-5">
            <section>
              <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Estado
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setStatus(opt.value)}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left text-[13px] transition-colors',
                      status === opt.value
                        ? 'border-foreground bg-muted/50'
                        : 'hover:bg-accent',
                    )}
                  >
                    <StatusBadge status={opt.value} />
                    {status === opt.value && <Check className="h-3.5 w-3.5 text-foreground" />}
                  </button>
                ))}
              </div>
            </section>

            <section>
              <div className="mb-2 flex items-baseline justify-between">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Descrição do regulamento
                </label>
                <span className={cn('font-mono text-[11px]', tooLong ? 'text-destructive' : 'text-muted-foreground')}>
                  {description.length} / {MAX_LEN}
                </span>
              </div>
              <Textarea
                className="min-h-[200px] resize-y text-[13.5px] leading-relaxed"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </section>

            <section className="rounded-md border bg-muted/30 px-3 py-2.5 text-[11.5px] text-muted-foreground">
              <div className="font-mono">
                <span className="text-muted-foreground/60">slug</span>{' '}
                <span className="text-foreground">{detail.slug}</span>
              </div>
              <div className="mt-0.5 text-muted-foreground/70">
                Para editar nome, anexar/remover PDFs e ver histórico completo, abra a página de detalhe.
              </div>
            </section>
          </div>
        )}
      </SheetBody>
      <SheetFooter>
        <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
          Cancelar
        </Button>
        <Button
          size="sm"
          onClick={onSave}
          disabled={!dirty || empty || tooLong || updateMut.isPending}
        >
          {updateMut.isPending ? (
            <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Salvando…</>
          ) : (
            <><Check className="mr-1.5 h-3.5 w-3.5" /> Salvar alterações</>
          )}
        </Button>
      </SheetFooter>
    </Sheet>
  );
};
