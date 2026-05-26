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
      <div className="mt-2 flex items-start justify-between gap-3 text-xs text-muted-foreground">
        <div className="flex flex-col gap-0.5">
          <span className={cn('font-mono tabular-nums', (tooLong || tooShort) && 'text-destructive')}>
            <strong className={cn('font-semibold', (tooLong || tooShort) ? 'text-destructive' : 'text-foreground')}>{len}</strong>
            {' / '}{MAX_LEN}
            <span className="ml-2 text-muted-foreground">(mín. {MIN_LEN})</span>
          </span>
          {error && (
            <span id="description-error" role="alert" className="text-[11px] text-destructive">
              {error}
            </span>
          )}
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
