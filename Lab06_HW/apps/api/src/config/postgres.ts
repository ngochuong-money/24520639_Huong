import { PrismaPg } from '@prisma/adapter-pg';
import { z } from 'zod';

import {
  PrismaClient,
} from '../generated/prisma/client.js';

export function createPrismaClient(
  connectionString: string,
): PrismaClient {
  if (!connectionString.trim()) {
    throw new Error('DATABASE_URL is required');
  }

  const adapter = new PrismaPg({
    connectionString,
  });

  return new PrismaClient({
    adapter,
  });
}

export async function verifyRuntimeDatabasePermissions(prisma: PrismaClient): Promise<void> {
  const rows = z.array(z.object({
    rolsuper: z.boolean(), rolcreatedb: z.boolean(), rolcreaterole: z.boolean(),
    owns_tables: z.boolean(), can_update: z.boolean(), can_delete: z.boolean(),
    can_truncate: z.boolean(), can_insert: z.boolean(), can_select: z.boolean(),
  })).parse(await prisma.$queryRaw`
    SELECT rolsuper, rolcreatedb, rolcreaterole,
      EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tableowner=current_user) AS owns_tables,
      has_table_privilege(current_user,'public.moderation_audit_logs','UPDATE') AS can_update,
      has_table_privilege(current_user,'public.moderation_audit_logs','DELETE') AS can_delete,
      has_table_privilege(current_user,'public.moderation_audit_logs','TRUNCATE') AS can_truncate,
      has_table_privilege(current_user,'public.moderation_audit_logs','INSERT') AS can_insert,
      has_table_privilege(current_user,'public.moderation_audit_logs','SELECT') AS can_select
    FROM pg_roles WHERE rolname=current_user
  `);
  const role = rows[0];
  if (!role || role.rolsuper || role.rolcreatedb || role.rolcreaterole || role.owns_tables ||
      role.can_update || role.can_delete || role.can_truncate || !role.can_insert || !role.can_select) {
    throw new Error('Runtime database account must have restricted append-only audit access');
  }
}
