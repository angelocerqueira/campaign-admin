import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Campaign } from 'shared';
import { api, ApiError } from '@/lib/api';

export const useUploadFile = (
  id: string | undefined,
  slug: string | undefined,
  kind: 'regulation' | 'instruction',
) => {
  const qc = useQueryClient();
  const [progress, setProgress] = useState(0);

  const mutation = useMutation({
    mutationFn: (file: File) => {
      setProgress(0);
      return api.uploadFile(id!, kind, file, setProgress);
    },
    onSuccess: (resp) => {
      qc.setQueryData(['campaign', slug], (prev: Campaign | undefined) => prev && {
        ...prev,
        [kind === 'regulation' ? 'regulationFileUrl' : 'instructionFileUrl']: resp.fileUrl,
        updatedAt: resp.updatedAt,
      });
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success(`${kind === 'regulation' ? 'Regulamento' : 'Instruções'} atualizado`);
      setProgress(0);
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.response.error.message : 'Falha no upload';
      toast.error(msg);
      setProgress(0);
    },
  });

  return { ...mutation, progress };
};
