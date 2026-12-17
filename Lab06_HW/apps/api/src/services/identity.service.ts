import {
  sessionUserSchema,
  auditLogsSchema,
} from '@s3t/shared';

import type {
  PrismaClient,
} from '../generated/prisma/client.js';

import type {
  AuthDependencies,
  VerifiedIdentity,
} from './auth.types.js';

export function createIdentityServices(
  prisma: PrismaClient,
): Omit<AuthDependencies, 'verifyToken'> {
  return {
    async resolveIdentity(
      identity: VerifiedIdentity,
    ) {
      return prisma.$transaction(async (tx) => {
        const defaultRole =
          await tx.role.findUniqueOrThrow({
            where: {
              name: 'USER',
            },
          });

        const user = await tx.user.upsert({
          where: {
            firebaseUid: identity.firebaseUid,
          },

          create: {
            firebaseUid: identity.firebaseUid,
            email: identity.email,
          },

          update: {
            email: identity.email,
          },
        });

        await tx.userRole.createMany({
          data: [
            {
              userId: user.id,
              roleId: defaultRole.id,
            },
          ],

          skipDuplicates: true,
        });

        const assignments =
          await tx.userRole.findMany({
            where: {
              userId: user.id,
            },

            include: {
              role: true,
            },
          });

        return sessionUserSchema.parse({
          id: user.id,

          email: user.email,

          roles: assignments.map(
            (assignment) => assignment.role.name,
          ),
        });
      });
    },

    async getAuditLogs() {
      const entries =
        await prisma.moderationAuditLog.findMany({
          orderBy: [
            {
              actionTimestamp: 'desc',
            },
            {
              id: 'desc',
            },
          ],

          take: 50,

          select: {
            id: true,
            actorId: true,
            targetType: true,
            targetId: true,
            action: true,
            details: true,
            actionTimestamp: true,
          },
        });

      return auditLogsSchema.parse(
        entries.map((entry) => ({
          ...entry,

          actionTimestamp:
            entry.actionTimestamp.toISOString(),
        })),
      );
    },

    async grantRole(actorId, targetId, role) {
      return prisma.$transaction(async (tx) => {
        const target = await tx.user.findUnique({
          where: {
            id: targetId,
          },

          select: {
            id: true,
          },
        });

        if (!target) {
          return null;
        }

        const selectedRole =
          await tx.role.findUniqueOrThrow({
            where: {
              name: role,
            },
          });

        const assignment =
          await tx.userRole.createMany({
            data: [
              {
                userId: targetId,
                roleId: selectedRole.id,
              },
            ],

            skipDuplicates: true,
          });

        if (assignment.count === 1) {
          await tx.moderationAuditLog.create({
            data: {
              actorId,

              targetType: 'USER',

              targetId,

              action: 'ROLE_GRANTED',

              details: role,
            },
          });
        }

        return {
          added: assignment.count === 1,
        };
      });
    },
  };
}
