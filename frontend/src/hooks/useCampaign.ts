import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const useCampaign = (identifier: string | undefined) =>
  useQuery({
    queryKey: ['campaign', identifier],
    queryFn: () => api.getCampaign(identifier!),
    enabled: !!identifier,
  });
