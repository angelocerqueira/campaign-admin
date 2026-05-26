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
