import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { UpdateCampaignBody } from 'shared';
import { api, ApiError } from '@/lib/api';

export const useUpdateCampaign = (id: string | undefined, slug: string | undefined) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateCampaignBody) => api.updateCampaign(id!, body),
    onSuccess: (updated) => {
      qc.setQueryData(['campaign', slug], updated);
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success('Alterações salvas');
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.response.error.message : 'Falha ao salvar';
      toast.error(msg);
    },
  });
};
