import rateLimit from 'express-rate-limit';
import type { RequestHandler } from 'express';
import { env } from '../env.js';

const make = (max: number): RequestHandler =>
  rateLimit({
    windowMs: 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => {
      const retryAfter = Number(res.getHeader('Retry-After')) || 60;
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Muitas requisições. Tente novamente em instantes.',
          details: { retryAfter },
          requestId: req.id,
        },
      });
    },
  });

export const readLimiter = make(env.RATE_LIMIT_READ);
export const writeLimiter = make(env.RATE_LIMIT_WRITE);
export const uploadLimiter = make(env.RATE_LIMIT_UPLOAD);
