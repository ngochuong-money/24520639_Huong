import type {
  AuditLog,
  GrantRoleInput,
  SessionUser,
} from '@s3t/shared';

export interface VerifiedIdentity {
  firebaseUid: string;

  email: string | null;
}

export interface AuthDependencies {
  verifyToken(
    token: string,
  ): Promise<VerifiedIdentity | null>;

  resolveIdentity(
    identity: VerifiedIdentity,
  ): Promise<SessionUser>;

  getAuditLogs(): Promise<AuditLog[]>;

  grantRole(
    actorId: string,
    targetId: string,
    role: GrantRoleInput['role'],
  ): Promise<{ added: boolean } | null>;
}
