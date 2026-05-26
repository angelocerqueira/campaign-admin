import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { CreateCampaignBody, Campaign } from 'shared';
import { api, ApiError } from '@/lib/api';

export const useCreateCampaign = (onCreated?: (c: Campaign) => void) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateCampaignBody) => api.createCampaign(body),
    onSuccess: (created) => {
      qc.setQueryData(['campaign', created.slug], created);
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success('Campanha criada');
      onCreated?.(created);
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.response.error.message : 'Falha ao criar';
      toast.error(msg);
    },
  });
};
