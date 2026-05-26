import type { Prisma } from '@prisma/client';
import {
  type CampaignSummary,
  type Campaign,
  type CreateCampaignBody,
  type ListCampaignsQuery,
  type ListCampaignsResponse,
  type UpdateCampaignBody,
} from 'shared';
import { prisma } from '../lib/prisma.js';
import { notFound, slugConflict } from '../lib/errors.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const toDetail = (c: Awaited<ReturnType<typeof prisma.campaign.findUnique>>): Campaign => {
  if (!c) throw new Error('Campaign should not be null here');
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    status: c.status,
    regulationDescription: c.regulationDescription,
    regulationFileUrl: c.regulationFileUrl,
    instructionFileUrl: c.instructionFileUrl,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
};

export const listCampaigns = async (q: ListCampaignsQuery): Promise<ListCampaignsResponse> => {
  const where: Prisma.CampaignWhereInput = { deletedAt: null };

  if (q.status && q.status.length > 0) where.status = { in: q.status };
  if (q.search) {
    const search = q.search.trim();
    const conds: Prisma.CampaignWhereInput[] = [
      { name: { contains: search, mode: 'insensitive' } },
      { slug: { contains: search, mode: 'insensitive' } },
    ];
    if (UUID_RE.test(search)) conds.push({ id: search });
    where.OR = conds;
  }

  const [field, dir] = q.sort.split(':') as ['updatedAt' | 'name', 'asc' | 'desc'];

  const [total, rows] = await prisma.$transaction([
    prisma.campaign.count({ where }),
    prisma.campaign.findMany({
      where,
      orderBy: { [field]: dir },
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
      select: {
        id: true, name: true, slug: true, status: true, updatedAt: true,
        regulationFileUrl: true, instructionFileUrl: true,
      },
    }),
  ]);

  const data: CampaignSummary[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    status: r.status,
    updatedAt: r.updatedAt.toISOString(),
    hasRegulation: !!r.regulationFileUrl,
    hasInstructions: !!r.instructionFileUrl,
  }));

  return {
    data,
    pagination: {
      page: q.page,
      pageSize: q.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
    },
  };
};

export const findCampaign = async (identifier: string): Promise<Campaign> => {
  const isUuid = UUID_RE.test(identifier);
  const c = await prisma.campaign.findFirst({
    where: { deletedAt: null, ...(isUuid ? { id: identifier } : { slug: identifier }) },
  });
  if (!c) throw notFound('Campanha', identifier);
  return toDetail(c);
};

export const createCampaign = async (body: CreateCampaignBody): Promise<Campaign> => {
  try {
    const created = await prisma.campaign.create({ data: body });
    return toDetail(created);
  } catch (e) {
    if (e instanceof Error && 'code' in e && (e as { code: string }).code === 'P2002') {
      throw slugConflict(body.slug);
    }
    throw e;
  }
};

export const updateCampaign = async (id: string, body: UpdateCampaignBody): Promise<Campaign> => {
  const existing = await prisma.campaign.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound('Campanha', id);

  try {
    const updated = await prisma.campaign.update({
      where: { id },
      data: body,
    });
    return toDetail(updated);
  } catch (e) {
    if (e instanceof Error && 'code' in e && (e as { code: string }).code === 'P2002') {
      throw slugConflict(body.slug ?? '');
    }
    throw e;
  }
};

export const updateFileUrl = async (
  id: string,
  field: 'regulationFileUrl' | 'instructionFileUrl',
  url: string
): Promise<{ fileUrl: string; updatedAt: string; previousUrl: string | null }> => {
  const existing = await prisma.campaign.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound('Campanha', id);

  const previousUrl = existing[field];
  const updated = await prisma.campaign.update({
    where: { id },
    data: { [field]: url },
  });
  return { fileUrl: url, updatedAt: updated.updatedAt.toISOString(), previousUrl };
};

export const softDeleteCampaign = async (
  id: string,
): Promise<{ deletedAt: string; filesToCleanup: string[] }> => {
  const existing = await prisma.campaign.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound('Campanha', id);

  const updated = await prisma.campaign.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  // Retorna URLs dos arquivos pra route handler limpar do disco
  const filesToCleanup = [existing.regulationFileUrl, existing.instructionFileUrl]
    .filter((u): u is string => u !== null);

  return { deletedAt: updated.deletedAt!.toISOString(), filesToCleanup };
};

export const clearFileUrl = async (
  id: string,
  field: 'regulationFileUrl' | 'instructionFileUrl'
): Promise<{ updatedAt: string; previousUrl: string | null }> => {
  const existing = await prisma.campaign.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound('Campanha', id);

  const previousUrl = existing[field];
  const updated = await prisma.campaign.update({
    where: { id },
    data: { [field]: null },
  });
  return { updatedAt: updated.updatedAt.toISOString(), previousUrl };
};
