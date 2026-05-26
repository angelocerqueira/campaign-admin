import { AlertCircle, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ErrorStateProps {
  message: string;
  title?: string;
  onRetry?: () => void;
  backLink?: { to: string; label: string };
}

export const ErrorState = ({ message, title = 'Ocorreu um erro', onRetry, backLink }: ErrorStateProps) => (
  <div className="flex items-start gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-3">
    <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-destructive" />
    <div className="flex-1">
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{message}</p>
      {backLink && (
        <Link
          to={backLink.to}
          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-foreground underline underline-offset-2 hover:no-underline"
        >
          <ArrowLeft className="h-3 w-3" />
          {backLink.label}
        </Link>
      )}
    </div>
    {onRetry && (
      <button onClick={onRetry} className="rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-accent">
        Tentar novamente
      </button>
    )}
  </div>
);
