import 'dotenv/config';
import { z } from 'zod';

const boolFromEnv = z
  .union([z.boolean(), z.string()])
  .default(false)
  .transform((v) => (typeof v === 'boolean' ? v : v === 'true' || v === '1'));

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().default(3001),
  DATABASE_URL: z.string().url(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  MAX_UPLOAD_BYTES: z.coerce.number().int().default(10 * 1024 * 1024),
  RATE_LIMIT_READ: z.coerce.number().int().default(120),
  RATE_LIMIT_WRITE: z.coerce.number().int().default(30),
  RATE_LIMIT_UPLOAD: z.coerce.number().int().default(10),
  REQUIRE_AUTH: boolFromEnv,
  JWT_SECRET: z.string().min(16).default('dev-only-secret-change-in-production-please'),
  JWT_TTL_HOURS: z.coerce.number().int().default(8),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
