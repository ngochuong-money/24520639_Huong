import { timingSafeEqual } from "node:crypto";
import { z } from "zod/v4";

export const rpcSchema = z.strictObject({
  jsonrpc: z.literal("2.0"),

  id: z.union([
    z.string().max(100),
    z.number().int(),
  ]).optional(),

  method: z.enum([
    "initialize",
    "notifications/initialized",
    "ping",
    "tools/list",
    "tools/call",
  ]),

  params: z.record(
    z.string(),
    z.unknown(),
  ).optional(),
});

const initializeSchema = z.object({
  protocolVersion: z.string(),

  capabilities: z.record(
    z.string(),
    z.unknown(),
  ),

  clientInfo: z.object({
    name: z.string().max(100),
    version: z.string().max(100),
  }),
});

export function isAllowedOrigin(
  origin: string | undefined,
  allowed: Set<string>,
) {
  return Boolean(
    origin && allowed.has(origin),
  );
}

export function verifyBearer(
  authorization: string | undefined,
  token: string,
) {
  const actual = Buffer.from(
    authorization ?? "",
  );

  const expected = Buffer.from(
    `Bearer ${token}`,
  );

  return (
    actual.length === expected.length &&
    timingSafeEqual(actual, expected)
  );
}

export function validateProtocol(
  body: z.infer<typeof rpcSchema>,
  header: string | undefined,
  supported: Set<string>,
) {
  if (body.method === "initialize") {
    const result = initializeSchema.safeParse(
      body.params,
    );

    return (
      result.success &&
      supported.has(result.data.protocolVersion) &&
      (
        !header ||
        header === result.data.protocolVersion
      )
    );
  }

  return Boolean(
    header && supported.has(header),
  );
}

export function isReadOnlyRemoteTool(
  name: unknown,
) {
  return (
    name === "scan_env_secrets" ||
    name === "audit_wcag_route"
  );
}
