import type {
  Campaign,
  CreateCampaignBody,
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

/**
 * Extrai a mensagem mais específica disponível de um erro do servidor.
 * Pra VALIDATION_ERROR, prefere a primeira mensagem dos `details` (ex:
 * "Descrição deve ter ao menos 20 caracteres") em vez do genérico
 * "Dados inválidos".
 */
export const errorMessage = (err: unknown, fallback: string): string => {
  if (!(err instanceof ApiError)) return fallback;
  const { message, details } = err.response.error;
  if (details) {
    if (Array.isArray(details) && typeof details[0] === 'string') return details[0];
    if (typeof details === 'object') {
      for (const value of Object.values(details as Record<string, unknown>)) {
        if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
      }
    }
  }
  return message;
};

/** Retorna o campo + mensagem do primeiro fieldError (pra mostrar inline). */
export const fieldErrorOf = (err: unknown, field: string): string | null => {
  if (!(err instanceof ApiError)) return null;
  if (err.response.error.code !== 'VALIDATION_ERROR') return null;
  const details = err.response.error.details;
  if (!details || typeof details !== 'object' || Array.isArray(details)) return null;
  const value = (details as Record<string, unknown>)[field];
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  return null;
};

export const isValidationError = (err: unknown): boolean =>
  err instanceof ApiError && err.response.error.code === 'VALIDATION_ERROR';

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
  createCampaign: (body: CreateCampaignBody): Promise<Campaign> =>
    fetchJson(`${BASE}/api/campaigns`, { method: 'POST', body: JSON.stringify(body) }),
  updateCampaign: (id: string, body: UpdateCampaignBody): Promise<Campaign> =>
    fetchJson(`${BASE}/api/campaigns/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  uploadFile: (
    id: string,
    kind: 'regulation' | 'instruction',
    file: File,
    onProgress?: (pct: number) => void,
  ): Promise<UploadResponse> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const fd = new FormData();
      fd.append('file', file);

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });

      xhr.addEventListener('load', () => {
        const ok = xhr.status >= 200 && xhr.status < 300;
        let body: unknown;
        try { body = JSON.parse(xhr.responseText); } catch { body = null; }
        if (ok) return resolve(body as UploadResponse);
        const err = (body as ErrorResponse | null) ?? {
          error: { code: 'INTERNAL_ERROR' as const, message: 'upload falhou' },
        };
        reject(new ApiError(xhr.status, err));
      });

      xhr.addEventListener('error', () =>
        reject(new ApiError(0, { error: { code: 'INTERNAL_ERROR', message: 'erro de rede no upload' } })),
      );

      xhr.open('POST', `${BASE}/api/campaigns/${id}/${kind}`);
      const token = tokenStore.get();
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.send(fd);
    });
  },
  fileUrl: (relativeUrl: string) => `${BASE}${relativeUrl}`,
  removeFile: (id: string, kind: 'regulation' | 'instruction'): Promise<{ updatedAt: string }> =>
    fetchJson(`${BASE}/api/campaigns/${id}/${kind}`, { method: 'DELETE' }),
  deleteCampaign: (id: string): Promise<{ deletedAt: string }> =>
    fetchJson(`${BASE}/api/campaigns/${id}`, { method: 'DELETE' }),
  getMe: (): Promise<MeResponse> => fetchJson(`${BASE}/api/auth/me`),
  getDevToken: (): Promise<DevTokenResponse> =>
    fetchJson(`${BASE}/api/auth/dev-token`, { method: 'POST' }),
};
