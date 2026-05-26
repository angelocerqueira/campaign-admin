import { useState, useEffect } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { CAMPAIGN_LIMITS } from 'shared';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const { min: MIN_LEN, max: MAX_LEN } = CAMPAIGN_LIMITS.description;

export const DescriptionEditor = ({
  initialValue, onSave, isSaving, serverError,
}: {
  initialValue: string;
  onSave: (v: string) => void;
  isSaving: boolean;
  serverError?: string | null;
}) => {
  const [value, setValue] = useState(initialValue);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    setValue(initialValue);
    setTouched(false);
  }, [initialValue]);

  const len = value.length;
  const tooShort = len < MIN_LEN;
  const tooLong = len > MAX_LEN;
  const empty = value.trim().length === 0;
  const dirty = value !== initialValue;

  const localError = touched && dirty
    ? empty
      ? 'Descrição é obrigatória'
      : tooShort
        ? `Descrição deve ter ao menos ${MIN_LEN} caracteres`
        : tooLong
          ? `Descrição deve ter no máximo ${MAX_LEN} caracteres`
          : null
    : null;

  // serverError tem prioridade visual (vem de mutation rejected),
  // mas client local sobrescreve se user editou depois do erro.
  const error = localError ?? (dirty ? null : serverError) ?? null;
  const hasError = !!error;

  return (
    <div>
      <Textarea
        className={cn(
          'min-h-[240px] resize-y font-sans text-[13.5px] leading-relaxed',
          hasError && 'border-destructive/70 focus-visible:ring-destructive/30',
        )}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => setTouched(true)}
        placeholder="Descreva as regras desta campanha"
        aria-invalid={hasError}
        aria-describedby={hasError ? 'description-error' : undefined}
      />
      {/* Footer flat · status inline à esquerda · ação à direita */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          {/* Status primário · dot + label */}
          {error ? (
            <span
              id="description-error"
              role="alert"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-destructive"
            >
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-destructive" />
              {error}
            </span>
          ) : dirty ? (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-warning">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-warning" />
              Alterações não salvas
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
              Sem alterações pendentes
            </span>
          )}
          <span className="text-muted-foreground/40" aria-hidden>·</span>
          {/* Counter secundário · mono */}
          <span className={cn(
            'font-mono text-[11px] tabular-nums text-muted-foreground/80',
            (tooLong || tooShort) && 'text-destructive/80',
          )}>
            {len} / {MAX_LEN} <span className="text-muted-foreground/40">·</span> mín. {MIN_LEN}
          </span>
        </div>
        <Button
          size="sm"
          onClick={() => onSave(value)}
          disabled={empty || tooShort || tooLong || !dirty || isSaving}
        >
          {isSaving ? (
            <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Salvando…</>
          ) : (
            <><Check className="mr-1.5 h-3.5 w-3.5" /> Salvar</>
          )}
        </Button>
      </div>
    </div>
  );
};
