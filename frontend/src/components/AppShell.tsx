import { Link, useLocation } from 'react-router-dom';
import { Megaphone, FileText, Activity, Plug, Settings, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_OP = [
  { to: '/campanhas', icon: Megaphone, label: 'Campanhas' },
  { to: '/documentos', icon: FileText, label: 'Documentos', disabled: true },
  { to: '/auditoria', icon: Activity, label: 'Auditoria', disabled: true },
];

const NAV_SYS = [
  { to: '/integracoes', icon: Plug, label: 'Integrações', disabled: true },
  { to: '/config', icon: Settings, label: 'Configurações', disabled: true },
];

export const AppShell = ({ children, crumb }: { children: React.ReactNode; crumb?: React.ReactNode }) => {
  const { pathname } = useLocation();
  return (
    <div className="grid min-h-screen md:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r bg-muted/30 p-3 md:flex">
        <div className="mb-4 flex items-center gap-2 border-b px-2 pb-3">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-foreground text-xs font-semibold text-background">M</div>
          <span className="text-sm font-medium">Matilha · Admin</span>
        </div>

        <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">Operação</div>
        <nav className="flex flex-col gap-0.5">
          {NAV_OP.map((n) => (
            <NavLink key={n.to} {...n} active={pathname.startsWith(n.to)} />
          ))}
        </nav>

        <div className="mt-6 px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">Sistema</div>
        <nav className="flex flex-col gap-0.5">
          {NAV_SYS.map((n) => <NavLink key={n.to} {...n} active={false} />)}
        </nav>

        <div className="mt-auto flex items-center gap-2 border-t pt-3 px-2 text-xs text-muted-foreground">
          <div className="h-5 w-5 rounded-full bg-gradient-to-br from-zinc-300 to-zinc-500" />
          <span className="truncate">angelo@matilha.dev</span>
        </div>
      </aside>

      <main className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background/95 px-6 py-2.5 text-sm backdrop-blur supports-[backdrop-filter]:bg-background/80 md:px-8">
          <div className="mx-auto flex w-full max-w-screen-2xl items-center gap-2">
            {crumb}
            <div className="flex-1" />
            <button className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs text-muted-foreground hover:bg-accent">
              <Search className="h-3.5 w-3.5" />
              Buscar
              <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
            </button>
          </div>
        </header>
        <div className="flex-1 px-6 py-7 md:px-8">
          <div className="mx-auto w-full max-w-screen-2xl">{children}</div>
        </div>
      </main>
    </div>
  );
};

const NavLink = ({ to, icon: Icon, label, active, disabled }: {
  to: string; icon: React.ComponentType<{ className?: string }>; label: string; active?: boolean; disabled?: boolean;
}) => {
  const inner = (
    <span className={cn(
      'flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors',
      active ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
      disabled && 'pointer-events-none opacity-50'
    )}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
  return disabled ? inner : <Link to={to}>{inner}</Link>;
};
