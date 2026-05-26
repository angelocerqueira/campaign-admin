import { z } from 'zod';

export const CampaignStatusSchema = z.enum(['DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED']);
export type CampaignStatus = z.infer<typeof CampaignStatusSchema>;

export const CampaignSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(3).max(160),
  slug: z.string().regex(/^[a-z0-9-]+$/, 'slug deve conter apenas letras minúsculas, números e hífens').min(3).max(80),
  status: CampaignStatusSchema,
  regulationDescription: z.string().min(1).max(3000),
  regulationFileUrl: z.string().nullable(),
  instructionFileUrl: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Campaign = z.infer<typeof CampaignSchema>;

export const CampaignSummarySchema = CampaignSchema.pick({
  id: true,
  name: true,
  slug: true,
  status: true,
  updatedAt: true,
}).extend({
  hasRegulation: z.boolean(),
  hasInstructions: z.boolean(),
});
export type CampaignSummary = z.infer<typeof CampaignSummarySchema>;

const SlugSchema = z
  .string()
  .regex(/^[a-z0-9-]+$/, 'slug deve conter apenas letras minúsculas, números e hífens')
  .min(3)
  .max(80)
  .refine((s) => !s.startsWith('-') && !s.endsWith('-'), 'slug não pode iniciar/terminar com hífen');

export const UpdateCampaignBodySchema = z.object({
  name: z.string().min(3).max(160).optional(),
  slug: SlugSchema.optional(),
  status: CampaignStatusSchema.optional(),
  regulationDescription: z.string().min(1).max(3000).optional(),
}).strict();
export type UpdateCampaignBody = z.infer<typeof UpdateCampaignBodySchema>;

export const CreateCampaignBodySchema = z.object({
  name: z.string().min(3).max(160),
  slug: SlugSchema,
  status: CampaignStatusSchema.default('DRAFT'),
  regulationDescription: z.string().min(1).max(3000),
}).strict();
export type CreateCampaignBody = z.infer<typeof CreateCampaignBodySchema>;

export const ListCampaignsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.preprocess(
    (v) => (v === undefined ? undefined : Array.isArray(v) ? v : [v]),
    z.array(CampaignStatusSchema).optional()
  ),
  search: z.string().trim().max(120).optional(),
  sort: z.enum(['updatedAt:desc', 'updatedAt:asc', 'name:asc', 'name:desc']).default('updatedAt:desc'),
});
export type ListCampaignsQuery = z.infer<typeof ListCampaignsQuerySchema>;

export const ListCampaignsResponseSchema = z.object({
  data: z.array(CampaignSummarySchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
  }),
});
export type ListCampaignsResponse = z.infer<typeof ListCampaignsResponseSchema>;

export const UploadResponseSchema = z.object({
  fileUrl: z.string(),
  updatedAt: z.string().datetime(),
});
export type UploadResponse = z.infer<typeof UploadResponseSchema>;
