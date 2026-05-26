import { Link, useNavigate } from 'react-router-dom';
import { Paperclip, Pencil, ArrowUpRight } from 'lucide-react';
import type { CampaignSummary } from 'shared';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from './StatusBadge';
import { formatDate, formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';

interface Props {
  items: CampaignSummary[];
  onQuickEdit: (item: CampaignSummary) => void;
}

export const CampaignTable = (props: Props) => (
  <>
    <DesktopTable {...props} />
    <MobileCards {...props} />
  </>
);

const DesktopTable = ({ items, onQuickEdit }: Props) => {
  const navigate = useNavigate();
  return (
    <div className="hidden overflow-hidden rounded-lg border bg-background md:block">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30">
            <TableHead className="w-[36%] min-w-[260px]">Campanha</TableHead>
            <TableHead className="w-[12%] min-w-[110px]">Estado</TableHead>
            <TableHead className="w-[22%] min-w-[220px]">Documentos</TableHead>
            <TableHead className="w-[20%] min-w-[180px] text-right">Atualizada</TableHead>
            <TableHead className="w-[10%] min-w-[80px] text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((c) => (
            <TableRow
              key={c.id}
              className="group cursor-pointer"
              onClick={() => navigate(`/campanhas/${c.slug}`)}
            >
              <TableCell>
                <Link
                  to={`/campanhas/${c.slug}`}
                  onClick={(e) => e.stopPropagation()}
                  className="block hover:[&_.row-name]:underline"
                >
                  <div className="row-name text-[13.5px] font-medium leading-tight underline-offset-2">{c.name}</div>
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
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-0.5 opacity-50 transition-opacity group-hover:opacity-100">
                  <button
                    onClick={(e) => { e.stopPropagation(); onQuickEdit(c); }}
                    title="Edição rápida"
                    className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <Link
                    to={`/campanhas/${c.slug}`}
                    onClick={(e) => e.stopPropagation()}
                    title="Abrir detalhe"
                    className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

const MobileCards = ({ items, onQuickEdit }: Props) => {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col gap-2 md:hidden">
      {items.map((c) => (
        <div
          key={c.id}
          role="button"
          tabIndex={0}
          onClick={() => navigate(`/campanhas/${c.slug}`)}
          onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/campanhas/${c.slug}`); }}
          className="cursor-pointer rounded-lg border bg-background p-3 active:bg-muted/30"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-medium leading-tight">{c.name}</div>
              <div className="mt-0.5 truncate font-mono text-[11.5px] text-muted-foreground">{c.slug}</div>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); onQuickEdit(c); }}
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="Edição rápida"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <StatusBadge status={c.status} />
            <div className="text-[11.5px] tabular-nums text-muted-foreground">
              {formatRelative(c.updatedAt)}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap gap-1">
            <FilePill label="Regulamento" attached={c.hasRegulation} />
            <FilePill label="Instruções" attached={c.hasInstructions} />
          </div>
        </div>
      ))}
    </div>
  );
};

const FilePill = ({ label, attached }: { label: string; attached: boolean }) => (
  <span className={cn(
    'inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] font-medium',
    attached ? 'bg-muted text-foreground' : 'bg-muted/30 text-muted-foreground'
  )}>
    {attached && <Paperclip className="h-3 w-3" />}
    {label}
  </span>
);
