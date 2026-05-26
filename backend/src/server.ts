import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import path from 'node:path';
import { env } from './env.js';
import { logger } from './lib/logger.js';
import { errorHandler } from './middlewares/error-handler.js';
import { attachUser, requireAuth } from './middlewares/auth.js';
import { campaignsRouter } from './routes/campaigns.js';
import { authRouter } from './routes/auth.js';

declare global {
  namespace Express {
    interface Request { id: string }
  }
}

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(pinoHttp({ logger, customSuccessMessage: (req, res) => `${req.method} ${req.url} ${res.statusCode}` }));

app.use((req, res, next) => {
  res.setHeader('X-Request-Id', String(req.id ?? ''));
  next();
});

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/files', express.static(path.resolve('uploads'), {
  index: false,
  setHeaders: (res) => { res.setHeader('Content-Type', 'application/pdf'); },
}));

app.use('/api', attachUser);
app.use('/api/auth', authRouter);
app.use('/api/campaigns', requireAuth, campaignsRouter);

app.use(errorHandler);

let server: ReturnType<typeof app.listen> | null = null;
if (env.NODE_ENV !== 'test') {
  server = app.listen(env.API_PORT, () => {
    logger.info({ port: env.API_PORT, env: env.NODE_ENV }, 'API listening');
  });

  const shutdown = () => {
    logger.info('shutting down');
    server?.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

export { app };
