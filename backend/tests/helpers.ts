import { prisma } from '../src/lib/prisma.js';

export const seedOne = async (overrides: Partial<{
  name: string; slug: string; status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED'
}> = {}) => {
  return prisma.campaign.create({
    data: {
      name: overrides.name ?? `Test Campaign ${Date.now()}`,
      slug: overrides.slug ?? `test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      status: overrides.status ?? 'DRAFT',
      regulationDescription: 'Descrição de teste',
    },
  });
};

export const cleanup = async () => {
  await prisma.campaign.deleteMany({ where: { slug: { startsWith: 'test-' } } });
};
