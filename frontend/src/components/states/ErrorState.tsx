import { AlertCircle } from 'lucide-react';

export const ErrorState = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div className="flex items-start gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-3">
    <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-destructive" />
    <div className="flex-1">
      <p className="text-sm font-medium">Ocorreu um erro</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{message}</p>
    </div>
    {onRetry && (
      <button onClick={onRetry} className="rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-accent">
        Tentar novamente
      </button>
    )}
  </div>
);
