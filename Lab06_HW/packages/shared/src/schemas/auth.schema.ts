import { z } from 'zod';

export const roleSchema = z.enum([
  'USER',
  'MODERATOR',
  'ADMIN',
]);

export type Role = z.infer<typeof roleSchema>;

export const userIdSchema = z.uuid();

export const sessionUserSchema = z.object({
  id: userIdSchema,
  email: z.string().min(1).nullable(),
  roles: z.array(roleSchema).min(1),
});

export type SessionUser = z.infer<
  typeof sessionUserSchema
>;

export const grantRoleSchema = z.strictObject({
  role: z.enum(['MODERATOR', 'ADMIN']),
});

export type GrantRoleInput = z.infer<
  typeof grantRoleSchema
>;

export const grantRoleResponseSchema = z.object({
  added: z.boolean(),
});

export const auditLogSchema = z.object({
  id: z.uuid(),
  actorId: userIdSchema,
  targetType: z.string(),
  targetId: z.string(),
  action: z.string(),
  details: z.string().nullable(),
  actionTimestamp: z.iso.datetime(),
});

export const auditLogsSchema = z.array(
  auditLogSchema,
);

export type AuditLog = z.infer<
  typeof auditLogSchema
>;
