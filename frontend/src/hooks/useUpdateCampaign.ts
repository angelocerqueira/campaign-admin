import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { UpdateCampaignBody } from 'shared';
import { api, errorMessage, isValidationError } from '@/lib/api';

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
      // Erros de validação viram inline error no input (componente lê
      // via mutation.error). Toast genérico só pra erros não-validacionais.
      if (isValidationError(err)) return;
      toast.error(errorMessage(err, 'Falha ao salvar'));
    },
  });
};
