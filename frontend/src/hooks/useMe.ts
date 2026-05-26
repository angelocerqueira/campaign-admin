import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const useMe = () =>
  useQuery({
    queryKey: ['me'],
    queryFn: () => api.getMe(),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
