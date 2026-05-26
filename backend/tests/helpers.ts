import request from 'supertest';
import type { Application } from 'express';
import { prisma } from '../src/lib/prisma.js';
import { DEMO_USER, signToken } from '../src/lib/auth.js';

export const seedOne = async (overrides: Partial<{
  name: string; slug: string; status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED'
}> = {}) => {
  return prisma.campaign.create({
    data: {
      name: overrides.name ?? `Test Campaign ${Date.now()}`,
      slug: overrides.slug ?? `test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      status: overrides.status ?? 'DRAFT',
      regulationDescription: 'Descrição de teste para fixture (>= 20 chars).',
    },
  });
};

export const cleanup = async () => {
  await prisma.campaign.deleteMany({ where: { slug: { startsWith: 'test-' } } });
};

/** JWT válido pra usuário Demo · usado por todos os testes autenticados. */
export const testToken = (() => {
  const { token } = signToken({
    sub: DEMO_USER.id,
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    role: DEMO_USER.role,
  });
  return token;
})();

/** Wrapper supertest que pré-injeta Authorization: Bearer. */
export const authed = (app: Application) => {
  const wrapped = {
    get: (url: string) => request(app).get(url).set('Authorization', `Bearer ${testToken}`),
    post: (url: string) => request(app).post(url).set('Authorization', `Bearer ${testToken}`),
    patch: (url: string) => request(app).patch(url).set('Authorization', `Bearer ${testToken}`),
    delete: (url: string) => request(app).delete(url).set('Authorization', `Bearer ${testToken}`),
  };
  return wrapped;
};
