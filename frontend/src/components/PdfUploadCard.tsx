import { useRef, useState } from 'react';
import { Upload, FileText, ExternalLink, Replace, Trash2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/format';
import { api } from '@/lib/api';

export const PdfUploadCard = ({
  label, fileUrl, updatedAt, isUploading, progress, isRemoving, onUpload, onRemove,
}: {
  label: 'Regulamento' | 'Instruções';
  fileUrl: string | null;
  updatedAt?: string;
  isUploading: boolean;
  progress: number;
  isRemoving: boolean;
  onUpload: (file: File) => void;
  onRemove: () => void;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  const onSelect = (file: File | undefined) => {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      alert('Apenas PDF é aceito');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('Arquivo excede 10 MB');
      return;
    }
    onUpload(file);
  };

  if (isUploading) {
    return (
      <div className="rounded-lg border bg-background p-3">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5 text-[13px] font-medium">
            <FileText className="h-3.5 w-3.5 text-muted-foreground" />
            {label}
          </div>
          <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">enviando…</span>
        </div>
        <div className="rounded-md border bg-muted/20 p-3">
          <div className="mb-2 flex items-baseline justify-between font-mono text-[11.5px]">
            <span className="text-muted-foreground">upload em progresso</span>
            <span className="tabular-nums font-medium text-foreground">{progress}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-foreground transition-[width] duration-200 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      'rounded-lg border bg-background p-3 transition-colors',
      drag && 'border-dashed border-foreground bg-muted/30',
    )}>
      <div className="mb-2.5 flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5 text-[13px] font-medium">
          <FileText className="h-3.5 w-3.5 text-muted-foreground" />
          {label}
        </div>
        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">PDF</span>
      </div>

      {fileUrl ? (
        <div className="flex items-center gap-2.5 rounded-md border bg-muted/30 p-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border bg-background text-destructive">
            <FileText className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium">{fileUrl.split('/').pop()}</div>
            {updatedAt && <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">{formatDate(updatedAt)}</div>}
          </div>
          <div className="flex gap-0.5">
            <a
              href={api.fileUrl(fileUrl)}
              target="_blank"
              rel="noreferrer"
              className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
              title="Abrir"
              aria-label={`Abrir PDF de ${label.toLowerCase()}`}
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              onClick={() => inputRef.current?.click()}
              disabled={isRemoving}
              className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40"
              title="Substituir"
              aria-label={`Substituir PDF de ${label.toLowerCase()}`}
            >
              <Replace className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => {
                if (window.confirm(`Remover o PDF de ${label.toLowerCase()}? Esta ação não pode ser desfeita.`)) {
                  onRemove();
                }
              }}
              disabled={isRemoving}
              className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
              title="Remover"
              aria-label={`Remover PDF de ${label.toLowerCase()}`}
            >
              {isRemoving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      ) : (
        <div
          className={cn(
            'cursor-pointer rounded-md border border-dashed bg-muted/20 py-5 text-center transition-colors hover:border-foreground/50 hover:bg-muted/40',
            drag && 'border-foreground bg-muted/50'
          )}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); onSelect(e.dataTransfer.files[0]); }}
        >
          <Upload className="mx-auto mb-1.5 h-5 w-5 text-muted-foreground" />
          <div className="text-[13px]">Arraste o PDF ou <strong className="font-medium underline">clique para selecionar</strong></div>
          <div className="mt-1 font-mono text-[11px] text-muted-foreground">.pdf · até 10 MB</div>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => onSelect(e.target.files?.[0])}
      />
    </div>
  );
};
