import { useQuery, keepPreviousData } from '@tanstack/react-query';
import type { CampaignStatus, ListCampaignsQuery } from 'shared';
import { api } from '@/lib/api';

export const useCampaigns = (params: {
  page: number;
  pageSize: number;
  search: string;
  statuses: CampaignStatus[];
  sort: ListCampaignsQuery['sort'];
}) =>
  useQuery({
    queryKey: ['campaigns', params],
    queryFn: () => api.listCampaigns({
      page: params.page,
      pageSize: params.pageSize,
      search: params.search || undefined,
      status: params.statuses.length > 0 ? params.statuses : undefined,
      sort: params.sort,
    }),
    placeholderData: keepPreviousData,
  });
