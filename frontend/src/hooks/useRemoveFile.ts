import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Campaign } from 'shared';
import { api, ApiError } from '@/lib/api';

export const useRemoveFile = (
  id: string | undefined,
  slug: string | undefined,
  kind: 'regulation' | 'instruction',
) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.removeFile(id!, kind),
    onSuccess: (resp) => {
      qc.setQueryData(['campaign', slug], (prev: Campaign | undefined) => prev && {
        ...prev,
        [kind === 'regulation' ? 'regulationFileUrl' : 'instructionFileUrl']: null,
        updatedAt: resp.updatedAt,
      });
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success(`${kind === 'regulation' ? 'Regulamento' : 'Instruções'} removido`);
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.response.error.message : 'Falha ao remover';
      toast.error(msg);
    },
  });
};
