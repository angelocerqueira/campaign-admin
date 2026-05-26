import type { RequestHandler } from 'express';
import type { MeResponse } from 'shared';
import { env } from '../env.js';
import { DEMO_USER, verifyToken } from '../lib/auth.js';
import { unauthorized } from '../lib/errors.js';

declare global {
  namespace Express {
    interface Request { user?: MeResponse }
  }
}

const extractToken = (header: string | undefined): string | null => {
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  return token;
};

export const attachUser: RequestHandler = (req, _res, next) => {
  const token = extractToken(req.headers.authorization);
  if (token) {
    try {
      const claims = verifyToken(token);
      req.user = { id: claims.sub, name: claims.name, email: claims.email, role: claims.role };
    } catch {
      // Invalid token — falls through. If REQUIRE_AUTH=true, requireAuth middleware rejects.
    }
  }
  if (!req.user && !env.REQUIRE_AUTH) {
    req.user = DEMO_USER;
  }
  next();
};

export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!env.REQUIRE_AUTH) return next();
  // Quando REQUIRE_AUTH=true, attachUser não injeta Demo · só popula req.user
  // se o token JWT decodou. Logo, presença de req.user = token válido.
  if (!req.user) return next(unauthorized());
  next();
};
