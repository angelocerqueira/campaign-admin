import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2 } from 'lucide-react';
import type { CampaignStatus } from 'shared';
import { StatusBadge } from './StatusBadge';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS: { value: CampaignStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Ativa' },
  { value: 'DRAFT', label: 'Rascunho' },
  { value: 'PAUSED', label: 'Pausada' },
  { value: 'ARCHIVED', label: 'Arquivada' },
];

export const StatusPicker = ({
  value, onChange, isPending,
}: {
  value: CampaignStatus;
  onChange: (s: CampaignStatus) => void;
  isPending: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        onClick={() => setOpen((o) => !o)}
        disabled={isPending}
        className="inline-flex items-center gap-1 rounded-md transition-opacity hover:opacity-80 disabled:opacity-60"
      >
        <StatusBadge status={value} />
        {isPending ? (
          <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
        ) : (
          <ChevronDown className="h-3 w-3 text-muted-foreground" />
        )}
      </button>
      {open && (
        <div className="absolute left-0 top-full z-20 mt-1.5 w-44 rounded-md border bg-background p-1 shadow-md">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => {
                setOpen(false);
                if (opt.value !== value) onChange(opt.value);
              }}
              className={cn(
                'flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent',
                opt.value === value && 'bg-muted/50',
              )}
            >
              <StatusBadge status={opt.value} />
              {opt.value === value && <Check className="h-3.5 w-3.5 text-foreground" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
