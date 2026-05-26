import { Link } from 'react-router-dom';
import { Paperclip } from 'lucide-react';
import type { CampaignSummary } from 'shared';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from './StatusBadge';
import { formatDate, formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';

export const CampaignTable = ({ items }: { items: CampaignSummary[] }) => (
  <div className="overflow-hidden rounded-lg border bg-background">
    <Table>
      <TableHeader>
        <TableRow className="bg-muted/30">
          <TableHead className="w-[40%] min-w-[260px]">Campanha</TableHead>
          <TableHead className="w-[12%] min-w-[110px]">Estado</TableHead>
          <TableHead className="w-[24%] min-w-[220px]">Documentos</TableHead>
          <TableHead className="w-[24%] min-w-[180px] text-right">Atualizada</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((c) => (
          <TableRow key={c.id} className="cursor-pointer">
            <TableCell>
              <Link to={`/campanhas/${c.slug}`} className="block">
                <div className="text-[13.5px] font-medium leading-tight">{c.name}</div>
                <div className="mt-0.5 font-mono text-[11.5px] text-muted-foreground">{c.slug}</div>
              </Link>
            </TableCell>
            <TableCell><StatusBadge status={c.status} /></TableCell>
            <TableCell>
              <div className="flex flex-wrap gap-1">
                <FilePill label="Regulamento" attached={c.hasRegulation} />
                <FilePill label="Instruções" attached={c.hasInstructions} />
              </div>
            </TableCell>
            <TableCell className="text-right">
              <div className="text-[12.5px] tabular-nums text-muted-foreground">
                {formatDate(c.updatedAt)} <span className="ml-1.5 text-[11.5px]">{formatRelative(c.updatedAt)}</span>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
);

const FilePill = ({ label, attached }: { label: string; attached: boolean }) => (
  <span className={cn(
    'inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] font-medium',
    attached ? 'bg-muted text-foreground' : 'bg-muted/30 text-muted-foreground'
  )}>
    {attached && <Paperclip className="h-3 w-3" />}
    {label}
  </span>
);
