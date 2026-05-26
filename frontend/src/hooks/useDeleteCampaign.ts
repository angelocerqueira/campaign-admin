import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, errorMessage } from '@/lib/api';

export const useDeleteCampaign = (id: string | undefined, onDeleted?: () => void) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.deleteCampaign(id!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      qc.invalidateQueries({ queryKey: ['campaign'] });
      toast.success('Campanha excluída');
      onDeleted?.();
    },
    onError: (err) => {
      toast.error(errorMessage(err, 'Falha ao excluir'));
    },
  });
};
