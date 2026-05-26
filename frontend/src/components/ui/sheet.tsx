import { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Sheet = ({
  open, onOpenChange, children, side = 'right',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  side?: 'right' | 'left';
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onOpenChange]);

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-40 bg-foreground/20 backdrop-blur-[2px] transition-opacity duration-200',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={() => onOpenChange(false)}
      />
      <aside
        className={cn(
          'fixed inset-y-0 z-50 flex w-full max-w-md flex-col border-l bg-background shadow-2xl transition-transform duration-200 ease-out',
          side === 'right' ? 'right-0' : 'left-0 border-l-0 border-r',
          open ? 'translate-x-0' : side === 'right' ? 'translate-x-full' : '-translate-x-full',
        )}
        role="dialog"
        aria-modal="true"
      >
        {children}
      </aside>
    </>
  );
};

export const SheetHeader = ({
  title, description, onClose,
}: { title: string; description?: string; onClose: () => void }) => (
  <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
    <div className="min-w-0">
      <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
      {description && <p className="mt-0.5 truncate text-xs text-muted-foreground">{description}</p>}
    </div>
    <button
      onClick={onClose}
      className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
      aria-label="Fechar"
    >
      <X className="h-4 w-4" />
    </button>
  </div>
);

export const SheetBody = ({ children }: { children: React.ReactNode }) => (
  <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
);

export const SheetFooter = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center justify-end gap-2 border-t bg-muted/30 px-5 py-3">{children}</div>
);
