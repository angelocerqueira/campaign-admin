import { Router } from 'express';
import { env } from '../env.js';
import { DEMO_USER, signToken } from '../lib/auth.js';
import { unauthorized } from '../lib/errors.js';
import { readLimiter } from '../middlewares/rate-limit.js';

export const authRouter = Router();

authRouter.get('/me', readLimiter, (req, res, next) => {
  if (!req.user) return next(unauthorized());
  res.json(req.user);
});

authRouter.post('/dev-token', readLimiter, (_req, res, next) => {
  if (env.NODE_ENV === 'production') return next(unauthorized('Endpoint indisponível em produção'));
  const { token, expiresAt } = signToken({
    sub: DEMO_USER.id,
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    role: DEMO_USER.role,
  });
  res.json({ token, expiresAt: expiresAt.toISOString() });
});
