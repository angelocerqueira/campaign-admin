import { z } from 'zod';

export const CampaignStatusSchema = z.enum(['DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED'], {
  errorMap: () => ({ message: 'Estado inválido. Use DRAFT, ACTIVE, PAUSED ou ARCHIVED' }),
});
export type CampaignStatus = z.infer<typeof CampaignStatusSchema>;

// Single source of truth for field constraints — referenced by both schemas and UI hints.
export const CAMPAIGN_LIMITS = {
  name: { min: 3, max: 160 },
  slug: { min: 3, max: 80 },
  description: { min: 20, max: 3000 },
  search: { max: 120 },
  pageSize: { min: 1, max: 100, default: 20 },
} as const;

const NameSchema = z
  .string({ required_error: 'Nome é obrigatório' })
  .trim()
  .min(CAMPAIGN_LIMITS.name.min, `Nome deve ter ao menos ${CAMPAIGN_LIMITS.name.min} caracteres`)
  .max(CAMPAIGN_LIMITS.name.max, `Nome deve ter no máximo ${CAMPAIGN_LIMITS.name.max} caracteres`);

const SlugSchema = z
  .string({ required_error: 'Slug é obrigatório' })
  .trim()
  .min(CAMPAIGN_LIMITS.slug.min, `Slug deve ter ao menos ${CAMPAIGN_LIMITS.slug.min} caracteres`)
  .max(CAMPAIGN_LIMITS.slug.max, `Slug deve ter no máximo ${CAMPAIGN_LIMITS.slug.max} caracteres`)
  .regex(/^[a-z0-9-]+$/, 'Slug aceita apenas letras minúsculas, números e hífens')
  .refine((s) => !s.startsWith('-') && !s.endsWith('-'), 'Slug não pode iniciar ou terminar com hífen');

const DescriptionSchema = z
  .string({ required_error: 'Descrição é obrigatória' })
  .min(CAMPAIGN_LIMITS.description.min, `Descrição deve ter ao menos ${CAMPAIGN_LIMITS.description.min} caracteres`)
  .max(CAMPAIGN_LIMITS.description.max, `Descrição deve ter no máximo ${CAMPAIGN_LIMITS.description.max} caracteres`);

export const CampaignSchema = z.object({
  id: z.string().uuid(),
  name: NameSchema,
  slug: SlugSchema,
  status: CampaignStatusSchema,
  regulationDescription: DescriptionSchema,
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

export const UpdateCampaignBodySchema = z.object({
  name: NameSchema.optional(),
  slug: SlugSchema.optional(),
  status: CampaignStatusSchema.optional(),
  regulationDescription: DescriptionSchema.optional(),
}).strict();
export type UpdateCampaignBody = z.infer<typeof UpdateCampaignBodySchema>;

export const CreateCampaignBodySchema = z.object({
  name: NameSchema,
  slug: SlugSchema,
  status: CampaignStatusSchema.default('DRAFT'),
  regulationDescription: DescriptionSchema,
}).strict();
export type CreateCampaignBody = z.infer<typeof CreateCampaignBodySchema>;

export const ListCampaignsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .min(CAMPAIGN_LIMITS.pageSize.min)
    .max(CAMPAIGN_LIMITS.pageSize.max, `pageSize deve ser no máximo ${CAMPAIGN_LIMITS.pageSize.max}`)
    .default(CAMPAIGN_LIMITS.pageSize.default),
  status: z.preprocess(
    (v) => (v === undefined ? undefined : Array.isArray(v) ? v : [v]),
    z.array(CampaignStatusSchema).optional(),
  ),
  search: z.string().trim().max(CAMPAIGN_LIMITS.search.max, `Busca deve ter no máximo ${CAMPAIGN_LIMITS.search.max} caracteres`).optional(),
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
