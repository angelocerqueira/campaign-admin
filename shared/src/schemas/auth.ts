import { z } from 'zod';

export const UserRoleSchema = z.enum(['admin', 'operator', 'viewer']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const MeResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  role: UserRoleSchema,
});
export type MeResponse = z.infer<typeof MeResponseSchema>;

export const DevTokenResponseSchema = z.object({
  token: z.string(),
  expiresAt: z.string().datetime(),
});
export type DevTokenResponse = z.infer<typeof DevTokenResponseSchema>;
