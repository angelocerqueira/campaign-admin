import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { CreateCampaignBody, Campaign } from 'shared';
import { api, errorMessage, isValidationError } from '@/lib/api';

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
      // Validação inline no form sheet · toast só pra demais erros (ex: 409 slug conflict)
      if (isValidationError(err)) return;
      toast.error(errorMessage(err, 'Falha ao criar'));
    },
  });
};
