import type {
  Campaign,
  DevTokenResponse,
  ListCampaignsQuery,
  ListCampaignsResponse,
  MeResponse,
  UpdateCampaignBody,
  UploadResponse,
  ErrorResponse,
} from 'shared';

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
const TOKEN_KEY = 'matilha:token';

export const tokenStore = {
  get: () => (typeof localStorage === 'undefined' ? null : localStorage.getItem(TOKEN_KEY)),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public response: ErrorResponse,
  ) {
    super(response.error.message);
  }
}

const authHeader = (): Record<string, string> => {
  const t = tokenStore.get();
  return t ? { Authorization: `Bearer ${t}` } : {};
};

const fetchJson = async <T>(url: string, init?: RequestInit): Promise<T> => {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...authHeader(), ...init?.headers },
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
      headers: { ...authHeader() },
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
  getMe: (): Promise<MeResponse> => fetchJson(`${BASE}/api/auth/me`),
  getDevToken: (): Promise<DevTokenResponse> =>
    fetchJson(`${BASE}/api/auth/dev-token`, { method: 'POST' }),
};
