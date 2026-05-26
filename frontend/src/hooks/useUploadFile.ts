import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Campaign } from 'shared';
import { api, ApiError } from '@/lib/api';

export const useUploadFile = (id: string | undefined, slug: string | undefined, kind: 'regulation' | 'instruction') => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => api.uploadFile(id!, kind, file),
    onSuccess: (resp) => {
      qc.setQueryData(['campaign', slug], (prev: Campaign | undefined) => prev && {
        ...prev,
        [kind === 'regulation' ? 'regulationFileUrl' : 'instructionFileUrl']: resp.fileUrl,
        updatedAt: resp.updatedAt,
      });
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success(`${kind === 'regulation' ? 'Regulamento' : 'Instruções'} atualizado`);
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.response.error.message : 'Falha no upload';
      toast.error(msg);
    },
  });
};
