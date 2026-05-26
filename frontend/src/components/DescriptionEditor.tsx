import { useState, useEffect } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const MAX_LEN = 3000;

export const DescriptionEditor = ({
  initialValue, onSave, isSaving,
}: { initialValue: string; onSave: (v: string) => void; isSaving: boolean }) => {
  const [value, setValue] = useState(initialValue);
  useEffect(() => { setValue(initialValue); }, [initialValue]);

  const len = value.length;
  const tooLong = len > MAX_LEN;
  const empty = value.trim().length === 0;
  const dirty = value !== initialValue;

  return (
    <div>
      <div className="mb-2.5 flex items-baseline justify-between border-b pb-2">
        <h3 className="text-[13px] font-semibold">Descrição do regulamento</h3>
        <span className="font-mono text-[11.5px] text-muted-foreground">obrigatório · max 3000</span>
      </div>
      <Textarea
        className="min-h-[240px] resize-y font-sans text-[13.5px] leading-relaxed"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Descreva as regras desta campanha"
      />
      <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
        <span className={cn('font-mono tabular-nums', tooLong && 'text-destructive')}>
          <strong className={cn('font-semibold', tooLong ? 'text-destructive' : 'text-foreground')}>{len}</strong> / {MAX_LEN}
        </span>
        <Button
          size="sm"
          onClick={() => onSave(value)}
          disabled={empty || tooLong || !dirty || isSaving}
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
