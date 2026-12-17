import {
  describe,
  expect,
  it,
} from 'vitest';

import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { z } from 'zod';

import {
  createPrismaClient,
} from '../../apps/api/src/config/postgres.js';

import {
  connectDatabase,
  disconnectDatabase,
} from '../../apps/api/src/config/database.js';

import {
  createIdentityServices,
} from '../../apps/api/src/services/identity.service.js';

import {
  Post,
} from '../../apps/api/src/models/domain.models.js';

describe('Polyglot identity integration', () => {
  it('preserves identity, role constraints and audit integrity', async () => {
    const postgresUrl =
      process.env.TEST_DATABASE_URL;

    const mongoUrl =
      process.env.TEST_MONGODB_URI;

    if (!postgresUrl || !mongoUrl) {
      throw new Error(
        'Dedicated test database URLs are required',
      );
    }

    if (!new URL(postgresUrl).pathname.endsWith('_test') || !new URL(mongoUrl).pathname.endsWith('_test')) {
      throw new Error('Integration tests require databases with names ending in _test');
    }

    const prisma =
      createPrismaClient(postgresUrl);

    const services =
      createIdentityServices(prisma);

    const fixtureId = randomUUID();

    let createdPostId: string | undefined;

    try {
      await prisma.$connect();

      await connectDatabase(mongoUrl);
      const db = mongoose.connection.db;
      if (!db) throw new Error('Expected MongoDB connection');
      const info = z.object({ version: z.string() }).parse(await db.admin().command({ buildInfo: 1 }));
      expect(info.version).toMatch(/^8\./);
      const names = (await db.listCollections().toArray()).map(collection => collection.name);
      expect(names).toEqual(expect.arrayContaining(['posts', 'reels', 'stories', 'dossiers', 'streaks']));

      const identity = {
        firebaseUid: `test-${fixtureId}`,

        email: `${fixtureId}@example.test`,
      };

      const first =
        await services.resolveIdentity(identity);

      const second =
        await services.resolveIdentity(identity);

      expect(first.id).toBe(second.id);

      expect(first.roles).toContain('USER');

      const adminRole =
        await prisma.role.findUniqueOrThrow({
          where: {
            name: 'ADMIN',
          },
        });

      await prisma.userRole.create({
        data: {
          userId: first.id,
          roleId: adminRole.id,
        },
      });

      const target =
        await services.resolveIdentity({
          firebaseUid: `target-${fixtureId}`,
          email: null,
        });

      const results = await Promise.all([
        services.grantRole(
          first.id,
          target.id,
          'MODERATOR',
        ),

        services.grantRole(
          first.id,
          target.id,
          'MODERATOR',
        ),
      ]);

      expect(
        results.filter(
          (result) => result?.added,
        ),
      ).toHaveLength(1);

      const auditEntries =
        await prisma.moderationAuditLog.findMany({
          where: {
            actorId: first.id,
            targetId: target.id,
            action: 'ROLE_GRANTED',
          },
        });

      expect(auditEntries).toHaveLength(1);

      const entry = auditEntries[0];

      if (!entry) {
        throw new Error(
          'Expected an audit record',
        );
      }

      await expect(
        prisma.moderationAuditLog.update({
          where: {
            id: entry.id,
          },

          data: {
            action: 'INVALID_TEST_UPDATE',
          },
        }),
      ).rejects.toThrow();

      await expect(
        prisma.moderationAuditLog.delete({
          where: {
            id: entry.id,
          },
        }),
      ).rejects.toThrow();

      const unchanged =
        await prisma.moderationAuditLog
          .findUniqueOrThrow({
            where: {
              id: entry.id,
            },
          });

      expect(unchanged.action).toBe(
        'ROLE_GRANTED',
      );

      const post = await Post.create({
        authorId: target.id,
        text: 'Isolated integration test',
      });

      createdPostId = post._id.toString();

      const savedPost =
        await Post.findById(createdPostId);

      expect(savedPost?.authorId).toBe(
        target.id,
      );
    } finally {
      try {
        if (createdPostId) {
          await Post.deleteOne({
            _id: createdPostId,
          });
        }
      } finally {
        await Promise.all([
          disconnectDatabase(),

          prisma.$disconnect(),
        ]);
      }
    }
  });
});
