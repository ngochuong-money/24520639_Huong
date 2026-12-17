import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { createPrismaClient, verifyRuntimeDatabasePermissions } from '../../apps/api/src/config/postgres.js';
import { createIdentityServices } from '../../apps/api/src/services/identity.service.js';

const runtimeUrl = process.env.TEST_DATABASE_URL;
const ownerUrl = process.env.TEST_MIGRATION_DATABASE_URL;
if (!runtimeUrl || !ownerUrl || !new URL(runtimeUrl).pathname.endsWith('_test') ||
    !new URL(ownerUrl).pathname.endsWith('_test')) {
  throw new Error('Dedicated _test PostgreSQL runtime and owner URLs are required');
}
const prisma = createPrismaClient(runtimeUrl);
const services = createIdentityServices(prisma);
const owner = new Client({ connectionString: ownerUrl });
const runtime = new Client({ connectionString: runtimeUrl });
const identity = () => ({ firebaseUid: `test-${randomUUID()}`, email: null });
beforeAll(async () => { await Promise.all([prisma.$connect(), owner.connect(), runtime.connect()]); });
afterAll(async () => { await Promise.all([prisma.$disconnect(), owner.end(), runtime.end()]); });

describe('Real PostgreSQL authorization and integrity', () => {
  it('preserves a single UUID and USER assignment under concurrent sign-in', async () => {
    const verified = identity();
    const users = await Promise.all(Array.from({ length: 8 }, () => services.resolveIdentity(verified)));
    expect(new Set(users.map(user => user.id)).size).toBe(1);
    expect(users.every(user => user.roles.length === 1 && user.roles[0] === 'USER')).toBe(true);
    expect(await prisma.user.count({ where: { firebaseUid: verified.firebaseUid } })).toBe(1);
    await expect(prisma.user.create({ data: verified })).rejects.toThrow();
  });

  it('uses a restricted runtime account that does not own the tables', async () => {
    const result = await runtime.query<{ rolsuper: boolean; rolcreatedb: boolean; rolcreaterole: boolean; owns: boolean }>(`
      SELECT rolsuper, rolcreatedb, rolcreaterole,
        EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tableowner=current_user) AS owns
      FROM pg_roles WHERE rolname=current_user`);
    expect(result.rows[0]).toEqual({ rolsuper: false, rolcreatedb: false, rolcreaterole: false, owns: false });
    const rights = await runtime.query<{ can_insert: boolean; can_update: boolean; can_delete: boolean; can_truncate: boolean; can_create: boolean }>(`
      SELECT has_table_privilege(current_user,'moderation_audit_logs','INSERT') AS can_insert,
        has_table_privilege(current_user,'moderation_audit_logs','UPDATE') AS can_update,
        has_table_privilege(current_user,'moderation_audit_logs','DELETE') AS can_delete,
        has_table_privilege(current_user,'moderation_audit_logs','TRUNCATE') AS can_truncate,
        has_schema_privilege(current_user,'public','CREATE') AS can_create`);
    expect(rights.rows[0]).toEqual({ can_insert: true, can_update: false, can_delete: false, can_truncate: false, can_create: false });
  });

  it('rejects migration credentials at the API runtime boundary', async () => {
    await expect(verifyRuntimeDatabasePermissions(prisma)).resolves.toBeUndefined();
    const elevated = createPrismaClient(ownerUrl);
    try { await expect(verifyRuntimeDatabasePermissions(elevated)).rejects.toThrow('restricted'); }
    finally { await elevated.$disconnect(); }
  });

  it('blocks UPDATE, DELETE and TRUNCATE even for the database owner', async () => {
    const actor = await services.resolveIdentity(identity());
    const target = await services.resolveIdentity(identity());
    await services.grantRole(actor.id, target.id, 'MODERATOR');
    const entry = await prisma.moderationAuditLog.findFirstOrThrow({ where: { actorId: actor.id, targetId: target.id } });
    await expect(owner.query('UPDATE moderation_audit_logs SET action=$1 WHERE id=$2', ['INVALID', entry.id])).rejects.toMatchObject({ code: '55000' });
    await expect(owner.query('DELETE FROM moderation_audit_logs WHERE id=$1', [entry.id])).rejects.toMatchObject({ code: '55000' });
    await expect(owner.query('TRUNCATE moderation_audit_logs')).rejects.toMatchObject({ code: '55000' });
    expect((await prisma.moderationAuditLog.findUniqueOrThrow({ where: { id: entry.id } })).action).toBe('ROLE_GRANTED');
  });

  it('rolls back a role grant when the audit insert fails', async () => {
    const target = await services.resolveIdentity(identity());
    await expect(services.grantRole(randomUUID(), target.id, 'ADMIN')).rejects.toThrow();
    const current = await services.resolveIdentity({ firebaseUid: (await prisma.user.findUniqueOrThrow({ where: { id: target.id } })).firebaseUid, email: null });
    expect(current.roles).toEqual(['USER']);
    expect(await prisma.moderationAuditLog.count({ where: { targetId: target.id } })).toBe(0);
  });

  it('creates the required unique and foreign-key indexes', async () => {
    const result = await runtime.query<{ indexname: string }>("SELECT indexname FROM pg_indexes WHERE schemaname='public'");
    expect(result.rows.map(row => row.indexname)).toEqual(expect.arrayContaining([
      'users_firebase_uid_key', 'user_roles_pkey', 'user_roles_role_id_idx',
      'moderation_audit_logs_actor_id_idx', 'moderation_audit_logs_target_id_action_timestamp_idx',
      'moderation_audit_logs_action_timestamp_idx',
    ]));
  });
});
