import { useState } from 'react';
import { Search, Filter, ChevronDown } from 'lucide-react';
import type { CampaignStatus } from 'shared';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS: { value: CampaignStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Ativa' },
  { value: 'DRAFT', label: 'Rascunho' },
  { value: 'PAUSED', label: 'Pausada' },
  { value: 'ARCHIVED', label: 'Arquivada' },
];

export const CampaignFilters = ({
  search, onSearch, statuses, onStatusesChange,
}: {
  search: string;
  onSearch: (s: string) => void;
  statuses: CampaignStatus[];
  onStatusesChange: (s: CampaignStatus[]) => void;
}) => {
  const [open, setOpen] = useState(false);
  const toggle = (s: CampaignStatus) => {
    onStatusesChange(statuses.includes(s) ? statuses.filter((x) => x !== s) : [...statuses, s]);
  };

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <div className="relative w-full max-w-xs">
        <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-8 text-sm"
          placeholder="Buscar por nome, slug ou id"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />
      </div>

      <div className="relative">
        <button
          onClick={() => setOpen((o) => !o)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm font-medium',
            statuses.length > 0 ? 'bg-muted/40 text-foreground' : 'text-muted-foreground hover:bg-accent'
          )}
        >
          <Filter className="h-3.5 w-3.5" />
          Status
          {statuses.length > 0 && (
            <span className="rounded bg-foreground px-1 py-0.5 font-mono text-[10px] text-background">{statuses.length}</span>
          )}
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
        {open && (
          <div className="absolute left-0 top-full z-20 mt-1 w-44 rounded-md border bg-background p-1 shadow-md">
            {STATUS_OPTIONS.map((opt) => (
              <label key={opt.value} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent">
                <input
                  type="checkbox"
                  checked={statuses.includes(opt.value)}
                  onChange={() => toggle(opt.value)}
                  className="h-3.5 w-3.5"
                />
                {opt.label}
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
