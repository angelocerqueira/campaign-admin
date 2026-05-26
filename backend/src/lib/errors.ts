import type { ErrorCode } from 'shared';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const notFound = (entity: string, id: string) =>
  new AppError(404, 'CAMPAIGN_NOT_FOUND', `${entity} '${id}' não encontrada`);

export const validation = (details: unknown) =>
  new AppError(400, 'VALIDATION_ERROR', 'Dados inválidos', details);

export const slugConflict = (slug: string) =>
  new AppError(409, 'SLUG_CONFLICT', `Slug '${slug}' já está em uso`);

export const invalidMime = (received: string) =>
  new AppError(415, 'INVALID_MIME_TYPE', `Apenas PDF é aceito (recebido: ${received})`);

export const fileTooLarge = (limitMB: number) =>
  new AppError(413, 'FILE_TOO_LARGE', `Arquivo excede ${limitMB} MB`);

export const unauthorized = (message = 'Autenticação necessária') =>
  new AppError(401, 'UNAUTHORIZED', message);
