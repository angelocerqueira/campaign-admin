import { ArrowLeft, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Pagination = ({
  page, totalPages, total, pageSize, onChange,
}: { page: number; totalPages: number; total: number; pageSize: number; onChange: (p: number) => void }) => {
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const pages = pageNumbers(page, totalPages);

  return (
    <div className="mt-3 flex items-center justify-between text-[12.5px] text-muted-foreground">
      <div className="tabular-nums">
        <strong className="font-semibold text-foreground">{start}–{end}</strong> de <strong className="font-semibold text-foreground">{total}</strong>
      </div>
      <div className="flex items-center gap-1">
        <PageBtn disabled={page === 1} onClick={() => onChange(page - 1)}><ArrowLeft className="h-3.5 w-3.5" /></PageBtn>
        {pages.map((p, i) =>
          p === '…' ? <span key={i} className="px-1 text-muted-foreground/50">…</span>
          : <PageBtn key={i} active={p === page} onClick={() => onChange(p as number)}>{p}</PageBtn>
        )}
        <PageBtn disabled={page === totalPages} onClick={() => onChange(page + 1)}><ArrowRight className="h-3.5 w-3.5" /></PageBtn>
      </div>
    </div>
  );
};

const PageBtn = ({ children, active, disabled, onClick }: {
  children: React.ReactNode; active?: boolean; disabled?: boolean; onClick?: () => void;
}) => (
  <button
    disabled={disabled}
    onClick={onClick}
    className={cn(
      'inline-flex h-7 min-w-[28px] items-center justify-center rounded-md border px-1.5 text-xs font-medium tabular-nums',
      active ? 'border-foreground bg-foreground text-background' : 'hover:bg-accent',
      disabled && 'opacity-40'
    )}
  >
    {children}
  </button>
);

const pageNumbers = (current: number, total: number): (number | '…')[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, 4, '…', total];
  if (current >= total - 2) return [1, '…', total - 3, total - 2, total - 1, total];
  return [1, '…', current - 1, current, current + 1, '…', total];
};
