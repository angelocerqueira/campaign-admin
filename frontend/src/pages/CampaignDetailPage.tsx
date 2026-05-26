import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Clock, ChevronRight, Copy, Check, Calendar } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { DescriptionEditor } from '@/components/DescriptionEditor';
import { PdfUploadCard } from '@/components/PdfUploadCard';
import { ErrorState } from '@/components/states/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useCampaign } from '@/hooks/useCampaign';
import { useUpdateCampaign } from '@/hooks/useUpdateCampaign';
import { useUploadFile } from '@/hooks/useUploadFile';
import { useRemoveFile } from '@/hooks/useRemoveFile';
import { ApiError } from '@/lib/api';
import { formatDate } from '@/lib/format';

export const CampaignDetailPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: campaign, isLoading, isError, error, refetch } = useCampaign(slug);

  const updateMut = useUpdateCampaign(campaign?.id, slug);
  const regUpload = useUploadFile(campaign?.id, slug, 'regulation');
  const instUpload = useUploadFile(campaign?.id, slug, 'instruction');
  const regRemove = useRemoveFile(campaign?.id, slug, 'regulation');
  const instRemove = useRemoveFile(campaign?.id, slug, 'instruction');

  const crumb = (
    <>
      <Link to="/campanhas" className="text-muted-foreground hover:text-foreground">Campanhas</Link>
      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
      <span className="font-medium">{campaign?.name ?? slug}</span>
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

  return (
    <AppShell crumb={crumb}>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b pb-5">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight">{campaign.name}</h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            <StatusBadge status={campaign.status} />
            <Tag label="slug">{campaign.slug}</Tag>
            <CopyableId id={campaign.id} />
            <Tag><Calendar className="mr-1 h-3 w-3" />criada {formatDate(campaign.createdAt)}</Tag>
            <Tag><Clock className="mr-1 h-3 w-3" />atualizada {formatDate(campaign.updatedAt)}</Tag>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <DescriptionEditor
          initialValue={campaign.regulationDescription}
          onSave={(v) => updateMut.mutate({ regulationDescription: v })}
          isSaving={updateMut.isPending}
        />

        <div>
          <div className="mb-4 flex items-baseline justify-between border-b pb-2">
            <h3 className="text-[13px] font-semibold">Documentos (PDF)</h3>
            <span className="font-mono text-[11.5px] text-muted-foreground">2 arquivos</span>
          </div>
          <div className="space-y-3">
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
        </div>
      </div>
    </AppShell>
  );
};

const Tag = ({ label, children }: { label?: string; children: React.ReactNode }) => (
  <span className="inline-flex items-center gap-1 rounded border bg-muted/30 px-1.5 py-0.5 font-mono text-[11.5px] text-muted-foreground">
    {label && <span className="text-muted-foreground/60">{label}</span>}
    {children}
  </span>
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
      className="inline-flex items-center gap-1 rounded border bg-muted/30 px-1.5 py-0.5 font-mono text-[11.5px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <span className="text-muted-foreground/60">id</span>
      <span>{id.slice(0, 8)}…{id.slice(-4)}</span>
      {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
    </button>
  );
};
