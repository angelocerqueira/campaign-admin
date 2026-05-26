import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { Search, ArrowRight } from 'lucide-react';
import type { CampaignSummary } from 'shared';
import { api } from '@/lib/api';
import { StatusBadge } from './StatusBadge';

interface PaletteContext {
  open: () => void;
  close: () => void;
  isOpen: boolean;
}

const Ctx = createContext<PaletteContext | null>(null);

export const useCommandPalette = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCommandPalette must be used inside <CommandPaletteProvider>');
  return ctx;
};

export const CommandPaletteProvider = ({ children }: { children: React.ReactNode }) => {
  const [isOpen, setOpen] = useState(false);
  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === 'Escape' && isOpen) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  return (
    <Ctx.Provider value={{ open, close, isOpen }}>
      {children}
      {isOpen && <Palette onClose={close} />}
    </Ctx.Provider>
  );
};

const Palette = ({ onClose }: { onClose: () => void }) => {
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const { data, isFetching } = useQuery({
    queryKey: ['command-palette', query],
    queryFn: () => api.listCampaigns({ pageSize: 8, search: query || undefined }),
    placeholderData: keepPreviousData,
  });

  const items: CampaignSummary[] = data?.data ?? [];

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setHighlight(0);
  }, [query]);

  const selectItem = (item: CampaignSummary) => {
    navigate(`/campanhas/${item.slug}`);
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter' && items[highlight]) {
      e.preventDefault();
      selectItem(items[highlight]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-foreground/20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="mt-[12vh] w-full max-w-xl overflow-hidden rounded-lg border bg-background shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b px-3 py-2.5">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Buscar campanhas por nome ou slug…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            esc
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-1">
          {items.length === 0 && !isFetching && (
            <div className="px-3 py-8 text-center text-sm text-muted-foreground">
              {query ? 'Nenhuma campanha encontrada' : 'Comece a digitar para buscar'}
            </div>
          )}
          {items.map((item, i) => (
            <button
              key={item.id}
              onClick={() => selectItem(item)}
              onMouseEnter={() => setHighlight(i)}
              className={`flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition-colors ${
                i === highlight ? 'bg-muted' : 'hover:bg-accent'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium">{item.name}</div>
                <div className="truncate font-mono text-[11px] text-muted-foreground">{item.slug}</div>
              </div>
              <StatusBadge status={item.status} />
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between border-t bg-muted/30 px-3 py-1.5 text-[10.5px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span>↑↓ navegar</span>
            <span>↵ abrir</span>
          </div>
          <span>{isFetching ? 'Buscando…' : `${items.length} resultado${items.length === 1 ? '' : 's'}`}</span>
        </div>
      </div>
    </div>
  );
};
