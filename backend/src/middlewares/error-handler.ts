import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const requestId = req.id;

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, details: err.details, requestId },
    });
  }

  if (err instanceof ZodError) {
    const flat = err.flatten();
    const localize = (msg: string) =>
      msg.startsWith('Unrecognized key(s) in object:')
        ? `Campos não reconhecidos: ${msg.replace(/^Unrecognized key\(s\) in object:\s*/, '')}`
        : msg;
    const formErrors = flat.formErrors.map(localize);
    const hasFieldErrors = Object.keys(flat.fieldErrors).length > 0;
    const message = hasFieldErrors
      ? 'Dados inválidos'
      : formErrors[0] ?? 'Dados inválidos';
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message,
        details: hasFieldErrors ? flat.fieldErrors : formErrors,
        requestId,
      },
    });
  }

  logger.error({ err, requestId }, 'unhandled error');
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor', requestId },
  });
};
