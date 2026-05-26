import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Clock, ChevronRight, Copy, Check, Calendar, FileText, ArrowLeft, Pencil, AlignLeft,
} from 'lucide-react';
import type { CampaignStatus, CampaignSummary } from 'shared';
import { AppShell } from '@/components/AppShell';
import { DescriptionEditor } from '@/components/DescriptionEditor';
import { PdfUploadCard } from '@/components/PdfUploadCard';
import { StatusPicker } from '@/components/StatusPicker';
import { CampaignFormSheet } from '@/components/CampaignFormSheet';
import { ErrorState } from '@/components/states/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useCampaign } from '@/hooks/useCampaign';
import { useUpdateCampaign } from '@/hooks/useUpdateCampaign';
import { useUploadFile } from '@/hooks/useUploadFile';
import { useRemoveFile } from '@/hooks/useRemoveFile';
import { ApiError, fieldErrorOf } from '@/lib/api';
import { formatDate, formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';

type Tab = 'descricao' | 'anexos';

export const CampaignDetailPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { data: campaign, isLoading, isError, error, refetch } = useCampaign(slug);

  const updateMut = useUpdateCampaign(campaign?.id, slug);
  const regUpload = useUploadFile(campaign?.id, slug, 'regulation');
  const instUpload = useUploadFile(campaign?.id, slug, 'instruction');
  const regRemove = useRemoveFile(campaign?.id, slug, 'regulation');
  const instRemove = useRemoveFile(campaign?.id, slug, 'instruction');
  const [editOpen, setEditOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('descricao');

  const crumb = (
    <>
      <Link to="/campanhas" className="text-muted-foreground hover:text-foreground">Campanhas</Link>
      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
      <span className="truncate font-medium">{campaign?.name ?? slug}</span>
    </>
  );

  if (isLoading) {
    return (
      <AppShell crumb={crumb}>
        <div className="space-y-4">
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppShell>
    );
  }

  if (isError || !campaign) {
    const is404 = error instanceof ApiError && error.statusCode === 404;
    return (
      <AppShell crumb={crumb}>
        <ErrorState
          title={is404 ? 'Campanha não encontrada' : 'Não foi possível carregar a campanha'}
          message={
            is404
              ? `Nenhuma campanha com o identificador "${slug}". Confira o slug ou volte para a listagem.`
              : ((error as Error)?.message ?? 'Tente novamente em instantes.')
          }
          onRetry={is404 ? undefined : () => refetch()}
          backLink={{ to: '/campanhas', label: 'Voltar para campanhas' }}
        />
      </AppShell>
    );
  }

  const onStatusChange = (status: CampaignStatus) =>
    updateMut.mutate({ status });

  const attached =
    (campaign.regulationFileUrl ? 1 : 0) + (campaign.instructionFileUrl ? 1 : 0);

  return (
    <AppShell crumb={crumb}>
      {/* Back link */}
      <Link
        to="/campanhas"
        className="mb-4 inline-flex items-center gap-1 text-[11.5px] text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" />
        Voltar para campanhas
      </Link>

      {/* Header */}
      <div className="mb-6 border-b pb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight">{campaign.name}</h1>
            <div className="mt-2 flex items-center gap-2">
              <StatusPicker
                value={campaign.status}
                onChange={onStatusChange}
                isPending={updateMut.isPending && updateMut.variables?.status !== undefined}
              />
              <span className="text-xs text-muted-foreground">·</span>
              <span className="font-mono text-xs text-muted-foreground">{campaign.slug}</span>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="mr-1.5 h-3.5 w-3.5" />
            Editar metadados
          </Button>
        </div>

        {/* Metadata grid */}
        <dl className="mt-5 grid grid-cols-1 gap-x-8 gap-y-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <MetaRow icon={Calendar} label="Criada em">
            <time dateTime={campaign.createdAt} className="font-mono tabular-nums">
              {formatDate(campaign.createdAt)}
            </time>
          </MetaRow>
          <MetaRow icon={Clock} label="Última atualização">
            <time dateTime={campaign.updatedAt} className="font-mono tabular-nums">
              {formatDate(campaign.updatedAt)}
            </time>
            <span className="ml-1.5 text-[11px] text-muted-foreground">
              ({formatRelative(campaign.updatedAt)})
            </span>
          </MetaRow>
          <MetaRow icon={Copy} label="ID (para suporte)" iconClassName="cursor-default">
            <CopyableId id={campaign.id} />
          </MetaRow>
        </dl>
      </div>

      {/* Tabs */}
      <div role="tablist" className="mb-5 flex items-center gap-1 border-b">
        <TabButton
          icon={AlignLeft}
          label="Descrição"
          active={tab === 'descricao'}
          onClick={() => setTab('descricao')}
        />
        <TabButton
          icon={FileText}
          label="Anexos"
          active={tab === 'anexos'}
          onClick={() => setTab('anexos')}
          badge={`${attached}/2`}
        />
      </div>

      {/* Tab content */}
      {tab === 'descricao' && (
        <div className="mx-auto max-w-3xl">
          <DescriptionEditor
            initialValue={campaign.regulationDescription}
            onSave={(v) => updateMut.mutate({ regulationDescription: v })}
            isSaving={updateMut.isPending && updateMut.variables?.regulationDescription !== undefined}
            serverError={
              updateMut.variables?.regulationDescription !== undefined
                ? fieldErrorOf(updateMut.error, 'regulationDescription')
                : null
            }
          />
        </div>
      )}

      {tab === 'anexos' && (
        <div className="mx-auto grid max-w-3xl gap-3">
          <PdfUploadCard
            label="Regulamento"
            fileUrl={campaign.regulationFileUrl}
            updatedAt={campaign.updatedAt}
            isUploading={regUpload.isPending}
            progress={regUpload.progress}
            isRemoving={regRemove.isPending}
            onUpload={(file) => regUpload.mutate(file)}
            onRemove={() => regRemove.mutate()}
          />
          <PdfUploadCard
            label="Instruções"
            fileUrl={campaign.instructionFileUrl}
            updatedAt={campaign.updatedAt}
            isUploading={instUpload.isPending}
            progress={instUpload.progress}
            isRemoving={instRemove.isPending}
            onUpload={(file) => instUpload.mutate(file)}
            onRemove={() => instRemove.mutate()}
          />
        </div>
      )}

      <CampaignFormSheet
        mode={editOpen ? { kind: 'edit', campaign: campaign as unknown as CampaignSummary } : null}
        open={editOpen}
        onOpenChange={setEditOpen}
        onCreated={(newSlug) => {
          if (newSlug !== campaign.slug) navigate(`/campanhas/${newSlug}`, { replace: true });
        }}
      />
    </AppShell>
  );
};

const TabButton = ({
  icon: Icon, label, active, onClick, badge,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active: boolean;
  onClick: () => void;
  badge?: string;
}) => (
  <button
    role="tab"
    aria-selected={active}
    onClick={onClick}
    className={cn(
      'group relative inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium transition-colors',
      active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
    )}
  >
    <Icon className="h-3.5 w-3.5" />
    {label}
    {badge && (
      <span
        className={cn(
          'rounded px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums',
          active ? 'bg-muted text-foreground' : 'bg-muted/40 text-muted-foreground',
        )}
      >
        {badge}
      </span>
    )}
    <span
      aria-hidden
      className={cn(
        'absolute inset-x-0 -bottom-px h-[2px] transition-opacity',
        active ? 'bg-foreground opacity-100' : 'opacity-0',
      )}
    />
  </button>
);

const MetaRow = ({
  icon: Icon, label, iconClassName, children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  iconClassName?: string;
  children: React.ReactNode;
}) => (
  <div className="flex items-center gap-2.5">
    <Icon className={cn('h-3.5 w-3.5 flex-shrink-0 text-muted-foreground/70', iconClassName)} />
    <div className="min-w-0 flex-1">
      <dt className="text-[10.5px] font-medium uppercase tracking-wider text-muted-foreground/70">
        {label}
      </dt>
      <dd className="mt-0.5 truncate text-[12px] text-foreground">{children}</dd>
    </div>
  </div>
);

const CopyableId = ({ id }: { id: string }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      toast.success('ID copiado');
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Não foi possível copiar');
    }
  };
  return (
    <button
      onClick={handleCopy}
      title={`Copiar id: ${id}`}
      className="inline-flex items-center gap-1.5 rounded font-mono text-[12px] text-muted-foreground transition-colors hover:text-foreground"
    >
      <span className="truncate">{id.slice(0, 8)}…{id.slice(-4)}</span>
      {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3 opacity-60" />}
    </button>
  );
};
