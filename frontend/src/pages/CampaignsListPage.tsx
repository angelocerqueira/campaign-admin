import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import type { CampaignStatus, CampaignSummary, ListCampaignsQuery } from 'shared';
import { AppShell } from '@/components/AppShell';
import { CampaignFilters } from '@/components/CampaignFilters';
import { CampaignTable } from '@/components/CampaignTable';
import { CampaignFormSheet } from '@/components/CampaignFormSheet';
import { Pagination } from '@/components/Pagination';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { TableLoadingState } from '@/components/states/LoadingState';
import { Button } from '@/components/ui/button';
import { useCampaigns } from '@/hooks/useCampaigns';

const PAGE_SIZE = 10;

type SheetMode = { kind: 'create' } | { kind: 'edit'; campaign: CampaignSummary } | null;

export const CampaignsListPage = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statuses, setStatuses] = useState<CampaignStatus[]>([]);
  const [sort, setSort] = useState<ListCampaignsQuery['sort']>('updatedAt:desc');
  const [sheet, setSheet] = useState<SheetMode>(null);

  const { data, isLoading, isError, error, refetch, isFetching } = useCampaigns({
    page, pageSize: PAGE_SIZE, search, statuses, sort,
  });

  const onSearch = (s: string) => { setSearch(s); setPage(1); };
  const onStatusesChange = (s: CampaignStatus[]) => { setStatuses(s); setPage(1); };
  const onSortChange = (s: ListCampaignsQuery['sort']) => { setSort(s); setPage(1); };
  const clearFilters = () => { setSearch(''); setStatuses([]); setPage(1); };

  const crumb = <span className="font-medium">Campanhas</span>;

  return (
    <AppShell crumb={crumb}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
            Campanhas
            {data && (
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                {data.pagination.total}
              </span>
            )}
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Consulte e edite os regulamentos e instruções das campanhas promocionais.
          </p>
        </div>
        <Button size="sm" onClick={() => setSheet({ kind: 'create' })}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Nova campanha
        </Button>
      </div>

      <CampaignFilters
        search={search}
        onSearch={onSearch}
        statuses={statuses}
        onStatusesChange={onStatusesChange}
      />

      {isLoading && <TableLoadingState />}
      {isError && <ErrorState message={(error as Error)?.message ?? 'falha de rede'} onRetry={() => refetch()} />}
      {data && data.data.length === 0 && (
        <EmptyState
          message={
            search || statuses.length > 0
              ? 'Nenhuma campanha bate com esses filtros.'
              : 'Nenhuma campanha criada ainda.'
          }
          actionLabel={search || statuses.length > 0 ? 'Limpar filtros' : 'Criar primeira campanha'}
          onAction={
            search || statuses.length > 0
              ? clearFilters
              : () => setSheet({ kind: 'create' })
          }
        />
      )}
      {data && data.data.length > 0 && (
        <>
          <CampaignTable
            items={data.data}
            sort={sort}
            onSortChange={onSortChange}
            onQuickEdit={(c) => setSheet({ kind: 'edit', campaign: c })}
          />
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            pageSize={data.pagination.pageSize}
            onChange={setPage}
          />
          {isFetching && <div className="mt-2 text-[11px] text-muted-foreground">Atualizando…</div>}
        </>
      )}

      <CampaignFormSheet
        mode={sheet}
        open={!!sheet}
        onOpenChange={(o) => !o && setSheet(null)}
        onCreated={(slug) => navigate(`/campanhas/${slug}`)}
      />
    </AppShell>
  );
};
