import { Inbox } from 'lucide-react';

export const EmptyState = ({ message, onAction, actionLabel }: {
  message: string; onAction?: () => void; actionLabel?: string;
}) => (
  <div className="flex flex-col items-center justify-center py-16 text-center">
    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground/70">
      <Inbox className="h-5 w-5" />
    </div>
    <p className="text-sm text-muted-foreground">{message}</p>
    {onAction && actionLabel && (
      <button onClick={onAction} className="mt-3 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-accent">
        {actionLabel}
      </button>
    )}
  </div>
);
