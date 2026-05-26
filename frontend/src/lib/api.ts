import type {
  Campaign,
  ListCampaignsQuery,
  ListCampaignsResponse,
  UpdateCampaignBody,
  UploadResponse,
  ErrorResponse,
} from 'shared';

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public response: ErrorResponse,
  ) {
    super(response.error.message);
  }
}

const fetchJson = async <T>(url: string, init?: RequestInit): Promise<T> => {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({
      error: { code: 'INTERNAL_ERROR', message: 'erro de rede' },
    }))) as ErrorResponse;
    throw new ApiError(res.status, body);
  }
  return res.json();
};

export const api = {
  listCampaigns: (q: Partial<ListCampaignsQuery>): Promise<ListCampaignsResponse> => {
    const params = new URLSearchParams();
    if (q.page) params.set('page', String(q.page));
    if (q.pageSize) params.set('pageSize', String(q.pageSize));
    if (q.search) params.set('search', q.search);
    if (q.sort) params.set('sort', q.sort);
    if (q.status) for (const s of q.status) params.append('status', s);
    return fetchJson(`${BASE}/api/campaigns?${params.toString()}`);
  },
  getCampaign: (identifier: string): Promise<Campaign> =>
    fetchJson(`${BASE}/api/campaigns/${identifier}`),
  updateCampaign: (id: string, body: UpdateCampaignBody): Promise<Campaign> =>
    fetchJson(`${BASE}/api/campaigns/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  uploadFile: async (
    id: string,
    kind: 'regulation' | 'instruction',
    file: File,
  ): Promise<UploadResponse> => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${BASE}/api/campaigns/${id}/${kind}`, {
      method: 'POST',
      body: fd,
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({
        error: { code: 'INTERNAL_ERROR', message: 'upload falhou' },
      }))) as ErrorResponse;
      throw new ApiError(res.status, body);
    }
    return res.json();
  },
  fileUrl: (relativeUrl: string) => `${BASE}${relativeUrl}`,
};
